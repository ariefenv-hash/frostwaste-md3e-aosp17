import React, { useMemo, useRef, useState } from 'react';
import {
  GitBranch,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
  Check,
  Sparkles,
} from 'lucide-react';
import { AospButton, AospCard } from '../aosp';

export interface CombatFlowCanvasProps {
  snapshot: any;
  onSwitchToSlots?: () => void;
}

type FlowNode = {
  id: string;
  kind: 'trigger' | 'gateway' | 'modifier' | 'verse' | 'loop_edge';
  role: 'entry' | 'gateway' | 'step' | 'exit';
  slotKey: 'c' | 'branch' | 'mod' | 'e' | 'altE' | 'n';
  modIndex?: number;
  uid?: string | null;
  part?: any;
  label: string;
  sub: string;
  color: string;
  x: number;
  y: number;
};

type FlowEdge = {
  id: string;
  from: string;
  fromPort: string;
  to: string;
  toPort: string;
  label: string;
  cyclic?: boolean;
};

export const CombatFlowCanvas: React.FC<CombatFlowCanvasProps> = ({
  snapshot,
  onSwitchToSlots,
}) => {
  const { game, sel } = snapshot;
  const FW = (window as any).FW || {};
  const CFG = FW.CFG;
  const Data = FW.Data;
  const UI = FW.UI;

  const frames: any[] = game?.frames || [];
  const inv = game?.inv || { parts: [], map: new Map() };
  const activeFrame = frames[sel?.frame] || frames[0] || null;

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [customPos, setCustomPos] = useState<Record<string, { x: number; y: number }>>({});
  const [selectedNodeId, setSelectedNodeId] = useState<string>('c');
  const [pendingPort, setPendingPort] = useState<{ nodeId: string; port: string } | null>(null);
  const dragRef = useRef<{
    mode: 'node' | 'pan';
    nodeId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const templates: any[] = CFG?.COMBAT_FLOW_TEMPLATES || [];
  const kindsMap: Record<string, any> = CFG?.COMBAT_FLOW_KINDS || {};

  const { nodes, edges } = useMemo(() => {
    if (!activeFrame || !Data) return { nodes: [] as FlowNode[], edges: [] as FlowEdge[] };
    const pc = Data.byUid(inv, activeFrame.c);
    const pb = Data.byUid(inv, activeFrame.branch);
    const pe = Data.byUid(inv, activeFrame.e);
    const pa = Data.byUid(inv, activeFrame.altE);
    const pn = Data.byUid(inv, activeFrame.n);
    const modUids: string[] = activeFrame.mods || [];

    const posFor = (id: string, dx: number, dy: number) => customPos[id] || { x: dx, y: dy };

    const builtNodes: FlowNode[] = [];
    const builtEdges: FlowEdge[] = [];

    builtNodes.push({
      id: 'c',
      kind: 'trigger',
      role: 'entry',
      slotKey: 'c',
      uid: activeFrame.c,
      part: pc,
      label: pc ? Data.label(pc) : '选择条件触发器',
      sub: pc ? `触发 · ${Data.tierName(pc)}` : '入口节点 (Entry)',
      color: kindsMap.trigger?.color || '#7FE3F5',
      ...posFor('c', 36, 130),
    });

    builtNodes.push({
      id: 'branch',
      kind: 'gateway',
      role: 'gateway',
      slotKey: 'branch',
      uid: activeFrame.branch,
      part: pb,
      label: pb ? Data.label(pb) : '直通门 (可选分支)',
      sub: pb ? `逻辑门 · ${Data.tierName(pb)}` : '双出分叉闸口',
      color: kindsMap.gateway?.color || '#C9A7FF',
      ...posFor('branch', 216, 130),
    });
    builtEdges.push({
      id: 'edge_c_branch',
      from: 'c',
      fromPort: 'out',
      to: 'branch',
      toPort: 'in',
      label: '充能就绪',
    });

    let prevMainId = 'branch';
    let prevPort = 'then';
    if (modUids.length === 0) {
      builtNodes.push({
        id: 'mod_add',
        kind: 'modifier',
        role: 'step',
        slotKey: 'mod',
        modIndex: undefined,
        uid: null,
        part: null,
        label: '+ 挂载成语/元素',
        sub: '点击从右侧库加装',
        color: kindsMap.modifier?.color || '#FFD678',
        ...posFor('mod_add', 404, 58),
      });
      builtEdges.push({
        id: 'edge_branch_mod0',
        from: 'branch',
        fromPort: 'then',
        to: 'mod_add',
        toPort: 'in',
        label: '主通道',
      });
      prevMainId = 'mod_add';
      prevPort = 'out';
    } else {
      modUids.slice(0, 3).forEach((mUid, idx) => {
        const pm = Data.byUid(inv, mUid);
        const nid = `mod_${idx}`;
        const el = pm ? Data.elementOfPart(pm) : null;
        builtNodes.push({
          id: nid,
          kind: 'modifier',
          role: 'step',
          slotKey: 'mod',
          modIndex: idx,
          uid: mUid,
          part: pm,
          label: pm ? Data.label(pm) : `算子 #${idx + 1}`,
          sub: el ? `${el.label} · ${Data.tierName(pm)}` : pm ? `算子 · ${Data.tierName(pm)}` : '修饰算子',
          color: el?.color || kindsMap.modifier?.color || '#FFD678',
          ...posFor(nid, 396 + idx * 14, 42 + idx * 66),
        });
        builtEdges.push({
          id: `edge_${prevMainId}_${nid}`,
          from: prevMainId,
          fromPort: prevPort,
          to: nid,
          toPort: 'in',
          label: idx === 0 ? '真路' : '叠放',
        });
        prevMainId = nid;
        prevPort = 'out';
      });
    }

    const peEl = pe ? Data.elementOfPart(pe) : null;
    builtNodes.push({
      id: 'e',
      kind: 'verse',
      role: 'step',
      slotKey: 'e',
      uid: activeFrame.e,
      part: pe,
      label: pe ? Data.label(pe) : '装配主诗律',
      sub: peEl ? `${peEl.label} · 主输出` : '主诗律输出',
      color: peEl?.color || kindsMap.verse?.color || '#FF9A62',
      ...posFor('e', 596, 60),
    });
    builtEdges.push({
      id: `edge_${prevMainId}_e`,
      from: prevMainId,
      fromPort: prevPort,
      to: 'e',
      toPort: 'in',
      label: '合成吟诵',
    });

    const paEl = pa ? Data.elementOfPart(pa) : null;
    builtNodes.push({
      id: 'altE',
      kind: 'verse',
      role: 'step',
      slotKey: 'altE',
      uid: activeFrame.altE,
      part: pa,
      label: pa ? Data.label(pa) : '+ 副诗律 (分支备用)',
      sub: paEl ? `${paEl.label} · 副输出` : '分支 ELSE / 末段副效',
      color: paEl?.color || '#A8D8FF',
      ...posFor('altE', 596, 212),
    });
    builtEdges.push({
      id: 'edge_branch_altE',
      from: 'branch',
      fromPort: 'else',
      to: 'altE',
      toPort: 'in',
      label: pb ? 'Else/并行' : '备用旁路',
    });

    builtNodes.push({
      id: 'n',
      kind: 'loop_edge',
      role: 'exit',
      slotKey: 'n',
      uid: activeFrame.n,
      part: pn,
      label: pn ? `连段 ×${pn.n || 1}` : '连段数 ×1',
      sub: '循环收束 · 回环上限 6',
      color: kindsMap.loop_edge?.color || '#66DFB8',
      ...posFor('n', 784, 130),
    });
    builtEdges.push({
      id: 'edge_e_n',
      from: 'e',
      fromPort: 'out',
      to: 'n',
      toPort: 'in',
      label: '主效入环',
    });
    builtEdges.push({
      id: 'edge_altE_n',
      from: 'altE',
      fromPort: 'out',
      to: 'n',
      toPort: 'in',
      label: pa ? '副效入环' : '旁路合流',
    });
    builtEdges.push({
      id: 'edge_n_c_loop',
      from: 'n',
      fromPort: 'out',
      to: 'c',
      toPort: 'in',
      label: '归环重计 (maxHops=6)',
      cyclic: true,
    });

    return { nodes: builtNodes, edges: builtEdges };
  }, [activeFrame, inv, customPos, Data, kindsMap]);

  if (!CFG || !Data || !UI || !game) return null;

  if (!activeFrame) {
    return (
      <AospCard variant="filled" className="p-5 text-center text-[13px]">
        出航选择星章或无尽模式后，即可在此因果织机画布上实时编织每条航律框的触发、逻辑门与回环图谱。
      </AospCard>
    );
  }

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || nodes[0];
  const wantKind = selectedNode ? Data.slotWantsKind(selectedNode.slotKey) : 'cond';
  const compatibleParts = Data.organizeParts(
    inv.parts.filter((p: any) => p.kind === wantKind),
    frames,
    activeFrame,
    selectedNode?.slotKey || 'c',
    selectedNode?.modIndex
  );

  const applyTemplate = (tpl: any) => {
    if (!tpl || !activeFrame) return;
    let applied = 0;
    for (const node of tpl.nodes || []) {
      const slot =
        node.partKind === 'cond'
          ? 'c'
          : node.partKind === 'branch'
            ? 'branch'
            : node.partKind === 'mod'
              ? 'mod'
              : node.partKind === 'count'
                ? 'n'
                : node.id === 'n_alt'
                  ? 'altE'
                  : 'e';
      let part = inv.parts.find(
        (p: any) => p.kind === node.partKind && p.id === node.partId && (!node.n || p.n === node.n)
      );
      if (!part) {
        part = Data.makePart(node.partKind, node.partId, 1, node.n);
        if (!Data.addPart(inv, part)) continue;
      }
      const res = Data.assign(frames, activeFrame, slot, part.uid, inv, slot === 'mod' ? 0 : undefined);
      if (res?.ok) applied++;
    }
    setCustomPos({});
    UI.toast(`已按「${tpl.name}」注入 ${applied} 节点至 框#${activeFrame.id + 1}`, 'ok');
    UI.hud(game, true);
  };

  const handleNodePointerDown = (e: React.PointerEvent, node: FlowNode) => {
    e.stopPropagation();
    setSelectedNodeId(node.id);
    UI.setSlot(activeFrame.id, node.slotKey, node.modIndex);
    dragRef.current = {
      mode: 'node',
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.target === e.currentTarget) {
      dragRef.current = {
        mode: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / zoom;
    const dy = (e.clientY - d.startY) / zoom;
    if (d.mode === 'node' && d.nodeId) {
      setCustomPos((prev) => ({
        ...prev,
        [d.nodeId!]: {
          x: Math.max(12, Math.min(820, Math.round(d.origX + dx))),
          y: Math.max(12, Math.min(250, Math.round(d.origY + dy))),
        },
      }));
    } else if (d.mode === 'pan') {
      setPan({ x: Math.round(d.origX + dx * zoom), y: Math.round(d.origY + dy * zoom) });
    }
  };

  const handleSvgPointerUp = () => {
    dragRef.current = null;
  };

  const handlePortClick = (e: React.MouseEvent, node: FlowNode, portType: 'in' | 'out') => {
    e.stopPropagation();
    if (!pendingPort && portType === 'out') {
      setPendingPort({ nodeId: node.id, port: 'out' });
      UI.toast(`已锁定起点「${node.label}」出口，请轻触目标节点入口或直接点选兼容部件`, 'ok');
      return;
    }
    if (pendingPort && portType === 'in') {
      if (pendingPort.nodeId !== node.id) {
        setSelectedNodeId(node.id);
        UI.setSlot(activeFrame.id, node.slotKey, node.modIndex);
        UI.toast(`已定位通路至「${node.label}」，可在下方直接选用替换词条`, 'ok');
      }
      setPendingPort(null);
      return;
    }
    setPendingPort(null);
    setSelectedNodeId(node.id);
    UI.setSlot(activeFrame.id, node.slotKey, node.modIndex);
  };

  const NODE_W = 152;
  const NODE_H = 56;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar: Frame Switcher + Templates + Zoom + Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {frames.map((f: any) => (
            <AospButton
              key={f.id}
              variant={f.id === activeFrame.id ? 'filled' : 'outlined'}
              size="xs"
              onClick={() => {
                UI.setSlot(f.id, 'c');
                setSelectedNodeId('c');
              }}
            >
              框#{f.id + 1} ({f.cache?.used ?? 0}/{f.cache?.cap ?? f.slotCap})
            </AospButton>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {templates.map((tpl: any) => (
            <AospButton
              key={tpl.id}
              variant="tonal"
              size="xs"
              icon={<Sparkles size={12} />}
              onClick={() => applyTemplate(tpl)}
            >
              {tpl.name}
            </AospButton>
          ))}
          <AospButton
            variant="icon"
            size="xs"
            aria-label="缩小画布"
            icon={<ZoomOut size={14} />}
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
          />
          <span className="font-insignia text-[11px] px-1 tabular-nums">{Math.round(zoom * 100)}%</span>
          <AospButton
            variant="icon"
            size="xs"
            aria-label="放大画布"
            icon={<ZoomIn size={14} />}
            onClick={() => setZoom((z) => Math.min(1.35, +(z + 0.1).toFixed(2)))}
          />
          <AospButton
            variant="icon"
            size="xs"
            aria-label="重置视图"
            icon={<RotateCcw size={13} />}
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
              setCustomPos({});
            }}
          />
          {onSwitchToSlots && (
            <AospButton variant="outlined" size="xs" icon={<Layers size={13} />} onClick={onSwitchToSlots}>
              切回经典槽位
            </AospButton>
          )}
        </div>
      </div>

      {/* Pure React + SVG Interactive Loom Graph */}
      <AospCard
        variant="filled"
        className="p-2 overflow-hidden relative"
        style={{
          border: '1px solid color-mix(in srgb, var(--md-sys-color-outline-variant) 55%, transparent)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-1.5 text-[11px]">
          <span className="font-insignia" style={{ color: 'var(--md-sys-color-primary)' }}>
            CAUSAL LOOM · 框#{activeFrame.id + 1} 因果织机图
          </span>
          <span className="font-body-role" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            {pendingPort
              ? '请点击目标节点左侧端口完成配对'
              : '点击/拖拽节点可改排布局；触屏可轻触端口或直接点选节点装配'}
          </span>
        </div>

        <div
          className="w-full overflow-x-auto aosp-scroll"
          style={{
            borderRadius: 'calc(12px * var(--m3e-shape-scale, 1))',
            backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
          }}
        >
          <svg
            viewBox="0 0 960 320"
            className="w-full min-w-[660px] h-[270px] sm:h-[310px] select-none touch-none cursor-grab active:cursor-grabbing"
            onPointerDown={handleSvgPointerDown}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerCancel={handleSvgPointerUp}
          >
            <defs>
              <marker id="fw-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--md-sys-color-primary)" />
              </marker>
              <marker id="fw-arrow-loop" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#66DFB8" />
              </marker>
            </defs>

            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Subtle reference grid lines */}
              {[80, 160, 240].map((gy) => (
                <line
                  key={gy}
                  x1="0"
                  y1={gy}
                  x2="960"
                  y2={gy}
                  stroke="var(--md-sys-color-outline-variant)"
                  strokeOpacity="0.18"
                  strokeDasharray="4 6"
                />
              ))}

              {/* Edges */}
              {edges.map((ed) => {
                const a = nodeMap.get(ed.from);
                const b = nodeMap.get(ed.to);
                if (!a || !b) return null;
                if (ed.cyclic) {
                  const sx = a.x + NODE_W / 2;
                  const sy = a.y + NODE_H;
                  const ex = b.x + NODE_W / 2;
                  const ey = b.y + NODE_H;
                  const d = `M ${sx} ${sy} C ${sx} 298, ${ex} 298, ${ex} ${ey + 4}`;
                  return (
                    <g key={ed.id}>
                      <path
                        d={d}
                        fill="none"
                        stroke="#66DFB8"
                        strokeWidth="1.8"
                        strokeDasharray="5 4"
                        markerEnd="url(#fw-arrow-loop)"
                      />
                      <text
                        x={(sx + ex) / 2}
                        y="296"
                        textAnchor="middle"
                        fontSize="10"
                        fill="#66DFB8"
                      >
                        {ed.label}
                      </text>
                    </g>
                  );
                }
                const x1 = a.x + NODE_W;
                const y1 = a.y + (ed.fromPort === 'else' ? NODE_H * 0.72 : NODE_H * 0.45);
                const x2 = b.x - 4;
                const y2 = b.y + NODE_H * 0.5;
                const mx = (x1 + x2) / 2;
                const d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
                return (
                  <g key={ed.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke="var(--md-sys-color-primary)"
                      strokeOpacity="0.72"
                      strokeWidth="1.8"
                      markerEnd="url(#fw-arrow)"
                    />
                    <text
                      x={mx}
                      y={(y1 + y2) / 2 - 5}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="var(--md-sys-color-on-surface-variant)"
                    >
                      {ed.label}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {nodes.map((nd) => {
                const selected = nd.id === selectedNode?.id;
                const isPortSrc = pendingPort?.nodeId === nd.id;
                return (
                  <g
                    key={nd.id}
                    transform={`translate(${nd.x}, ${nd.y})`}
                    onPointerDown={(e) => handleNodePointerDown(e, nd)}
                    className="cursor-pointer"
                  >
                    <rect
                      width={NODE_W}
                      height={NODE_H}
                      rx="12"
                      fill={
                        selected
                          ? 'var(--md-sys-color-secondary-container)'
                          : 'var(--md-sys-color-surface-container-high)'
                      }
                      stroke={selected ? 'var(--md-sys-color-primary)' : nd.color}
                      strokeWidth={selected ? 2.2 : 1.3}
                    />
                    <rect x="0" y="0" width="5" height={NODE_H} rx="3" fill={nd.color} />
                    <text
                      x="13"
                      y="21"
                      fontSize="12"
                      fontWeight="700"
                      fill="var(--md-sys-color-on-surface)"
                    >
                      {nd.label.length > 10 ? nd.label.slice(0, 10) + '…' : nd.label}
                    </text>
                    <text
                      x="13"
                      y="39"
                      fontSize="10"
                      fill="var(--md-sys-color-on-surface-variant)"
                    >
                      {nd.sub.length > 16 ? nd.sub.slice(0, 16) + '…' : nd.sub}
                    </text>

                    {/* Input port (tap to connect fallback) */}
                    {nd.role !== 'entry' && (
                      <circle
                        cx="0"
                        cy={NODE_H / 2}
                        r="6.5"
                        fill={pendingPort ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-surface-container-highest)'}
                        stroke={nd.color}
                        strokeWidth="1.6"
                        onClick={(e) => handlePortClick(e, nd, 'in')}
                      />
                    )}
                    {/* Output port (tap to start connection) */}
                    <circle
                      cx={NODE_W}
                      cy={NODE_H / 2}
                      r="6.5"
                      fill={isPortSrc ? 'var(--md-sys-color-tertiary)' : 'var(--md-sys-color-surface-container-highest)'}
                      stroke={nd.color}
                      strokeWidth="1.6"
                      onClick={(e) => handlePortClick(e, nd, 'out')}
                    />
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </AospCard>

      {/* Node Inspector & Live Compatible Parts Picker */}
      {selectedNode && (
        <AospCard variant="tonal" className="p-3.5 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <GitBranch size={14} style={{ color: selectedNode.color }} />
                <span className="font-display text-[14px] font-bold">
                  当前焦点节点：{selectedNode.label}
                </span>
                <span className="font-insignia text-[11px]" style={{ color: 'var(--md-sys-color-primary)' }}>
                  [{Data.kindLabel(wantKind)}]
                </span>
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                {selectedNode.part
                  ? `${Data.desc(selectedNode.part)} · ${Data.attrNote(selectedNode.part)}`
                  : '点选下方任一兼容词条即可直接写入当前节点并重算实时战斗航律'}
              </div>
            </div>
            {(selectedNode.slotKey === 'branch' || selectedNode.slotKey === 'altE' || (selectedNode.slotKey === 'mod' && selectedNode.uid)) && (
              <AospButton
                variant="outlined"
                size="xs"
                icon={<Trash2 size={12} />}
                onClick={() => UI.unequipSlot(activeFrame.id, selectedNode.slotKey, selectedNode.modIndex)}
              >
                卸下此节点
              </AospButton>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 max-h-[150px] overflow-y-auto aosp-scroll pr-1">
            {compatibleParts.slice(0, 24).map((item: any) => {
              const p = item.part;
              const isHere = item.status === 'thisSlot';
              const el = Data.elementOfPart(p);
              return (
                <button
                  key={p.uid}
                  type="button"
                  onClick={() => {
                    UI.setSlot(activeFrame.id, selectedNode.slotKey, selectedNode.modIndex);
                    UI.equipPart(p.uid);
                  }}
                  className="px-2.5 py-1.5 text-left text-[11px] cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                  style={{
                    borderRadius: 'calc(10px * var(--m3e-shape-scale, 1))',
                    backgroundColor: isHere
                      ? 'var(--md-sys-color-primary)'
                      : 'var(--md-sys-color-surface-container-highest)',
                    color: isHere
                      ? 'var(--m3e-on-filled, var(--md-sys-color-on-primary))'
                      : 'var(--md-sys-color-on-surface)',
                    border: `1px solid ${isHere ? 'var(--md-sys-color-primary)' : el?.color || 'var(--md-sys-color-outline-variant)'}`,
                  }}
                >
                  {isHere ? <Check size={12} /> : <Plus size={12} style={{ color: el?.color || 'var(--md-sys-color-primary)' }} />}
                  <span className="font-medium">{Data.label(p)}</span>
                  <span className="font-mono-code text-[10px] opacity-80">
                    {Data.tierName(p)} · {item.status === 'free' ? '空闲' : item.locationText}
                  </span>
                </button>
              );
            })}
          </div>
        </AospCard>
      )}
    </div>
  );
};
