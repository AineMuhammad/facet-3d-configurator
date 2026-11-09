import Link from "next/link";
import { Suspense } from "react";
import { NewProductForm } from "@/components/admin/NewProductForm";
import { requireAdmin } from "@/lib/auth/session";
import { env } from "@/lib/env";

export const metadata = { title: "New product" };

async function Form() {
  await requireAdmin();
  const { STORAGE_DRIVER, UPLOAD_MAX_MB } = env();
  return <NewProductForm driver={STORAGE_DRIVER} maxMb={UPLOAD_MAX_MB} />;
}

export default function NewProductPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <Link href="/admin" className="text-sm text-muted hover:text-foreground">
        ← Products
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-semibold tracking-tight">New product</h1>
      <Suspense fallback={<div className="card h-80 animate-pulse bg-surface-muted" />}>
        <Form />
      </Suspense>
    </div>
  );
}
