"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deleteProduct, saveProduct, setStatus } from "@/app/admin/product-actions";
import { Dialog } from "@/components/ui/Dialog";
import { useToast } from "@/components/ui/Toast";
import type { ViewerHandle } from "@/components/viewer/Viewer";
import { ViewerShell } from "@/components/viewer/ViewerShell";
import { findMissingMeshes, resolveAppearance } from "@/lib/config/appearance";
import { type ConfigIssue, parseProductConfig, type ProductConfig } from "@/lib/config/schema";
import { normalizeSelection, type Selection } from "@/lib/config/selection";
import { CamerasPanel } from "./CamerasPanel";
import { DetailsPanel } from "./DetailsPanel";
import { EmbedPanel } from "./EmbedPanel";
import { HotspotsPanel } from "./HotspotsPanel";
import { buildTree, flattenNames, MeshTree, type TreeNode } from "./MeshTree";
import { OptionsPanel } from "./OptionsPanel";
import { PartsPanel } from "./PartsPanel";
import type { EditorContext } from "./types";

const TABS = ["Details", "Parts", "Options", "Cameras", "Hotspots", "Embed"] as const;
type Tab = (typeof TABS)[number];

/** "options.1.choices.0.label" → "Option “Colour” › Choice “Oak” › label" */
function describePath(config: ProductConfig, path: string) {
  const [section, index, sub, subIndex, ...rest] = path.split(".");
  const i = Number(index);
  const named = (label: string | undefined, fallback: string) => (label ? `“${label}”` : fallback);
  switch (section) {
    case "options": {
      const option = config.options[i];
      const head = `Option ${named(option?.label, `#${i + 1}`)}`;
      if (sub === "choices" && option && option.type !== "toggle") {
        return [head, `Choice ${named(option.choices[Number(subIndex)]?.label, `#${Number(subIndex) + 1}`)}`, ...rest].join(" › ");
      }
      return [head, sub].filter(Boolean).join(" › ");
    }
    case "parts":
      return [`Part ${named(config.parts[i]?.label, `#${i + 1}`)}`, sub].filter(Boolean).join(" › ");
    case "cameraPresets":
      return [`Camera ${named(config.cameraPresets[i]?.label, `#${i + 1}`)}`, sub].filter(Boolean).join(" › ");
    case "hotspots":
      return [`Hotspot ${named(config.hotspots[i]?.label, `#${i + 1}`)}`, sub].filter(Boolean).join(" › ");
    default:
      return path || "Product";
  }
}

interface Props {
  id: string;
  initialConfig: ProductConfig;
  initialStatus: "draft" | "published";
  storageDriver: "local" | "blob";
}

export function ProductEditor({ id, initialConfig, initialStatus, storageDriver }: Props) {
  const [config, setConfig] = useState(initialConfig);
  const [savedConfig, setSavedConfig] = useState(initialConfig);
  const [status, setStatusState] = useState(initialStatus);
  const [tab, setTab] = useState<Tab>("Parts");
  const [tree, setTree] = useState<TreeNode[] | null>(null);
  const [checkedMeshes, setCheckedMeshes] = useState<Set<string>>(new Set());
  const [hovered, setHovered] = useState<string | null>(null);
  const [previewInput, setPreviewInput] = useState<Selection>({});
  const [placingHotspot, setPlacingHotspot] = useState<string | null>(null);
  const [serverIssues, setServerIssues] = useState<ConfigIssue[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const viewerRef = useRef<ViewerHandle>(null);
  const toast = useToast();

  const validation = useMemo(() => parseProductConfig(config), [config]);
  const issues = useMemo(() => (validation.ok ? serverIssues : validation.issues), [validation, serverIssues]);
  const issueMap = useMemo(() => new Map(issues.map((i) => [i.path, i.message])), [issues]);
  const dirty = config !== savedConfig && JSON.stringify(config) !== JSON.stringify(savedConfig);
  const missing = useMemo(() => (tree ? findMissingMeshes(config, flattenNames(tree)) : []), [config, tree]);

  const preview = useMemo(() => normalizeSelection(config, previewInput), [config, previewInput]);
  const appearance = useMemo(() => resolveAppearance(config, preview), [config, preview]);
  const highlight = useMemo(() => [...checkedMeshes, ...(hovered ? [hovered] : [])], [checkedMeshes, hovered]);

  const partsByMesh = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const part of config.parts) for (const mesh of part.meshes) map.set(mesh, [...(map.get(mesh) ?? []), part.label]);
    return map;
  }, [config.parts]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = useCallback((mutate: (draft: ProductConfig) => void) => {
    setServerIssues([]);
    setConfig((prev) => {
      const next = structuredClone(prev);
      mutate(next);
      return next;
    });
  }, []);

  const onPick = useCallback(
    (point: [number, number, number]) => {
      if (!placingHotspot) return;
      const rounded = point.map((n) => Math.round(n * 1000) / 1000) as [number, number, number];
      edit((c) => {
        const hotspot = c.hotspots.find((h) => h.id === placingHotspot);
        if (hotspot) hotspot.position = rounded;
      });
      setPlacingHotspot(null);
      toast("Hotspot placed", "success");
    },
    [placingHotspot, edit, toast],
  );

  const save = () =>
    startTransition(async () => {
      const result = await saveProduct(id, config);
      if (result.ok) {
        setSavedConfig(config);
        setServerIssues([]);
        toast("Saved", "success");
      } else {
        setServerIssues(result.issues ?? []);
        toast(result.error, "error");
      }
    });

  const togglePublished = () =>
    startTransition(async () => {
      const next = status === "published" ? "draft" : "published";
      if (next === "published" && dirty) return void toast("Save your changes before publishing.", "error");
      const result = await setStatus(id, next);
      if (result.ok) {
        setStatusState(next);
        toast(next === "published" ? "Published" : "Unpublished", "success");
      } else toast(result.error, "error");
    });

  const ctx: EditorContext = {
    config,
    edit,
    issues: issueMap,
    checkedMeshes,
    setCheckedMeshes,
    viewerRef,
    preview,
    setPreview: (optionId, value) => setPreviewInput((p) => ({ ...p, [optionId]: value })),
    placingHotspot,
    setPlacingHotspot,
    storageDriver,
  };

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col lg:h-[calc(100dvh-3.5rem)]">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-4 py-2.5">
        <Link href="/admin" className="text-sm text-muted hover:text-foreground">
          ← Products
        </Link>
        <h1 className="mr-auto truncate text-base font-semibold tracking-tight">{config.name || "Untitled product"}</h1>
        <span
          className={`badge ${status === "published" ? "bg-success/10 text-success" : "bg-surface-muted text-muted ring-1 ring-border"}`}
          data-testid="product-status"
        >
          {status === "published" ? "Published" : "Draft"}
        </span>
        {dirty && <span className="text-xs text-muted">Unsaved changes</span>}
        {status === "published" && (
          <a href={`/p/${savedConfig.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost">
            View live
          </a>
        )}
        <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
          Delete
        </button>
        <button type="button" className="btn btn-secondary" onClick={togglePublished} disabled={pending} data-testid="toggle-publish">
          {status === "published" ? "Unpublish" : "Publish"}
        </button>
        <button type="button" className="btn btn-primary" onClick={save} disabled={pending || !dirty || !validation.ok} data-testid="save-product">
          {pending ? "Saving…" : "Save"}
        </button>
      </div>

      {(issues.length > 0 || missing.length > 0) && (
        <div role="alert" className="border-b border-border bg-danger/5 px-4 py-2 text-sm">
          {issues.length > 0 && (
            <details>
              <summary className="cursor-pointer font-medium text-danger">
                {issues.length} problem{issues.length === 1 ? "" : "s"} to fix before saving
              </summary>
              <ul className="mt-1 list-disc pl-5 text-foreground">
                {issues.slice(0, 12).map((issue) => (
                  <li key={`${issue.path}-${issue.message}`}>
                    {describePath(config, issue.path)}: {issue.message}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {missing.length > 0 && <p className="text-danger">Not found in the model: {missing.join(", ")}</p>}
        </div>
      )}

      <div className="grid min-h-0 flex-1 lg:grid-cols-[16rem_1fr_28rem]">
        <section className="order-2 max-h-80 min-h-0 border-b border-border bg-surface lg:order-1 lg:max-h-none lg:border-b-0 lg:border-r" aria-label="Model tree">
          <MeshTree
            tree={tree}
            checked={checkedMeshes}
            onToggle={(name) =>
              setCheckedMeshes((prev) => {
                const next = new Set(prev);
                if (next.has(name)) next.delete(name);
                else next.add(name);
                return next;
              })
            }
            onHover={setHovered}
            partsByMesh={partsByMesh}
          />
        </section>

        <section className="stage relative order-1 h-[50vh] lg:order-2 lg:h-auto" aria-label="Preview">
          <ViewerShell
            className={`h-full ${placingHotspot ? "cursor-crosshair" : ""}`}
            eager
            config={config}
            appearance={appearance}
            environmentId={config.environment.preset}
            background={config.environment.background}
            showHotspots
            handleRef={viewerRef}
            highlight={highlight}
            onModelLoaded={(info) => setTree(buildTree(info.root.children[0] ?? info.root))}
            onPick={placingHotspot ? onPick : undefined}
          />
          {placingHotspot && (
            <p className="absolute inset-x-0 top-3 mx-auto w-fit rounded-full bg-foreground px-3.5 py-1.5 text-xs text-background shadow-float">
              Click the model to place the hotspot · <button type="button" className="underline" onClick={() => setPlacingHotspot(null)}>Cancel</button>
            </p>
          )}
        </section>

        <section className="order-3 flex min-h-0 flex-col border-border bg-surface lg:border-l" aria-label="Product settings">
          <div role="tablist" aria-label="Editor sections" className="flex gap-1 overflow-x-auto border-b border-border px-3 py-2 [scrollbar-width:none]">
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                id={`tab-${t}`}
                aria-selected={tab === t}
                aria-controls={`panel-${t}`}
                onClick={() => setTab(t)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[0.8125rem] font-medium transition ${tab === t ? "bg-foreground text-background" : "text-muted hover:bg-surface-muted hover:text-foreground"}`}
              >
                {t}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="min-h-0 flex-1 overflow-y-auto p-4">
            {tab === "Details" && <DetailsPanel config={config} edit={edit} issues={issueMap} />}
            {tab === "Parts" && <PartsPanel {...ctx} />}
            {tab === "Options" && <OptionsPanel {...ctx} />}
            {tab === "Cameras" && <CamerasPanel {...ctx} />}
            {tab === "Hotspots" && <HotspotsPanel {...ctx} />}
            {tab === "Embed" && <EmbedPanel slug={savedConfig.slug} published={status === "published"} />}
          </div>
        </section>
      </div>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete product?"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={() => startTransition(() => deleteProduct(id).then(() => undefined))} disabled={pending}>
              Delete permanently
            </button>
          </>
        }
      >
        <p className="text-sm">
          “{config.name}” will be removed and its public page and embeds will stop working. Uploaded files are kept.
        </p>
      </Dialog>
    </div>
  );
}
