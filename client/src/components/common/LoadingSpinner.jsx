import React from 'react';

const LoadingSpinner = ({ label = 'Loading data...', fullScreen = false }) => {
  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-indigo-100 border-t-indigo-600" />
      {label && <p className="text-sm font-medium text-slate-500">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">{inner}</div>
    );
  }
  return inner;
};

export default LoadingSpinner;
