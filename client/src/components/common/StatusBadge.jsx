import React from 'react';
import { STATUS_CONFIG, RISK_CONFIG } from '../../utils/formatters';

export const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || {
    label: status || 'Unknown',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
};

export const RiskBadge = ({ score = 0, riskLevel = 'low', showLabel = false }) => {
  const cfg = RISK_CONFIG[riskLevel] || RISK_CONFIG.low;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${cfg.classes}`}
    >
      <span>{Number(score).toFixed(1)}%</span>
      {showLabel && <span className="opacity-80">• {cfg.label}</span>}
    </span>
  );
};
