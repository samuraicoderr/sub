import React from 'react';

export function DetailSkeleton() {
  return (
    <div className="space-y-6 w-full max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="h-8 w-64 bg-slate-200 rounded-md animate-pulse"></div>
          <div className="mt-2 h-4 w-40 bg-slate-200 rounded-md animate-pulse"></div>
        </div>
        <div className="h-10 w-24 bg-slate-200 rounded-full animate-pulse"></div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-md border border-slate-200 bg-white p-6 space-y-6">
          <div className="space-y-2">
            <div className="h-4 w-24 bg-slate-200 rounded animate-pulse"></div>
            <div className="h-10 w-full bg-slate-200 rounded animate-pulse"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-32 bg-slate-200 rounded animate-pulse"></div>
            <div className="h-10 w-full bg-slate-200 rounded animate-pulse"></div>
          </div>
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-6 space-y-6">
          <div className="space-y-2">
            <div className="h-4 w-20 bg-slate-200 rounded animate-pulse"></div>
            <div className="h-10 w-full bg-slate-200 rounded animate-pulse"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 w-28 bg-slate-200 rounded animate-pulse"></div>
            <div className="h-10 w-full bg-slate-200 rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
