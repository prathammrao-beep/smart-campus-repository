import React from 'react';
import { FolderOpen } from 'lucide-react';

const EmptyState = ({ icon: Icon = FolderOpen, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
      <Icon className="h-6 w-6" />
    </div>
    <h4 className="font-display text-base font-bold text-slate-900">{title}</h4>
    {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
