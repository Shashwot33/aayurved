import AdminSessionGuard from "./AdminSessionGuard";
import { getStaffAccess } from "@/lib/admin/auth";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Staff administration",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const access = await getStaffAccess();
  return <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">{access.status === "authorized" && <AdminSessionGuard />}{children}</div>;
}
