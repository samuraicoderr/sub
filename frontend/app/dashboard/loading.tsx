import appConfig from"@/lib/appconfig";

export default function Loading() {
  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 mt-2">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="h-8 w-48 bg-slate-200 rounded-md animate-pulse"></div>
        <div className="h-10 w-32 bg-slate-200 rounded-full animate-pulse"></div>
      </div>
      
      {/* Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 bg-slate-200 rounded-md animate-pulse"></div>
        ))}
      </div>

      {/* Main List/Table Skeleton */}
      <div className="h-[400px] w-full bg-slate-200 rounded-md animate-pulse"></div>
    </div>
  );
}