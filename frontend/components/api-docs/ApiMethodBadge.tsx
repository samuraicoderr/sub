import React from "react";
import { ApiMethod } from "@/lib/api-docs-data";

interface ApiMethodBadgeProps {
  method: ApiMethod;
}

export function ApiMethodBadge({ method }: ApiMethodBadgeProps) {
  const methodColors: Record<ApiMethod, string> = {
    GET: "bg-[#c5f045]/20 text-[#8eb51f] dark:text-[#c5f045]",
    POST: "bg-blue-500/20 text-blue-600 dark:text-blue-400",
    PUT: "bg-orange-500/20 text-orange-600 dark:text-orange-400",
    PATCH: "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400",
    DELETE: "bg-red-500/20 text-red-600 dark:text-red-400",
  };

  return (
    <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-bold w-14 ${methodColors[method]}`}>
      {method}
    </span>
  );
}
