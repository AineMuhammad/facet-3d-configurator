import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { decodeSelection, SHARE_PARAM } from "@/lib/config/url-state";
import { getPublishedProduct } from "@/lib/products";
import { Configurator } from "@/components/configurator/Configurator";
import { ConfiguratorSkeleton } from "@/components/configurator/ConfiguratorSkeleton";

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedProduct(slug);
  return product ? { title: product.name, description: product.tagline } : { title: "Product not found" };
}

async function ProductConfigurator({ params, searchParams }: PageProps<"/p/[slug]">) {
  const { slug } = await params;
  const product = await getPublishedProduct(slug);
  if (!product) notFound();
  const code = (await searchParams)[SHARE_PARAM];
  return (
    <Configurator
      config={product}
      initialSelection={decodeSelection(product, typeof code === "string" ? code : null)}
      mode="page"
    />
  );
}

export default function ProductPage(props: PageProps<"/p/[slug]">) {
  return (
    <Suspense fallback={<ConfiguratorSkeleton />}>
      <ProductConfigurator {...props} />
    </Suspense>
  );
}
