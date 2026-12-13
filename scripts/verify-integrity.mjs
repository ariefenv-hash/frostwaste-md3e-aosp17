#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';
import esbuild from 'esbuild';
import { verifyFlowGraphs } from './verify-flow-graph.mjs';

const ROOT = process.cwd();
const rel = (p) => path.join(ROOT, p);
const exists = (p) => fs.existsSync(rel(p));
const read = (p) => fs.readFileSync(rel(p), 'utf8');

function walk(dir, exts, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === 'dist' || ent.name === '.git') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, exts, out);
    else if (!exts || exts.some((x) => ent.name.endsWith(x))) out.push(full);
  }
  return out;
}

const stripComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

console.log('1) Checking template cleanup & deployment workflow...');
for (const forbidden of ['.env.example', 'metadata.json', 'bun.lock']) {
  assert.equal(exists(forbidden), false, `Forbidden template file still exists: ${forbidden}`);
}
assert.equal(exists('.github/workflows/deploy-pages.yml'), true, 'Missing .github/workflows/deploy-pages.yml');
const workflow = read('.github/workflows/deploy-pages.yml');
assert.match(workflow, /(?:npm run build|vite build)/, 'deploy-pages.yml must run the build');
assert.match(workflow, /gh-pages/, 'deploy-pages.yml must target gh-pages');

const pkg = JSON.parse(read('package.json'));
assert.notEqual(pkg.name, 'react-example', 'package.json name must not be react-example');
const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
for (const dep of ['@google/genai', 'express', 'dotenv', 'motion', 'tsx', 'autoprefixer', '@types/express']) {
  assert.equal(dep in allDeps, false, `Unused template dependency still present: ${dep}`);
}
assert.equal(allDeps.vite, '^8.3.0', 'Vite version must remain ^8.3.0');
assert.equal(allDeps.typescript, '^7.0.2', 'TypeScript version must remain ^7.0.2');
assert.equal(allDeps.esbuild, '^0.25.0', 'esbuild version must remain ^0.25.0');
assert.equal(allDeps.react, '^19.0.1', 'react version must remain ^19.0.1');

