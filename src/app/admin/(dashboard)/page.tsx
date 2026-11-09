import Link from "next/link";
import { Suspense } from "react";
import { CubeIcon, PlusIcon } from "@/components/ui/icons";
import { requireAdmin } from "@/lib/auth/session";
import { formatMoney } from "@/lib/config/price";
import type { ProductConfig } from "@/lib/config/schema";
import { listAllProducts } from "@/lib/products";

function swatchesOf(config: ProductConfig) {
  const option = config.options.find((o) => o.type === "color");
  return option?.type === "color" ? option.choices.slice(0, 3).map((c) => c.color) : [];
}

async function ProductTable() {
  await requireAdmin();
  const products = await listAllProducts();

  if (products.length === 0) {
    return (
      <div className="card p-12 text-center">
        <span className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
          <CubeIcon width={22} height={22} />
        </span>
        <p className="font-medium">No products yet</p>
        <p className="mt-1 text-sm text-muted">Upload a GLB model to create your first configurable product.</p>
        <Link href="/admin/products/new" className="btn btn-primary mt-4">
          <PlusIcon /> New product
        </Link>
      </div>
    );
  }

  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-surface-muted/50 text-xs uppercase tracking-wide text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Product</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">Options</th>
            <th scope="col" className="hidden px-4 py-3 font-medium sm:table-cell">Base price</th>
            <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Updated</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className="border-b border-border transition last:border-0 hover:bg-surface-muted/50">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex -space-x-1.5" aria-hidden>
                    {swatchesOf(p.config).map((c, i) => (
                      <span key={i} className="size-5 rounded-full border-2 border-surface shadow-card" style={{ background: c }} />
                    ))}
                  </span>
                  <div className="min-w-0">
                    <Link href={`/admin/products/${p.id}`} className="font-medium hover:text-accent" data-testid={`admin-product-${p.slug}`}>
                      {p.name}
                    </Link>
                    <span className="block text-xs text-muted">/{p.slug}</span>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3">
                <span className={`badge ${p.status === "published" ? "bg-success/10 text-success" : "bg-surface-muted text-muted ring-1 ring-border"}`}>
                  <span className={`size-1.5 rounded-full ${p.status === "published" ? "bg-success" : "bg-muted/60"}`} aria-hidden />
                  {p.status === "published" ? "Published" : "Draft"}
                </span>
              </td>
              <td className="hidden px-4 py-3 sm:table-cell">{p.config.options.length}</td>
              <td className="hidden px-4 py-3 tabular-nums sm:table-cell">{formatMoney(p.config.basePrice, p.config.currency)}</td>
              <td className="hidden px-4 py-3 text-muted md:table-cell">
                <time dateTime={p.updatedAt.toISOString()}>{p.updatedAt.toISOString().slice(0, 10)}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminHome() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="mt-1 text-sm text-muted">Upload models, define options and publish to your store.</p>
        </div>
        <Link href="/admin/products/new" className="btn btn-primary" data-testid="new-product">
          <PlusIcon /> New product
        </Link>
      </div>
      <Suspense fallback={<div className="card h-64 animate-pulse bg-surface-muted" aria-label="Loading products" />}>
        <ProductTable />
      </Suspense>
    </div>
  );
}
