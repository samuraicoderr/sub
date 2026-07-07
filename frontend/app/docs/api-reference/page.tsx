import React from"react";
import { apiEndpoints } from"@/lib/api-docs-data";
import { ApiEndpointCard } from"@/components/api-docs/ApiEndpointCard";

export default async function ApiReferencePage(props: { searchParams?: Promise<{ [key: string]: string | string[] | undefined }> | any }) {
 const searchParams = await props.searchParams;
 const q = searchParams?.q;
 const query = typeof q === 'string' ? q.toLowerCase() :"";

 // Filter endpoints
 const filteredEndpoints = query 
 ? apiEndpoints.filter(ep => 
 (ep.title || '').toLowerCase().includes(query) || 
 (ep.description || '').toLowerCase().includes(query) || 
 (ep.path || '').toLowerCase().includes(query) ||
 (ep.tag || '').toLowerCase().includes(query)
 )
 : apiEndpoints;

 // Group endpoints by tag
 const groupedEndpoints = filteredEndpoints.reduce((acc, endpoint) => {
 if (!acc[endpoint.tag]) {
 acc[endpoint.tag] = [];
 }
 acc[endpoint.tag].push(endpoint);
 return acc;
 }, {} as Record<string, typeof apiEndpoints>);

 return (
 <div className="pb-20">
 <div className="mb-10">
 <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 dark:text-white mb-4 logo-font tracking-tight">API Reference</h1>
 <p className="text-lg text-slate-600 dark:text-slate-400">
 Backend API documentation for sub_dev. Utilize these endpoints to build powerful integrations.
 </p>
 </div>

 <div className="flex flex-col gap-12">
 {Object.keys(groupedEndpoints).length === 0 ? (
 <div className="py-12 text-center text-slate-500 dark:text-slate-400">
 No API endpoints found matching"{query}".
 </div>
 ) : (
 Object.entries(groupedEndpoints).map(([tag, endpoints]) => (
 <section key={tag} id={tag.toLowerCase().replace(/\s+/g, '-')} className="scroll-mt-32">
 <div className="mb-6 pb-2 border-b border-slate-200 dark:border-slate-700 dark:border-slate-800">
 <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 dark:text-white">{tag}</h2>
 </div>
 <div className="flex flex-col gap-2">
 {endpoints.map((endpoint, idx) => (
 <ApiEndpointCard 
 key={endpoint.id} 
 endpoint={endpoint} 
 // Expand the first endpoint of the first group by default for demo
 defaultExpanded={tag ==="Audit Logs" && idx === 0}
 />
 ))}
 </div>
 </section>
 ))
 )}
 </div>
 </div>
 );
}
