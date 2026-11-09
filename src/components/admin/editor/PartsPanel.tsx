"use client";

import { useState } from "react";
import { CloseIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { uniqueId } from "@/lib/config/ids";
import type { ProductConfig } from "@/lib/config/schema";
import { TextField } from "./fields";
import type { EditorContext } from "./types";

function removePartReferences(config: ProductConfig, partId: string) {
  for (const option of config.options) {
    if (option.type === "swap") option.choices.forEach((ch) => (ch.partIds = ch.partIds.filter((id) => id !== partId)));
    else option.partIds = option.partIds.filter((id) => id !== partId);
  }
}

export function PartsPanel({ config, edit, issues, checkedMeshes, setCheckedMeshes }: EditorContext) {
  const [label, setLabel] = useState("");
  const selected = [...checkedMeshes];

  const createPart = () => {
    const name = label.trim() || selected[0] || "Part";
    edit((c) => {
      c.parts.push({ id: uniqueId(name, c.parts.map((p) => p.id)), label: name.slice(0, 60), meshes: selected });
    });
    setLabel("");
    setCheckedMeshes(new Set());
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        A part is a named group of meshes. Options recolour, swap or toggle parts. Tick meshes in the model tree, then create a part.
      </p>
      <div className="card space-y-3 p-4">
        <TextField label="New part name" value={label} onChange={setLabel} maxLength={60} testId="new-part-name" />
        <button type="button" className="btn btn-primary w-full" disabled={selected.length === 0} onClick={createPart} data-testid="create-part">
          <PlusIcon /> Create part from {selected.length} selected mesh{selected.length === 1 ? "" : "es"}
        </button>
      </div>

      {config.parts.length === 0 ? (
        <p className="rounded-ui border border-dashed border-border p-4 text-center text-sm text-muted">No parts yet.</p>
      ) : (
        <ul className="space-y-3">
          {config.parts.map((part, index) => (
            <li key={part.id} className="card space-y-3 p-4" data-testid={`part-${part.id}`}>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <TextField
                    label="Part name"
                    value={part.label}
                    onChange={(v) => edit((c) => void (c.parts[index].label = v))}
                    error={issues.get(`parts.${index}.label`)}
                    maxLength={60}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-icon"
                  aria-label={`Delete part ${part.label}`}
                  onClick={() =>
                    edit((c) => {
                      c.parts.splice(index, 1);
                      removePartReferences(c, part.id);
                    })
                  }
                >
                  <TrashIcon />
                </button>
              </div>
              <ul className="flex flex-wrap gap-1.5" aria-label={`Meshes in ${part.label}`}>
                {part.meshes.map((mesh) => (
                  <li key={mesh} className="flex items-center gap-1 rounded-full bg-surface-muted py-0.5 pl-2.5 pr-1 text-xs">
                    {mesh}
                    <button
                      type="button"
                      className="grid size-5 place-items-center rounded-full hover:bg-border"
                      aria-label={`Remove ${mesh} from ${part.label}`}
                      onClick={() => edit((c) => void (c.parts[index].meshes = c.parts[index].meshes.filter((m) => m !== mesh)))}
                    >
                      <CloseIcon width={12} height={12} />
                    </button>
                  </li>
                ))}
              </ul>
              {issues.get(`parts.${index}.meshes`) && <p className="text-xs text-danger">{issues.get(`parts.${index}.meshes`)}</p>}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={selected.length === 0}
                  onClick={() => edit((c) => void (c.parts[index].meshes = [...new Set([...c.parts[index].meshes, ...selected])]))}
                >
                  Add {selected.length} selected
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setCheckedMeshes(new Set(part.meshes))}>
                  Select in tree
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
