"use client";

import React from "react";
import DashboardShell from "@/components/app/layout/DashboardShell";
import { QueryProvider } from "@/lib/api/query";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <QueryProvider>
      <DashboardShell>{children}</DashboardShell>
    </QueryProvider>
  );
}
