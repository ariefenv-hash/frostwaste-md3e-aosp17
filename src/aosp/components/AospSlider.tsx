/* 转发壳 · 实验田 drop-in 单一真源
 * 原实现为 AOSP17 SliderTokens / BaseSlider.java 逐值移植，现合并到
 * md3e-try/drop-in 的 AospExpressiveSlider（同一套 tokens.xml 取值）。
 * 本文件只做 props 适配与令牌桥接，不保留第二份实现。 */
import React from 'react';
import { AospExpressiveSlider } from '../../drop-in/components/AospExpressiveSlider';
import { dropinRippleProps, dropinThemeTokens } from '../tokens/dropinBridge';

export interface AospSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  showValueBubble?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}

export const AospSlider: React.FC<AospSliderProps> = ({
  value, min, max, step = 1, onChange, formatValue, ariaLabel,
}) => (
  <AospExpressiveSlider
    label={ariaLabel || ''}
    value={value}
    min={min}
    max={max}
    step={step}
    size="xs"
    compact
    unit=""
    formatValue={formatValue}
    theme={dropinThemeTokens()}
    onChange={onChange}
    {...dropinRippleProps()}
  />
);
