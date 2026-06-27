"use client";

import React from "react";
import OperationsShell from "@/components/operations/OperationsShell";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <OperationsShell>{children}</OperationsShell>;
}

