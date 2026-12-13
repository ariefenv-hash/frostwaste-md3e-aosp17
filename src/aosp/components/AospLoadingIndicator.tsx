/* 转发壳 · 实验田 drop-in 单一真源
 * 原实现按 LoadingIndicator.kt / MDC LoadingIndicatorAnimatorDelegate.java
 * 逐值移植；实验田 M3LoadingIndicator 同源（7 形状序列、650ms、90° 阶跃），
 * 现收敛为只保留 drop-in 一份实现，本文件做 size/contained/className 适配。 */
import React from 'react';
import { M3LoadingIndicator } from '../../drop-in/components/M3LoadingIndicator';
import { dropinThemeTokens } from '../tokens/dropinBridge';

export interface AospLoadingIndicatorProps {
  size?: number;
  contained?: boolean;
  className?: string;
}

export const AospLoadingIndicator: React.FC<AospLoadingIndicatorProps> = ({
  size = 48, contained = true, className = '',
}) => (
  <div className={className} style={{ display: 'inline-flex' }}>
    <M3LoadingIndicator
      theme={dropinThemeTokens()}
      indicatorSize={Math.round(size * 0.72)}
      containerSize={size}
      contained={contained}
      running
    />
  </div>
);
