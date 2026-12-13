#!/usr/bin/env python3
"""
Offline renderer for Volume II ("悬臂之外") BGM tracks:
  - public/audio/bgm_vol2_astrolabe.ogg (72 BPM · D Dorian + pentatonic · Ch 07/08/11)
  - public/audio/bgm_vol2_quies.ogg     (64 BPM · F Lydian / 清商调 · Ch 09/10/12)

Requirements:
  - Prebuilt FluidSynth (e.g. Debian Bookworm fluidsynth 2.3.1-2) + FluidR3Mono_GM.sf3 (MIT)
  - System ffmpeg (libvorbis + EBU R128 two-pass linear loudnorm)
  - Pure Python 3 standard library (no third-party Python dependencies)

Usage:
  python3 scripts/render-vol2-bgm.py \
    --fluidsynth /tmp/audio_tools/root/usr/bin/fluidsynth \
    --soundfont /tmp/audio_tools/root/usr/share/sounds/sf3/FluidR3Mono_GM.sf3
"""

import argparse
import array
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

SR = 44100
PPQN = 480


def _vlq(val: int) -> bytes:
    out = [val & 0x7F]
    val >>= 7
    while val:
        out.append((val & 0x7F) | 0x80)
        val >>= 7
    return bytes(reversed(out))


def build_midi_bytes(bpm: float, total_ticks: int, tracks: list[dict]) -> bytes:
    """Build a standard Format-1 SMF MIDI file using Python stdlib only."""
    mpqn = int(round(60_000_000 / bpm))
    smf_tracks: list[bytes] = []

    # Conductor track (track 0): tempo & time sig
    t0 = bytearray()
    t0 += _vlq(0) + b"\xFF\x58\x04\x04\x02\x18\x08"  # 4/4
    t0 += _vlq(0) + b"\xFF\x51\x03" + mpqn.to_bytes(3, "big")
    t0 += _vlq(total_ticks) + b"\xFF\x2F\x00"
    smf_tracks.append(bytes(t0))

    for tr in tracks:
        ch = int(tr["channel"]) & 0x0F
        prog = int(tr["program"]) & 0x7F
        pan = max(0, min(127, int(tr.get("pan", 64))))
        vol = max(0, min(127, int(tr.get("cc_vol", 110))))
        reverb_send = max(0, min(127, int(tr.get("reverb", 42))))
        chorus_send = max(0, min(127, int(tr.get("chorus", 18))))

        events: list[tuple[int, int, bytes]] = [
            (0, 0, bytes([0xC0 | ch, prog])),
            (0, 1, bytes([0xB0 | ch, 10, pan])),
            (0, 2, bytes([0xB0 | ch, 7, vol])),
            (0, 3, bytes([0xB0 | ch, 91, reverb_send])),
            (0, 4, bytes([0xB0 | ch, 93, chorus_send])),
        ]
        for tick_on, dur, note, vel in tr["notes"]:
            t_on = max(0, int(tick_on))
            t_off = max(t_on + 1, int(tick_on + dur))
            n = max(12, min(120, int(note)))
            v = max(1, min(127, int(vel)))
            events.append((t_on, 10, bytes([0x90 | ch, n, v])))
            events.append((t_off, 5, bytes([0x80 | ch, n, 0])))

        events.sort(key=lambda x: (x[0], x[1]))
        body = bytearray()
        prev = 0
        for tick, _, msg in events:
            delta = max(0, tick - prev)
            prev = tick
            body += _vlq(delta) + msg
        end_delta = max(0, total_ticks - prev)
        body += _vlq(end_delta) + b"\xFF\x2F\x00"
        smf_tracks.append(bytes(body))

    header = b"MThd" + struct.pack(">IHHH", 6, 1, len(smf_tracks), PPQN)
    chunks = [header]
    for tb in smf_tracks:
        chunks.append(b"MTrk" + struct.pack(">I", len(tb)) + tb)
    return b"".join(chunks)


def repeat_notes_two_cycles(notes: list[tuple[int, int, int, int]], loop_ticks: int):
    out = []
    for cyc in (0, 1):
        off = cyc * loop_ticks
        for t, d, n, v in notes:
            out.append((t + off, d, n, v))
    return out


