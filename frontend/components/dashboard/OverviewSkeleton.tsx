import React from 'react';

export function OverviewSkeleton() {
  return (
    <div className="space-y-8 w-full mt-2">
      <div className="flex flex-col gap-1">
        <div className="h-8 w-48 bg-slate-200 rounded-md animate-pulse"></div>
        <div className="h-4 w-64 bg-slate-200 rounded-md animate-pulse"></div>
      </div>
      
      <div className="grid gap-4 sm:grid-cols-3 mb-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-[#c5f045]/10 border border-[#c5f045]/40 rounded-md animate-pulse"></div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 bg-white border border-slate-200 rounded-md animate-pulse"></div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2 mt-8">
        <div className="h-[400px] bg-white border border-slate-200 rounded-md animate-pulse"></div>
        <div className="h-[400px] bg-white border border-slate-200 rounded-md animate-pulse"></div>
      </div>
    </div>
  );
}
