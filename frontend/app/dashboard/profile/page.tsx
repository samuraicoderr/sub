"use client";


import { Routes } from "@/lib/api/FrontendRoutes";
import { useRequiredAuth } from "@/lib/api/auth/authContext";
import { SmartAvatar } from "@/components/ui/SmartAvatar";
import { GraduationCap, Mail, ShieldCheck, UserRound } from "lucide-react";

export default function ProfilePage() {
  const { user } = useRequiredAuth();
  const fullName =
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
    user?.username ||
    "Student";

  return (
    <div className="space-y-8">
    </div>
  );
}
