/* 转发壳 · 实验田 drop-in 单一真源
 * 原实现为 AOSP17 SwitchTokens 逐值移植，现与 md3e-try/drop-in 的
 * AospExpressiveSwitch（同为 MDC-Android 1.14.0 materialswitch 真源）合并：
 * 全仓只保留 drop-in 一份实现，本文件仅做 props 适配，保持导出名不变，
 * 所有调用点（SettingsModal / RuleAssembler）零改动。 */
import React from 'react';
import { AospExpressiveSwitch } from '../../drop-in/components/AospExpressiveSwitch';
import { dropinRippleProps, dropinSwitchColors } from '../tokens/dropinBridge';

export interface AospSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  showIcons?: boolean;
  ariaLabel?: string;
  id?: string;
}

export const AospSwitch: React.FC<AospSwitchProps> = ({
  checked, onChange, disabled = false, showIcons = true, ariaLabel, id,
}) => (
  <span id={id}>
    <AospExpressiveSwitch
      checked={checked}
      onChange={onChange}
      ariaLabel={ariaLabel || '开关'}
      showIcons={showIcons}
      disabled={disabled}
      {...dropinRippleProps()}
      {...dropinSwitchColors()}
    />
  </span>
);