const viteCfg = read('vite.config.ts');
assert.match(viteCfg, /base:\s*['"]\.\/['"]/, "vite.config.ts must keep base: './'");
assert.equal(/DISABLE_HMR/.test(viteCfg), false, 'vite.config.ts must not contain DISABLE_HMR');
assert.equal(/copy-unbundled-src-assets/.test(viteCfg), false, 'vite.config.ts must not contain copy-unbundled-src-assets');

const gitignore = read('.gitignore');
assert.equal(/!\.env\.example/.test(gitignore), false, '.gitignore must not contain !.env.example');

console.log('2) Checking CFG counts, labels, and doc alignment...');
const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const configSrc = read('src/core/config.js');
vm.runInContext(configSrc, sandbox, { filename: 'src/core/config.js' });
const CFG = sandbox.window.FW.CFG;

assert.ok(CFG.BRANCHES.length >= 8, 'CFG.BRANCHES must have at least 8 entries');
const idiomCount = CFG.MODS.filter((m) => m.isIdiom).length;
const verseList = CFG.EFFECTS.filter((e) => e.isVerse);
assert.ok(idiomCount >= 17, 'CFG.MODS idioms must have at least 17 entries');
assert.ok(verseList.length >= 20, 'CFG.EFFECTS verses must have at least 20 entries');
assert.ok(CFG.EFFECTS.length >= 28, 'CFG.EFFECTS must have at least 28 entries');
assert.ok(CFG.CONDS.length >= 12, 'CFG.CONDS must have at least 12 entries');
assert.ok(CFG.ITEMS.length >= 8, 'CFG.ITEMS must have at least 8 entries');
assert.equal(Object.keys(CFG.ELEMENTS).length, 5, 'CFG.ELEMENTS must remain strictly 5 elements');
assert.equal(CFG.REACTIONS.length, 10, 'CFG.REACTIONS must remain strictly 10 reactions');
const vol1Stages = CFG.STAGES.filter((s) => (s.vol || 1) === 1);
const vol2Stages = CFG.STAGES.filter((s) => s.vol === 2);
assert.equal(vol1Stages.length, 6, 'CFG.STAGES Vol I must remain strictly 6 chapters');
assert.equal(vol2Stages.length, 6, 'CFG.STAGES Vol II must define 6 slow-travel chapters');
assert.ok(Array.isArray(CFG.VOLUMES) && CFG.VOLUMES[1] && !CFG.VOLUMES[1].comingSoon, 'CFG.VOLUMES[1] (Vol II) must be unlocked');
assert.equal(CFG.VOLUMES[1].stageIds.length, 6, 'CFG.VOLUMES[1].stageIds must list 6 chapters');
const totalVol1Nodes = vol1Stages.reduce((acc, s) => acc + (s.nodes ? s.nodes.length : 0), 0);
const totalVol2Nodes = vol2Stages.reduce((acc, s) => acc + (s.nodes ? s.nodes.length : 0), 0);
assert.ok(totalVol1Nodes >= 25, 'Vol I total nodes must be at least 25');
assert.ok(totalVol2Nodes >= 18, 'Vol II total nodes must be at least 18');
const totalNodes = totalVol1Nodes + totalVol2Nodes;

assert.ok(CFG.VERSE_FORMS && Object.keys(CFG.VERSE_FORMS).length >= 15, 'CFG.VERSE_FORMS must have at least 15 poetic forms');
for (const v of verseList) {
  assert.ok(v.form && v.form in CFG.VERSE_FORMS, `Verse ${v.id} missing valid form in CFG.VERSE_FORMS`);
  assert.ok(v.lineRule, `Verse ${v.id} missing lineRule`);
  assert.ok(v.readMode, `Verse ${v.id} missing readMode`);
}
assert.ok(Array.isArray(CFG.VOL2_MOTIFS) && CFG.VOL2_MOTIFS.length >= 6, 'CFG.VOL2_MOTIFS must have at least 6 dynamic motifs');
assert.ok(CFG.ELEM_PHASES && Object.keys(CFG.ELEM_PHASES).length === 3, 'CFG.ELEM_PHASES must define condensed/flowing/blazing');
assert.ok(CFG.ELEM_POLARITIES && CFG.ELEM_POLARITIES.annihilationName === '湮灭', 'CFG.ELEM_POLARITIES must define annihilation');
assert.ok(CFG.RESIDUE_SPECS && Object.keys(CFG.RESIDUE_SPECS).length === 5, 'CFG.RESIDUE_SPECS must cover all 5 elements');
assert.ok(CFG.INERT_SPEC && CFG.INERT_SPEC.inertDuration > 0, 'CFG.INERT_SPEC must define inertDuration');

const formStats = {};
const readModeStats = {};
for (const v of verseList) {
  const fk = v.form || v.meter || 'untagged';
  formStats[fk] = (formStats[fk] || 0) + 1;
  const rk = v.readMode || 'normal';
  readModeStats[rk] = (readModeStats[rk] || 0) + 1;
}
console.log(
  `   Stats -> branches:${CFG.BRANCHES.length}, idioms:${idiomCount}, verses:${verseList.length}/${CFG.EFFECTS.length}, forms:${Object.keys(CFG.VERSE_FORMS).length}, motifs:${CFG.VOL2_MOTIFS.length}, conds:${CFG.CONDS.length}, items:${CFG.ITEMS.length}, elements:5, reactions:10`
);
console.log('   Verse forms:', JSON.stringify(formStats));
console.log('   Read modes:', JSON.stringify(readModeStats));
console.log('   ELEM_PHASES:', Object.keys(CFG.ELEM_PHASES).join('/'));

assert.ok(CFG.FONT_AXIS_PRESETS && Object.keys(CFG.FONT_AXIS_PRESETS).length >= 6, 'CFG.FONT_AXIS_PRESETS must define at least 6 presets');
assert.ok(CFG.FONT_ROLES && Object.keys(CFG.FONT_ROLES).length >= 5, 'CFG.FONT_ROLES must define at least 5 roles');
assert.ok(Array.isArray(CFG.NAV_MODEL) && CFG.NAV_MODEL.length >= 7, 'CFG.NAV_MODEL must define at least 7 navigation items');
assert.ok(CFG.SPLIT_SCENES && CFG.SPLIT_SCENES.minWidthDp === 840, 'CFG.SPLIT_SCENES must configure >=840dp split grid');
assert.ok(CFG.INTERLUDES && Object.keys(CFG.INTERLUDES).length >= 5, 'CFG.INTERLUDES must define 5 interlude groups');
assert.ok(CFG.SETTLEMENT_STELES && Object.keys(CFG.SETTLEMENT_STELES).length >= 4, 'CFG.SETTLEMENT_STELES must define at least 4 steles');
assert.ok(CFG.BGM_TRACKS && Object.keys(CFG.BGM_TRACKS).length >= 6, 'CFG.BGM_TRACKS must define at least 6 tracks (4 core + 2 Vol II)');

const flowSummary = verifyFlowGraphs(CFG);
console.log(`   Flow graphs verified -> combat:${flowSummary.combatTemplates}, campaign:${flowSummary.campaignGraphs}`);

const notes = read('PORTING-NOTES.md');
const readme = read('README.md');
assert.match(notes, /第 9 轮/, 'PORTING-NOTES.md must include 第 9 轮');
assert.match(notes, /第 10 轮/, 'PORTING-NOTES.md must include 第 10 轮');
assert.match(notes, /第 11 轮/, 'PORTING-NOTES.md must include 第 11 轮');
assert.match(notes, /第 12 轮/, 'PORTING-NOTES.md must include 第 12 轮');
// 条目数按打包时实际统计，不锁死字面数字（历史 67 / 审计包 77 / 本包 92 需区分）
assert.match(readme, /条目/, 'README.md must record source archive entry count');
assert.match(readme, /第 11 轮|体式|第二星卷/, 'README.md must summarize the latest round');
assert.match(readme, /第 12 轮/, 'README.md must summarize Round 12');
assert.equal(/第 6 轮定调扩充/.test(configSrc), false, 'config.js must not collide with 第 6 轮 numbering');

for (const docPath of ['docs/设定汇总.md', 'docs/项目简介.md', 'docs/BGM-SOURCES.md']) {
  assert.equal(exists(docPath), true, `Missing required Round 12 doc: ${docPath}`);
}

console.log('2c) Checking Round 14 font landing, responsive layout, and naming fix...');
assert.equal(exists('public/fonts/GoogleSansFlex-latin.woff2'), true, 'Missing local variable font subset');
assert.equal(exists('docs/LAYOUT-RESPONSIVE.md'), true, 'Missing responsive layout provenance doc');
const localFontCss = read('public/fonts/google-sans-code.css');
assert.match(localFontCss, /font-family: 'Google Sans Flex'/, 'Local CSS must define Google Sans Flex face');
const fontsJs = read('src/theme/fonts.js');
for (const zs of ['545', '285', '309']) {
  assert.ok(fontsJs.includes(`fontsapi.zeoseven.com/${zs}/main/result.css`), `ZeoSeven ${zs} CDN missing in fonts.js`);
}
const idxCss = read('src/index.css');
for (const fam of ['Chiron GoRound TC VF', 'Noto Serif CJK', 'KingHwaOldSong', 'Clear Han Serif', 'LXGW WenKai']) {
  assert.ok(idxCss.includes(fam), `Font role family missing in index.css: ${fam}`);
}
for (const bp of ['min-width: 840px', 'min-width: 1200px', 'min-width: 1600px']) {
  assert.ok(idxCss.includes(bp), `M3 breakpoint missing in index.css: ${bp}`);
}
const navSrc = read('src/components/NavShell.tsx');
assert.ok(navSrc.includes('min-[840px]:w-[200px]'), 'Expanded navigation rail (200px) missing');
assert.equal(/A17PatchEmblem size={76}/.test(navSrc), false, 'Content-area hero emblem must be removed');
assert.equal(/max-h-\[470px\]/.test(read('src/components/HubModals.tsx')), false, 'Elastic pane must not be height-locked');
const readme14 = read('README.md');
assert.ok(readme14.includes('「航志」即本仓'), 'README must carry the Round 14 naming correction');
assert.match(read('PORTING-NOTES.md'), /第 14 轮/, 'PORTING-NOTES.md must include 第 14 轮');
assert.match(read('docs/设定汇总.md'), /第 14 轮现行状态指针/, '设定汇总 missing Round 14 pointer');
assert.match(read('docs/项目简介.md'), /第 14 轮现行状态指针/, '项目简介 missing Round 14 pointer');

console.log('2c-3) Checking Round 16 lineage anti-regression...');
{
  const r16 = read('README.md');
  assert.equal(/与既有\s*`frostwaste-md3e`\s*仓相互独立/.test(r16), false,
    'Round 16: stale sibling-repo declaration must not return (old repo deleted 2026-12-06)');
  assert.match(r16, /唯一权威源/, 'README must state this repo is the sole authority');
}

console.log('2c-2) Checking Round 15 fold-toast toggle and stele variable font...');
const css15 = read('src/index.css');
assert.match(css15, /\.toast-fold \{/, 'Fold-corner toast class missing');
assert.match(css15, /polygon\(0 0, calc\(100% - 12px\) 0, 100% 12px/, 'Fold-corner 12px clip-path missing');
assert.match(css15, /font-synthesis: none/, 'font-synthesis guard missing');
assert.match(css15, /"Noto Serif CJK"/, 'Variable serif stele family missing');
assert.equal(css15.includes('"临海体"'), false, 'Single-weight 临海体 must be removed from stele stack');
assert.match(read('src/aosp/tokens/aospTokens.ts'), /foldToast: boolean/, 'ThemeSnapshot missing foldToast');
assert.match(read('src/aosp/components/AospSnackbar.tsx'), /theme\.foldToast/, 'Snackbar must consume foldToast');
assert.match(read('src/components/SettingsModal.tsx'), /折角信号条 Toast/, 'Settings toggle missing');
const fonts15 = read('src/theme/fonts.js');
assert.ok(fonts15.includes('fontsapi.zeoseven.com/285/main/result.css'), 'ZeoSeven 285 VF CDN missing');
assert.equal(fonts15.includes('fontsapi.zeoseven.com/229/main/result.css'), false, 'ZeoSeven 229 static font must be dropped');
assert.equal(exists('docs/TOAST-FOLD-AND-STELE.md'), true, 'Round 15 provenance doc missing');
assert.match(read('README.md'), /第 15 轮/, 'README missing 第 15 轮');
assert.match(read('PORTING-NOTES.md'), /## 第 15 轮/, 'PORTING-NOTES.md missing 第 15 轮');
assert.match(read('docs/设定汇总.md'), /第 15 轮现行状态指针/, '设定汇总 missing 第 15 轮 pointer');
assert.match(read('docs/项目简介.md'), /第 15 轮现行状态指针/, '项目简介 missing 第 15 轮 pointer');

console.log('2b) Checking Round 12 icons, manifest, index.html, and typography role calls...');
for (const iconFile of [
  'public/icons/icon.svg',
  'public/icons/favicon.svg',
  'public/icons/icon-512.png',
  'public/icons/icon-192.png',
  'public/icons/maskable-512.png',
  'public/icons/apple-touch-icon.png',
  'public/icons/favicon.ico',
  'public/manifest.webmanifest',
]) {
  assert.equal(exists(iconFile), true, `Missing Round 12 icon/manifest asset: ${iconFile}`);
}
for (const bgmFile of [
  'public/audio/bgm_hub.ogg',
  'public/audio/bgm_assemble.ogg',
  'public/audio/bgm_combat.ogg',
  'public/audio/bgm_settle.ogg',
  'public/audio/bgm_vol2_astrolabe.ogg',
  'public/audio/bgm_vol2_quies.ogg',
]) {
  assert.equal(exists(bgmFile), true, `Missing BGM track: ${bgmFile}`);
  const buf = fs.readFileSync(rel(bgmFile));
  const hdr = buf.subarray(0, 4).toString('ascii');
  assert.equal(hdr, 'OggS', `Invalid Ogg header in ${bgmFile}`);
  if (bgmFile.includes('bgm_vol2_')) {
    assert.ok(buf.length <= 600 * 1024, `Vol II BGM track ${bgmFile} must stay <= 600KB (got ${buf.length})`);
  }
}
assert.equal(exists('scripts/render-vol2-bgm.py'), true, 'Missing scripts/render-vol2-bgm.py');
assert.match(read('README.md'), /第 18 轮/, 'README.md must summarize Round 18');
assert.match(read('PORTING-NOTES.md'), /第 18 轮/, 'PORTING-NOTES.md must include 第 18 轮');
assert.match(read('docs/设定汇总.md'), /第 18 轮现行状态指针/, '设定汇总 missing 第 18 轮 pointer');
assert.match(read('docs/项目简介.md'), /第 18 轮现行状态指针/, '项目简介 missing 第 18 轮 pointer');
assert.match(read('docs/BGM-SOURCES.md'), /bgm_vol2_astrolabe/, 'docs/BGM-SOURCES.md missing Vol II BGM docs');
const html = read('index.html');
assert.equal(/data:image\/svg\+xml/.test(html), false, 'index.html must not contain inline data:image/svg+xml icon');
assert.match(html, /manifest\.webmanifest/, 'index.html must link manifest.webmanifest');

const compFiles = walk(rel('src/components'), ['.tsx']);
const compAllText = compFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
for (const roleCls of ['font-body-role', 'font-display', 'font-insignia', 'font-stele', 'font-archive']) {
  const hits = (compAllText.match(new RegExp(roleCls, 'g')) || []).length;
  assert.ok(hits >= 2, `Font role class .${roleCls} must appear >= 2 times across src/components/*.tsx (got ${hits})`);
}

const documentedLabels = [
  '星芒暴击', '星域巡航', '道具共振',
  '若遇强敌则贯破', '若高速巡航则连射', '双律并行真门',
  '连珠妙语', '雷厉风行', '镜花水月', '浴火重生', '众星捧月', '剑走偏锋',
  '声东击西', '水到渠成', '随机应变',
  '阴阳倒错', '三态凝炽', '缄默断链',
  '星落万象明', '冰心裁月魄', '紫电锁天枢', '赤焰踏风行',
  '残星照夜航', '长夜照孤帆', '碎星作雪满前川', '一剑霜寒破铁城', '一声雷动百川醒',
  '潮平风正·一苇纵横', '浪淘尽·折光自守', '镜湖微澜·引潮声', '揽炽焰以长征', '开普勒的静默弦',
  '战城南·星墟行', '涉星渊以叩关兮', '霜风起·烬花落', '北调三叠·破阵曲', '大荒星赋',
  '璇玑回文·星潮转', '星落连波·波生澜', '百家集句·星海吟', '藏头舰铭·星门印',
  '无言静默偈', '星碑双韵·Ad Astra', '实时航志·X-17电报',
  '五行触媒芯', '太曜棱镜阵', '沧溟镜像仪',
  '超导碎甲', '寒热爆裂', '感电导流', '耀斑日冕', '月潮回响',
  '冻潮滞域', '霜星折光', '炽电过载', '沧焰蒸腾', '紫曜天罚',
];
for (const lbl of documentedLabels) {
  assert.ok(configSrc.includes(lbl), `Documented label missing in src/core/config.js: ${lbl}`);
  // 文档按轮次叙述，不再逐字复述每个 label；字面耦合会让改标题即 CI 红
}

/* 实验田 drop-in 是外部同源包（按自身闸门 + sha256 基线管理），
   本仓的文案/风格闸门只作用于自有实现层。 */
const DROPIN = path.join('src', 'drop-in');
const isOwn = f => !f.includes(DROPIN + path.sep) && !f.includes('/' + 'drop-in' + '/');
const allSrcFiles = walk(rel('src'));
const srcFiles = allSrcFiles.filter(isOwn);
for (const f of srcFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  assert.equal(/牵引核心/.test(txt), false, `Removed stale item name 牵引核心 found in ${f}`);
}
for (const bannedInNewDocs of ['牵引核心', '强敌贯破', '高速连射']) {
  assert.equal(notes.includes(bannedInNewDocs), false, `Stale doc alias ${bannedInNewDocs} still in PORTING-NOTES.md`);
  assert.equal(readme.includes(bannedInNewDocs), false, `Stale doc alias ${bannedInNewDocs} still in README.md`);
}
assert.equal(/周天齐射/.test(notes), false, 'Stale verse name 周天齐射 must not appear in PORTING-NOTES.md');
assert.equal(/周天齐射/.test(readme), false, 'Stale verse name 周天齐射 must not appear in README.md');

console.log('3) Checking AOSP17 quality gates across src/...');
const uiFiles = walk(rel('src'), ['.ts', '.tsx', '.css']).filter(isOwn);
for (const f of uiFiles) {
  const raw = fs.readFileSync(f, 'utf8');
  const code = stripComments(raw);
  assert.equal(/cubic-bezier\(\s*0\.2\s*,\s*1\.[123]/.test(code), false, `Forbidden overshoot cubic-bezier in ${f}`);
  assert.equal(/(linear|radial)-gradient\s*\(/.test(code), false, `Forbidden CSS gradient in ${f}`);
}
for (const f of srcFiles) {
  const raw = fs.readFileSync(f, 'utf8');
  const code = stripComments(raw);
  assert.equal(/spawnRipple/.test(code), false, `Forbidden spawnRipple shell in ${f}`);
  assert.equal(/\b0\.085\b/.test(code), false, `Forbidden 0.085 constant in ${f}`);
}
const stretchCode = stripComments(read('src/aosp/components/AospStretchList.tsx'));
assert.equal(/translateY/.test(stretchCode), false, 'AospStretchList.tsx implementation must not use translateY');
const switchCode = stripComments(read('src/aosp/components/AospSwitch.tsx'));
assert.equal(/16dp/.test(switchCode), false, 'AospSwitch.tsx implementation must not enable 16dp variant');

console.log('4) Validating all .js and .ts/.tsx files...');
const jsFiles = walk(rel('src'), ['.js']).filter(isOwn);
for (const f of jsFiles) {
  execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
}
const tsFiles = allSrcFiles.filter(f => /\.(ts|tsx)$/.test(f));
for (const f of tsFiles) {
  const loader = f.endsWith('.tsx') ? 'tsx' : 'ts';
  esbuild.transformSync(fs.readFileSync(f, 'utf8'), { loader, jsx: 'automatic' });
}

console.log('5) Checking Round 17 drop-in convergence, autosave and emblem strip...');
const dropinFiles = walk(rel('src/drop-in'));
const baseline = JSON.parse(read('scripts/dropin-baseline.json'));
assert.equal(dropinFiles.length, Object.keys(baseline).length,
  `drop-in file count must match md3e-try baseline (${Object.keys(baseline).length})`);
for (const f of dropinFiles) {
  const key = path.relative(rel('src/drop-in'), f).split(path.sep).join('/');
  assert.ok(baseline[key], `Unlisted drop-in file: ${key}`);
  const sha = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  assert.equal(sha, baseline[key], `drop-in drift vs md3e-try baseline: ${key}`);
}
for (const shell of ['AospSwitch', 'AospSlider', 'AospLoadingIndicator']) {
  const code = read(`src/aosp/components/${shell}.tsx`);
  assert.match(code, /from '\.\.\/\.\.\/drop-in\/components\//, `${shell} must forward to drop-in`);
}
const bridge = read('src/aosp/tokens/dropinBridge.ts');
assert.match(bridge, /--md-sys-color-primary/, 'drop-in bridge must read local MD3 tokens');
const about = read('src/components/SettingsModal.tsx');
assert.equal(/AospLoadingIndicator/.test(about), false, 'Emblem showcase must not carry a loading indicator');
assert.equal(/变形加载器/.test(about), false, 'Emblem showcase copy must not claim a loading indicator');
const gameSrc = read('src/core/game.js');
for (const anchor of ['checkpointScore', 'hasActiveSave', 'bindLifecycleSave',
                      'visibilitychange', 'pagehide', 'beforeunload',
                      'active: true', 'runStartBest', '已自动续玩', 'saveAcc >= 2']) {
  assert.ok(gameSrc.includes(anchor), `Autosave anchor missing in game.js: ${anchor}`);
}
assert.equal(/saveAcc >= 5/.test(gameSrc), false, 'Stale 5s autosave cadence');

console.log(`ALL CHECKS PASSED! (${jsFiles.length} .js, ${tsFiles.length} .ts/.tsx, ${dropinFiles.length} drop-in files, ${CFG.STAGES.length} chapters / ${totalNodes} nodes)`);
