"use client";

import { useMemo, useState } from "react";
import { type Object3D, Mesh } from "three";
import { ChevronIcon } from "@/components/ui/icons";

export interface TreeNode {
  name: string;
  isMesh: boolean;
  children: TreeNode[];
}

/** Named nodes only; unnamed wrappers are skipped and their children hoisted. */
export function buildTree(object: Object3D): TreeNode[] {
  return object.children.flatMap((child) => {
    const children = buildTree(child);
    if (!child.name) return children;
    let isMesh = child instanceof Mesh;
    if (!isMesh && children.length === 0) child.traverse((o) => (isMesh ||= o instanceof Mesh));
    return [{ name: child.name, isMesh, children }];
  });
}

export function flattenNames(nodes: TreeNode[]): string[] {
  return nodes.flatMap((n) => [n.name, ...flattenNames(n.children)]);
}

interface Props {
  tree: TreeNode[] | null;
  checked: Set<string>;
  onToggle: (name: string) => void;
  onHover: (name: string | null) => void;
  partsByMesh: Map<string, string[]>;
}

function filterTree(nodes: TreeNode[], query: string): TreeNode[] {
  if (!query) return nodes;
  return nodes.flatMap((n) => {
    const children = filterTree(n.children, query);
    return n.name.toLowerCase().includes(query) || children.length ? [{ ...n, children }] : [];
  });
}

function Row({ node, depth, ...props }: Omit<Props, "tree"> & { node: TreeNode; depth: number }) {
  const [open, setOpen] = useState(depth < 2);
  const parts = props.partsByMesh.get(node.name);
  return (
    <li role="treeitem" aria-expanded={node.children.length ? open : undefined} aria-selected={props.checked.has(node.name)}>
      <div
        className="flex items-center gap-1 rounded px-1 py-0.5 hover:bg-surface-muted"
        style={{ paddingLeft: depth * 14 + 4 }}
        onMouseEnter={() => props.onHover(node.name)}
        onMouseLeave={() => props.onHover(null)}
      >
        {node.children.length ? (
          <button type="button" className="grid size-6 place-items-center rounded text-muted" onClick={() => setOpen(!open)} aria-label={`${open ? "Collapse" : "Expand"} ${node.name}`}>
            <ChevronIcon width={14} height={14} className={`transition ${open ? "rotate-90" : ""}`} />
          </button>
        ) : (
          <span className="size-6" aria-hidden />
        )}
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 shrink-0 accent-[var(--accent)]"
            checked={props.checked.has(node.name)}
            onChange={() => props.onToggle(node.name)}
            onFocus={() => props.onHover(node.name)}
            onBlur={() => props.onHover(null)}
            data-testid={`mesh-${node.name}`}
          />
          <span className={`truncate ${node.isMesh ? "" : "font-medium"}`}>{node.name}</span>
        </label>
        {parts && (
          <span className="shrink-0 truncate rounded bg-surface-muted px-1.5 text-[11px] text-muted" title={parts.join(", ")}>
            {parts.length === 1 ? parts[0] : `${parts.length} parts`}
          </span>
        )}
      </div>
      {open && node.children.length > 0 && (
        <ul role="group">
          {node.children.map((child) => (
            <Row key={child.name} node={child} depth={depth + 1} {...props} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function MeshTree({ tree, ...props }: Props) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => (tree ? filterTree(tree, query.trim().toLowerCase()) : null), [tree, query]);

  return (
    <div className="flex min-h-0 flex-col">
      <div className="border-b border-border p-3">
        <h2 className="mb-2 text-sm font-semibold">Model tree</h2>
        <input className="input" placeholder="Filter meshes…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter meshes" />
        <p className="mt-2 text-xs text-muted">
          {props.checked.size ? `${props.checked.size} selected — use them in the Parts tab.` : "Tick meshes to group them into parts."}
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {!filtered ? (
          <p className="flex items-center gap-2 p-2 text-sm text-muted">
            <span className="spinner size-4" aria-hidden /> Reading model…
          </p>
        ) : filtered.length === 0 ? (
          <p className="p-2 text-sm text-muted">{query ? "No meshes match." : "This model has no named nodes."}</p>
        ) : (
          <ul role="tree" aria-label="Model meshes" aria-multiselectable="true">
            {filtered.map((node) => (
              <Row key={node.name} node={node} depth={0} {...props} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
