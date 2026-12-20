import React from 'react';

const TONES = {
  indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
  sky: 'bg-sky-50 text-sky-600 ring-sky-100',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  rose: 'bg-rose-50 text-rose-600 ring-rose-100',
  orange: 'bg-orange-50 text-orange-600 ring-orange-100',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  violet: 'bg-violet-50 text-violet-600 ring-violet-100',
};

const StatCard = ({ title, value, subtitle, icon: Icon, tone = 'indigo', onClick }) => {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      onClick={onClick}
      className={`card group flex w-full items-start justify-between p-5 text-left transition-all duration-150 ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-elevated' : ''
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        <p className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
          {value ?? 0}
        </p>
        {subtitle && <p className="mt-1 truncate text-xs text-slate-500">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform group-hover:scale-105 ${
            TONES[tone] || TONES.indigo
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </Wrapper>
  );
};

export default StatCard;
