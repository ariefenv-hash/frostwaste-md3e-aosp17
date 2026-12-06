import React, { useId } from 'react';
import { AOSP_PATCH_DRAWABLES, VColor, VNode } from './patchDrawables';

/**
 * AOSP VectorDrawable → SVG 渲染器（按原生 XML 语义，不是 Web 版近似）
 *
 * - viewport 108×108（adaptive icon 真值）
 * - group：translate / scale / rotation / pivot 原样映射
 * - clip-path：生成 <clipPath> 并逐层套到同 group 的非 clip 子节点；
 *   空 <clip-path />（A14 foreground 注释里明确「可删掉 clip」）不裁剪
 * - path：fillColor / fillType(evenOdd) / strokeColor / strokeWidth / linecap
 * - #AARRGGBB 拆 alpha；#00000000 → none
 * - tint：可选单色覆盖，用于主题化图标；默认 AOSP 真源配色
 */

function hexOf(c: VColor | undefined, tint?: string): string {
  if (!c) return 'none';
  if (tint) return tint;
  if (c.hex.toUpperCase() === '#000000' && c.alpha === 0) return 'none';
  return c.hex;
}

function transformOf(tr?: Array<[string, number]>): string | undefined {
  if (!tr || !tr.length) return undefined;
  const g = (k: string, d: number) => {
    const hit = tr.find((x) => x[0] === k);
    return hit ? hit[1] : d;
  };
  const tx = g('translateX', 0);
  const ty = g('translateY', 0);
  const sx = g('scaleX', 1);
  const sy = g('scaleY', 1);
  const rot = g('rotation', 0);
  const px = g('pivotX', 0);
  const py = g('pivotY', 0);
  return `translate(${tx} ${ty}) rotate(${rot} ${px} ${py}) scale(${sx} ${sy})`;
}

interface NodeViewProps {
  node: VNode;
  uid: string;
  idx: string;
  tint?: string;
}

const NodeView: React.FC<NodeViewProps> = ({ node, uid, idx, tint }) => {
  if (node.t === 'clip') return null;
  if (node.t === 'path') {
    const c = node.fill;
    const alpha = (c?.alpha ?? 1) * (node.fillAlpha ? Number(node.fillAlpha) : 1);
    const strokeAlpha = node.strokeAlpha ? Number(node.strokeAlpha) : 1;
    return (
      <path
        d={node.d}
        fill={hexOf(c, tint)}
        fillOpacity={alpha === 1 ? undefined : alpha}
        fillRule={(node.fillRule as 'evenodd' | 'nonzero') || undefined}
        stroke={node.stroke ? hexOf(node.stroke, tint) : undefined}
        strokeOpacity={strokeAlpha === 1 ? undefined : strokeAlpha}
        strokeWidth={node.strokeWidth}
        strokeLinecap={node.strokeLinecap as 'round' | 'butt' | 'square' | undefined}
        strokeLinejoin={node.strokeLinejoin as 'round' | 'miter' | 'bevel' | undefined}
      />
    );
  }

  const children = node.children || [];
  const clips = children.filter((c) => c.t === 'clip' && !!c.d);
  const rest = children.filter((c) => c.t !== 'clip');
  const clipIds = clips.map((_, i) => `${uid}-${idx}-c${i}`);

  let content: React.ReactNode = rest.map((c, i) => (
    <NodeView key={i} node={c} uid={uid} idx={`${idx}-${i}`} tint={tint} />
  ));
  // 多个 clip-path 在 AOSP 里是交集：由内向外逐层套 <g clipPath>
  for (let i = clipIds.length - 1; i >= 0; i--) {
    content = (
      <g key={`clipg-${i}`} clipPath={`url(#${clipIds[i]})`}>
        {content}
      </g>
    );
  }

  return (
    <g transform={transformOf(node.transform)}>
      {clips.map((c, i) => (
        <clipPath key={clipIds[i]} id={clipIds[i]}>
          <path d={c.d} />
        </clipPath>
      ))}
      {content}
    </g>
  );
};

export interface PatchSvgProps {
  layers: Array<keyof typeof AOSP_PATCH_DRAWABLES | VNode>;
  size?: number;
  className?: string;
  tint?: string;
  title?: string;
  /** 逐层包裹 <g style>（只做旋转/透明度等呈现，不改 pathData） */
  layerStyle?: Array<React.CSSProperties | undefined>;
  /**
   * 'circle' = 套用 AdaptiveIconDrawable 的系统圆形遮罩（AOSP 规范：前景+背景
   * 由 launcher 用圆形/squircle mask 裁剪），用于舷窗式主视觉；'none' 展示 XML 原貌。
   */
  mask?: 'circle' | 'none';
}

/** 把一层或多层 AOSP vector drawable 叠进同一个 108×108 视口。 */
export const PatchSvg: React.FC<PatchSvgProps> = ({
  layers,
  size = 44,
  className = '',
  tint,
  title,
  layerStyle,
  mask = 'none',
}) => {
  const raw = useId();
  const uid = `p${raw.replace(/[^a-zA-Z0-9]/g, '')}`;
  const clipId = `${uid}-mask`;
  const body = layers.map((layer, i) => {
    const node = typeof layer === 'string' ? AOSP_PATCH_DRAWABLES[layer] : layer;
    if (!node) return null;
    const style = layerStyle?.[i];
    const view = <NodeView node={node} uid={uid} idx={`L${i}`} tint={tint} />;
    return style ? (
      <g key={i} style={style}>{view}</g>
    ) : (
      <g key={i}>{view}</g>
    );
  });
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 108 108"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      {mask === 'circle' && (
        <clipPath id={clipId}>
          <circle cx="54" cy="54" r="54" />
        </clipPath>
      )}
      {mask === 'circle' ? <g clipPath={`url(#${clipId})`}>{body}</g> : body}
    </svg>
  );
};
