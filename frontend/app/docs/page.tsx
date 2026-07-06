import React from"react";
import Link from"next/link";

export default function DocsPage() {
 return (
 <div className="prose prose-slate max-w-none pb-20">
 
 {/* Breadcrumb - mobile only usually, but good to have */}
 <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-8 md:hidden">
 <span className="font-medium">Get Started</span>
 <span>›</span>
 <span className="font-bold text-slate-900 dark:text-slate-100">Introduction</span>
 </div>

 <div className="mb-10">
 <p className="text-[#a0c538] font-bold text-sm mb-3">Get Started</p>
 <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-6 font-serif">
 API Reference
 </h1>
 <p className="text-lg text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
 The formal reference for the Sub Partner API. Authentication, endpoints, errors, webhooks.
 </p>
 </div>

 <div className="text-slate-700 dark:text-slate-300 leading-relaxed space-y-6">
 <p>
 The Sub Partner API gives platforms, marketplaces, and fintechs programmatic access to:
 </p>

 <ul className="list-disc pl-6 space-y-3 font-medium">
 <li><strong className="text-slate-900 dark:text-slate-100">Subscription lifecycle</strong> management for continuous billing.</li>
 <li><strong className="text-slate-900 dark:text-slate-100">Invoicing</strong> and prorated upgrades/downgrades.</li>
 <li><strong className="text-slate-900 dark:text-slate-100">Webhook subscriptions</strong> for real-time payment events.</li>
 </ul>

 <p className="mt-8">
 This is the technical reference. For the conceptual overview, start at{""}
 <Link href="#" className="text-slate-900 dark:text-slate-100 font-bold underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900 transition-colors">
 Partner Portal → Overview
 </Link>.
 </p>
 </div>

 <hr className="my-12 border-slate-200 dark:border-slate-700" />

 {/* Sections */}
 <section id="api-versioning" className="mb-12 scroll-mt-24">
 <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6 font-serif">Base URLs</h2>
 
 <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
 <table className="w-full text-left text-sm whitespace-nowrap">
 <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
 <tr>
 <th className="px-4 py-3 font-bold">Environment</th>
 <th className="px-4 py-3 font-bold">Base URL</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-slate-200 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400">
 <tr>
 <td className="px-4 py-4 font-bold text-slate-900 dark:text-slate-100">Sandbox</td>
 <td className="px-4 py-4"><code className="bg-slate-100 dark:bg-slate-800 text-[#a0c538] px-1.5 py-0.5 rounded text-xs font-mono">https://sub-api.up.railway.app/v1</code></td>
 </tr>
 <tr>
 <td className="px-4 py-4 font-bold text-slate-900 dark:text-slate-100">Production</td>
 <td className="px-4 py-4"><code className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-1.5 py-0.5 rounded text-xs font-mono">https://sub-api.up.railway.app/v1</code></td>
 </tr>
 </tbody>
 </table>
 </div>
 
 <p className="text-slate-700 dark:text-slate-300 mt-6 font-medium">
 All endpoints are HTTPS.
 </p>

 <div className="mt-6 bg-[#fffdeb] border border-[#f5e393] p-4 rounded-lg flex items-start gap-3">
 <div className="text-yellow-600 mt-0.5">⚠️</div>
 <div className="text-sm text-yellow-900">
 <strong>The live sandbox isn't active yet.</strong> We're finalising the synthetic-user dataset and the sandbox webhook delivery infrastructure. The endpoints and shapes below are the spec we're shipping against.
 </div>
 </div>
 </section>

 <section id="content-type" className="mb-12 scroll-mt-24">
 <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-6 font-serif">API versioning</h2>
 <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
 The current API version is <code className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-1.5 py-0.5 rounded text-sm font-mono">v1</code>. Versioning is in the URL path (<code className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-1.5 py-0.5 rounded text-sm font-mono">/v1/...</code>). Breaking changes go in a new version (e.g., <code className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-1.5 py-0.5 rounded text-sm font-mono">/v2/...</code>) with deprecation notice for the old version on a documented timeline.
 </p>
 </section>

 </div>
 );
}
