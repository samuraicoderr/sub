import React from "react";
import { apiEndpoints } from "@/lib/api-docs-data";
import { ApiEndpointCard } from "@/components/api-docs/ApiEndpointCard";

export default function ApiReferencePage() {
  // Group endpoints by tag
  const groupedEndpoints = apiEndpoints.reduce((acc, endpoint) => {
    if (!acc[endpoint.tag]) {
      acc[endpoint.tag] = [];
    }
    acc[endpoint.tag].push(endpoint);
    return acc;
  }, {} as Record<string, typeof apiEndpoints>);

  return (
    <div className="pb-20">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-4 logo-font tracking-tight">API Reference</h1>
        <p className="text-lg text-slate-600 dark:text-slate-400">
          Backend API documentation for sub_dev. Utilize these endpoints to build powerful integrations.
        </p>
      </div>

      <div className="flex flex-col gap-12">
        {Object.entries(groupedEndpoints).map(([tag, endpoints]) => (
          <section key={tag} id={tag.toLowerCase().replace(/\s+/g, '-')}>
            <div className="mb-6 pb-2 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{tag}</h2>
            </div>
            <div className="flex flex-col gap-2">
              {endpoints.map((endpoint, idx) => (
                <ApiEndpointCard 
                  key={endpoint.id} 
                  endpoint={endpoint} 
                  // Expand the first endpoint of the first group by default for demo
                  defaultExpanded={tag === "Audit Logs" && idx === 0}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
