import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ProductEditor } from "@/components/admin/editor/ProductEditor";
import { requireAdmin } from "@/lib/auth/session";
import { parseProductConfig } from "@/lib/config/schema";
import { env } from "@/lib/env";
import { getProductById } from "@/lib/products";

export const metadata = { title: "Edit product" };

async function Editor({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const product = await getProductById(id);
  if (!product) notFound();
  const parsed = parseProductConfig(product.config);
  if (!parsed.ok) {
    return (
      <div role="alert" className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-xl font-semibold">This product’s configuration is invalid</h1>
        <ul className="mt-3 list-disc pl-5 text-sm">
          {parsed.issues.map((i) => (
            <li key={i.path + i.message}>
              <code>{i.path}</code>: {i.message}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return <ProductEditor id={product.id} initialConfig={parsed.config} initialStatus={product.status} storageDriver={env().STORAGE_DRIVER} />;
}

export default function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="grid h-[calc(100dvh-3.5rem)] place-items-center" aria-busy="true">
          <span className="spinner" aria-label="Loading editor" />
        </div>
      }
    >
      <Editor {...props} />
    </Suspense>
  );
}
