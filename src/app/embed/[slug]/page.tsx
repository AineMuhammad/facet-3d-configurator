import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { decodeSelection } from "@/lib/config/url-state";
import { parseAllowedOrigins } from "@/lib/embed/protocol";
import { parseEmbedParams, readableForeground } from "@/lib/embed/params";
import { env } from "@/lib/env";
import { getPublishedProduct } from "@/lib/products";
import { Configurator } from "@/components/configurator/Configurator";
import { ConfiguratorSkeleton } from "@/components/configurator/ConfiguratorSkeleton";

export const metadata = { robots: { index: false } };

async function EmbeddedConfigurator({ params, searchParams }: PageProps<"/embed/[slug]">) {
  const { slug } = await params;
  const product = await getPublishedProduct(slug);
  if (!product) notFound();
  const options = parseEmbedParams(await searchParams);
  const style = options.accent
    ? ({ "--accent": options.accent, "--accent-foreground": readableForeground(options.accent) } as CSSProperties)
    : undefined;

  return (
    <div style={style} className="bg-surface" data-testid="embed-root" data-theme-scope>
      <Configurator
        config={product}
        initialSelection={decodeSelection(product, options.c)}
        mode="embed"
        ui={options.ui}
        showCart={options.cart}
        allowedOrigins={parseAllowedOrigins(env().EMBED_ALLOWED_ORIGINS)}
      />
    </div>
  );
}

export default function EmbedPage(props: PageProps<"/embed/[slug]">) {
  return (
    <Suspense fallback={<ConfiguratorSkeleton embed />}>
      <EmbeddedConfigurator {...props} />
    </Suspense>
  );
}
