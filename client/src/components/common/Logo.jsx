import React from 'react';
import { GraduationCap } from 'lucide-react';

const Logo = ({ size = 'md', dark = false, showTagline = false }) => {
  const sizes = {
    sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4', title: 'text-sm', sub: 'text-[10px]' },
    md: { box: 'h-10 w-10 rounded-xl', icon: 'h-5 w-5', title: 'text-base', sub: 'text-[11px]' },
    lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6', title: 'text-xl', sub: 'text-xs' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex ${s.box} shrink-0 items-center justify-center bg-gradient-to-br from-indigo-600 via-indigo-700 to-sky-500 text-white shadow-md shadow-indigo-600/25`}
      >
        <GraduationCap className={s.icon} />
      </div>
      <div className="min-w-0 leading-tight">
        <div
          className={`font-display font-extrabold tracking-tight ${s.title} ${
            dark ? 'text-white' : 'text-slate-900'
          }`}
        >
          IT&apos;S <span className={dark ? 'text-sky-400' : 'text-indigo-600'}>TIME</span>
        </div>
        <div
          className={`truncate font-medium ${s.sub} ${
            dark ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          {showTagline ? 'Smart Campus Repository' : 'Smart Campus Repository'}
        </div>
      </div>
    </div>
  );
};

export default Logo;
