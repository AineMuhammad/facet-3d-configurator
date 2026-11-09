import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShopDemo } from "@/components/shop/ShopDemo";
import { listPublishedProducts } from "@/lib/products";

export const metadata: Metadata = { title: "Store demo", robots: { index: false } };

async function Demo() {
  await connection();
  return <ShopDemo products={await listPublishedProducts()} />;
}

export default function ShopExamplePage() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center"><span className="spinner" aria-label="Loading store" /></div>}>
      <Demo />
    </Suspense>
  );
}
