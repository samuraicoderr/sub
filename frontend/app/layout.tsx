import type { Metadata } from "next";
import { AuthProviderClient } from "@/lib/api/auth/AuthProviderClient";
import { OrganizationProvider } from "@/lib/api/contexts/OrganizationContext";
import "./globals.css";
import { fontVariables } from "./fontstuff";

export const metadata: Metadata = {
  title: "Sub - Ghostwriting operations",
  description: "Sub is a ghostwriting operations and management platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scrollbar-hide">
      <body className={`scrollbar-hide ${fontVariables} antialiased`}>
        <AuthProviderClient>
          <OrganizationProvider>{children}</OrganizationProvider>
        </AuthProviderClient>
      </body>
    </html>
  );
}
