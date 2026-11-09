import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/AdminHeader";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Facet admin" }, robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-dvh">
      <AdminHeader />
      <main id="main">{children}</main>
    </div>
  );
}
