import React from 'react';

export function TableSkeleton() {
  return (
    <div className="space-y-4 w-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="h-8 w-48 bg-slate-200 rounded-md animate-pulse"></div>
          <div className="mt-2 h-4 w-64 bg-slate-200 rounded-md animate-pulse"></div>
        </div>
        <div className="h-10 w-32 bg-slate-200 rounded-full animate-pulse"></div>
      </div>
      {/* Mobile Skeleton */}
      <div className="block md:hidden space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-md border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="h-4 w-32 bg-slate-200 rounded animate-pulse"></div>
              <div className="h-4 w-24 bg-slate-200 rounded animate-pulse"></div>
            </div>
            <div className="space-y-2">
              <div className="h-4 w-48 bg-slate-200 rounded animate-pulse"></div>
              <div className="h-4 w-20 bg-slate-200 rounded animate-pulse"></div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Skeleton */}
      <div className="hidden md:block overflow-hidden rounded-md border border-slate-200 bg-white">
        <div className="h-12 border-b border-slate-200 bg-slate-50 flex items-center px-6 gap-12">
          <div className="h-4 w-24 bg-slate-200 rounded animate-pulse"></div>
          <div className="h-4 w-32 bg-slate-200 rounded animate-pulse"></div>
          <div className="h-4 w-20 bg-slate-200 rounded animate-pulse"></div>
        </div>
        <div className="divide-y divide-slate-200">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center px-6 py-5 gap-12">
              <div className="h-4 w-32 bg-slate-200 rounded animate-pulse"></div>
              <div className="h-4 w-48 bg-slate-200 rounded animate-pulse"></div>
              <div className="h-4 w-24 bg-slate-200 rounded animate-pulse"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
