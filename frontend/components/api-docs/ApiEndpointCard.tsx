"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, Lock } from "lucide-react";
import { ApiEndpoint } from "@/lib/api-docs-data";
import { ApiMethodBadge } from "./ApiMethodBadge";

interface ApiEndpointCardProps {
  endpoint: ApiEndpoint;
  defaultExpanded?: boolean;
}

export function ApiEndpointCard({ endpoint, defaultExpanded = false }: ApiEndpointCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // Method specific colors for the card border/header
  const methodColors = {
    GET: "border-[#c5f045]/50 bg-[#c5f045]/5 dark:border-[#c5f045]/30 dark:bg-[#c5f045]/5",
    POST: "border-blue-500/50 bg-blue-500/5 dark:border-blue-500/30 dark:bg-blue-500/5",
    PUT: "border-orange-500/50 bg-orange-500/5 dark:border-orange-500/30 dark:bg-orange-500/5",
    PATCH: "border-yellow-500/50 bg-yellow-500/5 dark:border-yellow-500/30 dark:bg-yellow-500/5",
    DELETE: "border-red-500/50 bg-red-500/5 dark:border-red-500/30 dark:bg-red-500/5",
  };

  return (
    <div className={`border rounded-lg mb-4 overflow-hidden transition-all duration-200 ${methodColors[endpoint.method]}`}>
      {/* Header (Clickable) */}
      <div 
        className="flex items-center justify-between p-3 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-4">
          <button className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
          </button>
          
          <ApiMethodBadge method={endpoint.method} />
          
          <span className="font-mono font-bold text-sm text-slate-800 dark:text-slate-200">
            {endpoint.path}
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline-block text-xs font-medium text-slate-500 dark:text-slate-400 max-w-[250px] truncate">
            {endpoint.summary}
          </span>
          <Lock size={14} className="text-slate-400" />
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="p-4 md:p-6 bg-white dark:bg-[#0f0f0f] border-t border-slate-200 dark:border-slate-800/50">
          
          <div className="mb-6">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {endpoint.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Left Column: Parameters */}
            <div>
              {endpoint.parameters && endpoint.parameters.length > 0 ? (
                <div className="mb-6">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3 border-b border-slate-200 dark:border-slate-800 pb-2">
                    Parameters
                  </h4>
                  <ul className="flex flex-col gap-3">
                    {endpoint.parameters.map((param, idx) => (
                      <li key={idx} className="flex flex-col gap-1 border-b border-slate-100 dark:border-slate-800/50 pb-3 last:border-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200">
                            {param.name}
                          </span>
                          {param.required && (
                            <span className="text-[10px] text-red-600 dark:text-red-400 font-bold uppercase tracking-wider">Required</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                          <span>{param.type}</span>
                          <span className="text-slate-300 dark:text-slate-600">|</span>
                          <span>({param.in})</span>
                        </div>
                        {param.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                            {param.description}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="mb-6">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3 border-b border-slate-200 dark:border-slate-800 pb-2">
                    Parameters
                  </h4>
                  <p className="text-xs text-slate-500 italic">No parameters</p>
                </div>
              )}
            </div>

            {/* Right Column: Code snippets (Requests / Responses) */}
            <div>
              {endpoint.requestBodyExample && (
                <div className="mb-6">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">
                    Request Body
                  </h4>
                  <div className="rounded-lg overflow-hidden border border-slate-800 bg-[#1e1e1e]">
                    <div className="bg-[#2d2d2d] px-4 py-1.5 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">application/json</span>
                    </div>
                    <pre className="p-4 text-xs font-mono text-slate-300 overflow-x-auto">
                      <code>{endpoint.requestBodyExample}</code>
                    </pre>
                  </div>
                </div>
              )}

              {endpoint.responses && endpoint.responses.length > 0 && (
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">
                    Responses
                  </h4>
                  {endpoint.responses.map((resp, idx) => (
                    <div key={idx} className="mb-4 last:mb-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-xs font-bold ${
                          resp.code >= 200 && resp.code < 300 
                            ? 'bg-green-500/20 text-green-600 dark:text-green-400' 
                            : 'bg-red-500/20 text-red-600 dark:text-red-400'
                        }`}>
                          {resp.code}
                        </span>
                        <span className="text-xs text-slate-600 dark:text-slate-400">{resp.description}</span>
                      </div>
                      
                      {resp.example && (
                        <div className="rounded-lg overflow-hidden border border-slate-800 bg-[#1e1e1e]">
                           <div className="bg-[#2d2d2d] px-4 py-1.5 flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-300">Example Response</span>
                          </div>
                          <pre className="p-4 text-xs font-mono text-[#a6accd] overflow-x-auto">
                            <code>{resp.example}</code>
                          </pre>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
