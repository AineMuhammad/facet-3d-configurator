"use client";

import { CopyIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/Toast";
import { useOrigin } from "@/lib/hooks/use-browser-value";

function Snippet({ title, code }: { title: string; code: string }) {
  const toast = useToast();
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => navigator.clipboard.writeText(code).then(() => toast("Copied", "success"), () => toast("Copy failed", "error"))}
        >
          <CopyIcon /> Copy
        </button>
      </div>
      <pre className="overflow-x-auto rounded-ui bg-foreground p-3 text-xs leading-relaxed text-background">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function EmbedPanel({ slug, published }: { slug: string; published: boolean }) {
  const origin = useOrigin() || "https://your-app.example.com";

  return (
    <div className="space-y-5">
      {!published && (
        <p role="status" className="rounded-ui bg-surface-muted p-3 text-sm">
          Publish this product before embedding it; drafts are not served to the public.
        </p>
      )}
      <Snippet title="One-line script (recommended)" code={`<script src="${origin}/embed.js" data-product="${slug}" async></script>`} />
      <Snippet
        title="Plain iframe"
        code={`<iframe src="${origin}/embed/${slug}" title="3D configurator"\n  style="width:100%;height:640px;border:0"\n  allow="xr-spatial-tracking; fullscreen; clipboard-write" loading="lazy"></iframe>`}
      />
      <Snippet
        title="JavaScript API"
        code={`const configurator = FacetConfigurator.instances[0];
configurator.on("change", (c) => console.log(c.price.total, c.code));
configurator.on("addToCart", (c) => addToMyCart(c));
await configurator.setOption("color", "black");
const current = await configurator.getConfiguration();`}
      />
      <p className="text-xs text-muted">
        Options: <code>data-ui=&quot;minimal&quot;</code> (viewer only), <code>data-cart=&quot;false&quot;</code>, <code>data-accent=&quot;#ff5500&quot;</code>,{" "}
        <code>data-height=&quot;700px&quot;</code>. See README → Embedding.
      </p>
    </div>
  );
}