def compose_astrolabe() -> tuple[float, float, list[dict]]:
    """
    《璇玑拾遗 · Astrolabium》
    72 BPM, 12 bars in 4/4 (40.000 s loop), D Dorian + Chinese pentatonic.
    """
    bpm = 72.0
    bars = 12
    beats_per_bar = 4
    loop_beats = bars * beats_per_bar
    loop_ticks = loop_beats * PPQN
    loop_sec = loop_beats * (60.0 / bpm)

    # Chord centers (D Dorian: Dm7 - Fmaj7 - Gsus4/G - Cmaj7 - Am7 - Em7 - Fmaj7 - Asus4)
    prog_roots = [50, 53, 55, 48, 50, 52, 53, 55, 50, 48, 55, 57]
    # Pentatonic / Dorian melodic scale pitches around D4..D6
    d_dorian = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 84, 86]

    pad_notes = []
    koto_notes = []
    flute_notes = []
    marimba_notes = []
    celesta_notes = []
    bell_notes = []

    # Pad / Harp harmonic bed + Astrolabe tubular ticks
    chord_tones = [
        [50, 57, 62, 65],  # Dm7
        [53, 60, 64, 69],  # Fmaj7
        [55, 62, 67, 71],  # G
        [48, 55, 60, 64],  # Cmaj7
        [50, 57, 64, 69],  # Dm9
        [52, 59, 64, 67],  # Em7
        [53, 60, 65, 69],  # F
        [55, 62, 67, 69],  # G6/A
        [50, 57, 62, 64],  # Dm(add9)
        [48, 55, 62, 64],  # Cadd9
        [55, 62, 67, 72],  # Gsus4
        [57, 64, 69, 72],  # Am7
    ]

    for b in range(bars):
        bt = b * 4 * PPQN
        ch = chord_tones[b]
        # Warm harp arpeggio bed
        for idx, p in enumerate(ch):
            start_off = int(0.02 * PPQN) if (b == 0 and idx == 0) else idx * (PPQN // 2)
            pad_notes.append((bt + start_off, int(3.3 * PPQN), p, 52 - idx * 3))
        # Subtle astrolabe chime on every 2nd bar
        if b % 2 == 0:
            bell_notes.append((bt + (int(0.02 * PPQN) if b == 0 else 0), int(2.8 * PPQN), ch[2] + 12, 46))

        # Koto rhythmic pentatonic ostinato (13-string silk-pluck anchor)
        k_pat = [
            (0.02 if b == 0 else 0.0, 0.72, ch[0] + 12, 64),
            (0.75, 0.5, ch[1] + 12, 52),
            (1.5, 0.75, ch[2] + 12, 60),
            (2.0, 0.5, ch[3] + 12, 55),
            (2.75, 0.75, ch[1] + 12, 50),
            (3.5, 0.45, ch[2] + 12, 56),
        ]
        for beat_off, dur_b, pitch, vel in k_pat:
            koto_notes.append((bt + int(beat_off * PPQN), int(dur_b * PPQN), pitch, vel))

        # L/R mirror canon: Marimba (L-center) & Celesta >2.5kHz (R-center)
        # Canonical 2-beat offset mirror inversion
        canon_steps = [
            (0.02 if b == 0 else 0.0, (b * 2) % 7),
            (0.5, (b * 2 + 2) % 7),
            (1.0, (b * 2 + 4) % 7),
            (1.5, (b * 2 + 3) % 7),
            (2.5, (b * 2 + 5) % 7),
            (3.0, (b * 2 + 2) % 7),
        ]
        for step_b, deg in canon_steps:
            p_m = d_dorian[deg]  # D4..C5 range for warm marimba
            marimba_notes.append((bt + int(step_b * PPQN), int(0.42 * PPQN), p_m, 58))
            # Mirror celesta answers 1 beat later in high register (D6..C7, >2.5kHz star-needle shimmer!)
            mirror_deg = (6 - deg) + 7  # high octave
            t_c = bt + int(((step_b + 1.0) % 4.0) * PPQN)
            p_c = d_dorian[mirror_deg % len(d_dorian)] + 12
            celesta_notes.append((t_c, int(0.65 * PPQN), p_c, 66))

    # Recorder lyrical slow theme in upper-mid space (bars 1..10, leaving bar 0 & 11 open)
    flute_phrases = [
        (1 * 4 + 0.0, 1.5, 74, 58),
        (1 * 4 + 1.5, 1.0, 76, 54),
        (1 * 4 + 2.5, 1.5, 81, 62),
        (2 * 4 + 0.0, 2.0, 79, 58),
        (2 * 4 + 2.0, 1.5, 76, 52),
        (4 * 4 + 0.0, 1.5, 81, 60),
        (4 * 4 + 1.5, 1.0, 84, 64),
        (4 * 4 + 2.5, 1.5, 79, 56),
        (5 * 4 + 0.0, 2.5, 76, 54),
        (7 * 4 + 0.0, 1.5, 77, 58),
        (7 * 4 + 1.5, 1.0, 79, 56),
        (7 * 4 + 2.5, 1.5, 81, 60),
        (8 * 4 + 0.0, 2.0, 86, 62),
        (8 * 4 + 2.0, 1.8, 81, 54),
        (10 * 4 + 0.0, 2.0, 76, 52),
        (10 * 4 + 2.0, 1.8, 74, 48),
    ]
    for b_pos, dur_b, p, v in flute_phrases:
        flute_notes.append((int(b_pos * PPQN), int(dur_b * PPQN), p, v))

    stems = [
        {
            "name": "harp_pad",
            "channel": 0,
            "program": 46,  # Orchestral Harp
            "pan": 60,
            "cc_vol": 94,
            "reverb": 68,
            "chorus": 20,
            "ffmpeg_af": "highpass=f=90,lowpass=f=3200",
            "gain": 0.92,
            "notes": repeat_notes_two_cycles(pad_notes, loop_ticks),
        },
        {
            "name": "koto",
            "channel": 1,
            "program": 107,  # Koto (thirteen-string zither)
            "pan": 46,
            "cc_vol": 106,
            "reverb": 54,
            "chorus": 12,
            "ffmpeg_af": "highpass=f=130,equalizer=f=1900:t=q:w=1.2:g=2.0",
            "gain": 1.05,
            "notes": repeat_notes_two_cycles(koto_notes, loop_ticks),
        },
        {
            "name": "marimba",
            "channel": 2,
            "program": 12,  # Marimba (Left mirror voice)
            "pan": 32,
            "cc_vol": 96,
            "reverb": 48,
            "chorus": 8,
            "ffmpeg_af": "highpass=f=150,lowpass=f=4500",
            "gain": 0.95,
            "notes": repeat_notes_two_cycles(marimba_notes, loop_ticks),
        },
        {
            "name": "celesta",
            "channel": 3,
            "program": 8,  # Celesta (Right mirror canon, >2.5kHz star-needle shimmer preserved)
            "pan": 96,
            "cc_vol": 110,
            "reverb": 64,
            "chorus": 18,
            "ffmpeg_af": "highpass=f=500,treble=g=4.5:f=2700",
            "gain": 1.15,
            "notes": repeat_notes_two_cycles(celesta_notes, loop_ticks),
        },
        {
            "name": "recorder",
            "channel": 4,
            "program": 74,  # Recorder (delicate breathy under-voice)
            "pan": 68,
            "cc_vol": 86,
            "reverb": 74,
            "chorus": 14,
            "ffmpeg_af": "highpass=f=240,lowpass=f=3600",
            "gain": 0.85,
            "notes": repeat_notes_two_cycles(flute_notes, loop_ticks),
        },
        {
            "name": "bells",
            "channel": 5,
            "program": 14,  # Tubular Bells
            "pan": 74,
            "cc_vol": 80,
            "reverb": 76,
            "chorus": 10,
            "ffmpeg_af": "highpass=f=220",
            "gain": 0.78,
            "notes": repeat_notes_two_cycles(bell_notes, loop_ticks),
        },
    ]
    return bpm, loop_sec, stems


def compose_quies() -> tuple[float, float, list[dict]]:
    """
    《止水重韵 · Quies et Echo》
    64 BPM, 12 bars in 4/4 (45.000 s loop), F Lydian / 清商调.
    Generous silence & breathing room; soft piano + tubular bells + stereo echo ripples.
    """
    bpm = 64.0
    bars = 12
    beats_per_bar = 4
    loop_beats = bars * beats_per_bar
    loop_ticks = loop_beats * PPQN
    loop_sec = loop_beats * (60.0 / bpm)

    # F Lydian sparse voicings with deliberate rests (silence bars / half-bar space)
    piano_notes = []
    bell_notes = []
    pad_notes = []
    echo_notes = []

    voicings = [
        (0, [53, 60, 64, 69]),     # Fmaj7
        (1, [55, 62, 67, 71]),     # G/F color
        (2, [53, 60, 65, 69]),     # F
        (4, [57, 64, 67, 72]),     # Am7
        (5, [55, 62, 67, 71]),     # G6
        (6, [53, 60, 64, 71]),     # Fmaj7(#11)
        (8, [50, 57, 64, 69]),     # Dm9
        (9, [55, 62, 69, 71]),     # G(add9)
        (10, [53, 60, 64, 69]),    # Fmaj7 (bars 3, 7, 11 left breathing!)
    ]

    for b, ch in voicings:
        bt = b * 4 * PPQN
        # Soft piano rolled voicing
        for i, p in enumerate(ch):
            piano_notes.append((bt + i * (PPQN // 4), int(3.4 * PPQN), p, 54 - i * 4))
        # Sparse upper melody response on beat 2.5
        if b % 2 == 0:
            piano_notes.append((bt + int(2.5 * PPQN), int(1.4 * PPQN), ch[3] + 12, 48))
        else:
            piano_notes.append((bt + int(2.0 * PPQN), int(1.6 * PPQN), ch[2] + 12, 44))

    # Long sustained warm halo pad (only every 2 bars, very soft)
    pad_chords = [
        (0, 7.5, [53, 65, 72]),
        (4, 7.5, [57, 64, 71]),
        (8, 7.5, [53, 60, 69]),
    ]
    for b, dur_b, ps in pad_chords:
        bt = b * 4 * PPQN
        for p in ps:
            pad_notes.append((bt, int(dur_b * PPQN), p, 36))

    # Tubular bells anchoring serenity (bars 0, 4, 8)
    for b, p in [(0, 65), (4, 69), (8, 72), (10, 65)]:
        bell_notes.append((b * 4 * PPQN, int(3.8 * PPQN), p, 48))

    # Echo harp / celesta droplets for ping-pong "重韵波纹"
    droplets = [
        (0 * 4 + 1.5, 77), (0 * 4 + 3.0, 84),
        (2 * 4 + 1.0, 81), (2 * 4 + 2.5, 83),
        (3 * 4 + 1.5, 79),  # breathes through the quiet bar 3
        (5 * 4 + 2.0, 84), (6 * 4 + 1.5, 83),
        (7 * 4 + 1.0, 77),  # breathes through quiet bar 7
        (9 * 4 + 1.5, 81), (11 * 4 + 0.5, 79),
    ]
    for b_pos, p in droplets:
        echo_notes.append((int(b_pos * PPQN), int(0.85 * PPQN), p, 52))

    stems = [
        {
            "name": "piano",
            "channel": 0,
            "program": 0,  # Acoustic Grand Piano (soft felt-warmed via lowpass)
            "pan": 58,
            "cc_vol": 100,
            "reverb": 78,
            "chorus": 10,
            "ffmpeg_af": "highpass=f=70,lowpass=f=2900",
            "gain": 1.02,
            "notes": repeat_notes_two_cycles(piano_notes, loop_ticks),
        },
        {
            "name": "pad",
            "channel": 1,
            "program": 88,  # Pad 1 (New Age / quiet harmonic halo)
            "pan": 64,
            "cc_vol": 72,
            "reverb": 84,
            "chorus": 24,
            "ffmpeg_af": "highpass=f=120,lowpass=f=2400",
            "gain": 0.65,
            "notes": repeat_notes_two_cycles(pad_notes, loop_ticks),
        },
        {
            "name": "bells",
            "channel": 2,
            "program": 14,  # Tubular Bells
            "pan": 44,
            "cc_vol": 86,
            "reverb": 88,
            "chorus": 12,
            "ffmpeg_af": "highpass=f=180",
            "gain": 0.85,
            "notes": repeat_notes_two_cycles(bell_notes, loop_ticks),
        },
        {
            "name": "echo_ripple",
            "channel": 3,
            "program": 8,  # Celesta / Harp-like echo ripple with stereo delay
            "pan": 84,
            "cc_vol": 96,
            "reverb": 80,
            "chorus": 16,
            "ffmpeg_af": "highpass=f=320,treble=g=3.0:f=2600,aecho=0.8:0.78:468|702:0.42|0.24",
            "gain": 0.92,
            "notes": repeat_notes_two_cycles(echo_notes, loop_ticks),
        },
    ]
    return bpm, loop_sec, stems


def read_wav_stereo_float(path: Path) -> tuple[array.array, array.array]:
    with wave.open(str(path), "rb") as wf:
        assert wf.getnchannels() == 2, f"Expected stereo WAV: {path}"
        assert wf.getframerate() == SR, f"Expected {SR} Hz WAV: {path}"
        sw = wf.getsampwidth()
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)
    if sw == 2:
        pcm = array.array("h")
        pcm.frombytes(raw)
        scale = 1.0 / 32768.0
        L = array.array("d", (pcm[i] * scale for i in range(0, len(pcm), 2)))
        R = array.array("d", (pcm[i] * scale for i in range(1, len(pcm), 2)))
        return L, R
    raise RuntimeError(f"Unsupported sample width {sw} in {path}")


def write_wav_stereo_16(path: Path, L: array.array, R: array.array) -> None:
    n = min(len(L), len(R))
    pcm = array.array("h", [0]) * (n * 2)
    for i in range(n):
        lv = max(-1.0, min(0.999969, L[i]))
        rv = max(-1.0, min(0.999969, R[i]))
        pcm[2 * i] = int(round(lv * 32767.0))
        pcm[2 * i + 1] = int(round(rv * 32767.0))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def render_track(
    track_id: str,
    bpm: float,
    loop_sec: float,
    stems: list[dict],
    out_ogg: Path,
    fluidsynth_bin: str,
    soundfont_path: Path,
    vorbis_q: float,
) -> None:
    env = os.environ.copy()
    lib_root = Path(fluidsynth_bin).resolve().parents[2]
    extra_libs = f"{lib_root}/usr/lib/x86_64-linux-gnu:{lib_root}/lib/x86_64-linux-gnu"
    env["LD_LIBRARY_PATH"] = f"{extra_libs}:{env.get('LD_LIBRARY_PATH', '')}".rstrip(":")

    loop_beats = int(round(loop_sec * bpm / 60.0))
    loop_ticks = loop_beats * PPQN
    # Render 2 cycles + 120ms tail for exact circular seam crossfade
    total_ticks = 2 * loop_ticks + int(round(0.15 * bpm / 60.0 * PPQN))
    n_loop = int(round(loop_sec * SR))
    n_fade = int(round(0.010 * SR))  # 10ms circular seam crossfade

    with tempfile.TemporaryDirectory(prefix=f"fw_bgm_{track_id}_") as tmp:
        tmp_dir = Path(tmp)
        sum_L = array.array("d", [0.0]) * (2 * n_loop + n_fade + SR // 10)
        sum_R = array.array("d", [0.0]) * (2 * n_loop + n_fade + SR // 10)

        for stem in stems:
            mid_path = tmp_dir / f"{stem['name']}.mid"
            raw_wav = tmp_dir / f"{stem['name']}_raw.wav"
            fx_wav = tmp_dir / f"{stem['name']}_fx.wav"

            mid_bytes = build_midi_bytes(bpm, total_ticks, [stem])
            mid_path.write_bytes(mid_bytes)

            subprocess.run(
                [
                    fluidsynth_bin,
                    "-ni",
                    "-q",
                    "-F", str(raw_wav),
                    "-r", str(SR),
                    "-g", "0.75",
                    "-R", "1",
                    "-C", "1",
                    str(soundfont_path),
                    str(mid_path),
                ],
                check=True,
                env=env,
                stdout=subprocess.DEVNULL,
            )

            af = stem.get("ffmpeg_af") or "anull"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-v", "error",
                    "-i", str(raw_wav),
                    "-af", af,
                    "-ar", str(SR), "-ac", "2", "-sample_fmt", "s16",
                    str(fx_wav),
                ],
                check=True,
            )

            sL, sR = read_wav_stereo_float(fx_wav)
            gain = float(stem.get("gain", 1.0))
            lim = min(len(sum_L), len(sL))
            for i in range(lim):
                sum_L[i] += sL[i] * gain
                sum_R[i] += sR[i] * gain

        # Extract cycle 2 [n_loop : 2*n_loop) and crossfade first 10ms from [2*n_loop : 2*n_loop+n_fade)
        # so out[0] equals the exact sample continuing after out[n_loop - 1] (zero discontinuity!)
        out_L = array.array("d", sum_L[n_loop : 2 * n_loop])
        out_R = array.array("d", sum_R[n_loop : 2 * n_loop])
        for i in range(n_fade):
            w = 0.5 * (1.0 - math.cos(math.pi * i / n_fade))  # 0 -> 1 smoothly
            tail_idx = 2 * n_loop + i
            if tail_idx < len(sum_L):
                out_L[i] = (1.0 - w) * sum_L[tail_idx] + w * out_L[i]
                out_R[i] = (1.0 - w) * sum_R[tail_idx] + w * out_R[i]

        # Normalize peak safely below -1dB before two-pass EBU R128 linear loudnorm
        peak = max(max(abs(x) for x in out_L), max(abs(x) for x in out_R), 1e-6)
        if peak > 0.85:
            sc = 0.85 / peak
            for i in range(n_loop):
                out_L[i] *= sc
                out_R[i] *= sc

        pre_wav = tmp_dir / f"{track_id}_loop.wav"
        write_wav_stereo_16(pre_wav, out_L, out_R)

        # Pass 1: measure loudnorm parameters
        p1 = subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(pre_wav),
                "-af", "loudnorm=I=-16:TP=-1.8:LRA=11:print_format=json",
                "-f", "null", "-",
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
        assert m, f"Failed to parse loudnorm stats:\n{p1.stderr}"
        stats = json.loads(m.group(0))

        # Pass 2: linear=true preserves sample continuity across loop seam
        ln_filter = (
            f"loudnorm=I=-16:TP=-1.8:LRA=11:"
            f"measured_I={stats['input_i']}:"
            f"measured_LRA={stats['input_lra']}:"
            f"measured_TP={stats['input_tp']}:"
            f"measured_thresh={stats['input_thresh']}:"
            f"offset={stats['target_offset']}:linear=true"
        )

        out_ogg.parent.mkdir(parents=True, exist_ok=True)
        q = vorbis_q
        while q >= 1.5:
            subprocess.run(
                [
                    "ffmpeg", "-y", "-v", "error",
                    "-i", str(pre_wav),
                    "-af", ln_filter,
                    "-c:a", "libvorbis",
                    "-q:a", f"{q:.2f}",
                    "-ar", str(SR),
                    str(out_ogg),
                ],
                check=True,
            )
            sz = out_ogg.stat().st_size
            if sz <= 585 * 1024:
                break
            q -= 0.4

        sz = out_ogg.stat().st_size
        print(
            f"[OK] {track_id}: {loop_sec:.2f}s @ {bpm:.0f} BPM -> {out_ogg} "
            f"({sz / 1024:.1f} KB, q={q:.2f}, in_I={stats['input_i']}, TP={stats['input_tp']})"
        )


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument(
        "--fluidsynth",
        default=shutil.which("fluidsynth") or "/tmp/audio_tools/root/usr/bin/fluidsynth",
        help="Path to fluidsynth binary",
    )
    ap.add_argument(
        "--soundfont",
        default="/tmp/audio_tools/root/usr/share/sounds/sf3/FluidR3Mono_GM.sf3",
        help="Path to MIT FluidR3Mono_GM.sf3",
    )
    ap.add_argument("--out-dir", default="public/audio", help="Output directory")
    ap.add_argument("--quality", type=float, default=3.4, help="Initial libvorbis -q:a value")
    args = ap.parse_args()

    sf = Path(args.soundfont)
    if not Path(args.fluidsynth).exists():
        print(f"Missing fluidsynth binary: {args.fluidsynth}", file=sys.stderr)
        return 1
    if not sf.exists():
        print(f"Missing soundfont file: {sf}", file=sys.stderr)
        return 1

    out_dir = Path(args.out_dir)

    bpm_a, sec_a, stems_a = compose_astrolabe()
    render_track(
        "bgm_vol2_astrolabe",
        bpm_a,
        sec_a,
        stems_a,
        out_dir / "bgm_vol2_astrolabe.ogg",
        args.fluidsynth,
        sf,
        args.quality,
    )

    bpm_q, sec_q, stems_q = compose_quies()
    render_track(
        "bgm_vol2_quies",
        bpm_q,
        sec_q,
        stems_q,
        out_dir / "bgm_vol2_quies.ogg",
        args.fluidsynth,
        sf,
        args.quality,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
