"use client";

import { useState } from "react";
import { createProduct } from "@/app/admin/product-actions";
import { UploadIcon } from "@/components/ui/icons";
import { uploadAsset, type StorageDriver } from "@/lib/storage/client-upload";

type Stage = "idle" | "inspecting" | "uploading" | "creating";

const STAGE_LABEL: Record<Stage, string> = {
  idle: "Create product",
  inspecting: "Checking model…",
  uploading: "Uploading…",
  creating: "Creating…",
};

export function NewProductForm({ driver, maxMb }: { driver: StorageDriver; maxMb: number }) {
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (f: File | undefined | null) => {
    setError(null);
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".glb")) return setError("Choose a binary glTF (.glb) file.");
    if (f.size > maxMb * 1024 * 1024) return setError(`The file is larger than ${maxMb} MB.`);
    setFile(f);
    if (!name) setName(f.name.replace(/\.glb$/i, "").replace(/[-_]+/g, " "));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file || !name.trim()) return setError("Add a name and a GLB file.");
    setError(null);
    try {
      setStage("inspecting");
      const { inspectModel } = await import("@/lib/viewer/inspect-model");
      const inspection = await inspectModel(file).catch(() => {
        throw new Error("This file could not be read as a glTF 2.0 model.");
      });
      setStage("uploading");
      const modelUrl = await uploadAsset(file, driver);
      setStage("creating");
      const result = await createProduct({ name: name.trim(), modelUrl, cameraPreset: inspection.cameraPreset });
      // On success the action redirects; a returned value means it failed.
      if (result && !result.ok) throw new Error(result.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStage("idle");
    }
  };

  const busy = stage !== "idle";

  return (
    <form onSubmit={submit} className="card space-y-5 p-6" noValidate>
      <div>
        <label htmlFor="product-name" className="field-label">
          Product name
        </label>
        <input id="product-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
      </div>
      <div>
        <span className="field-label" id="model-label">
          3D model
        </span>
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files[0]);
          }}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-card border-2 border-dashed p-10 text-center text-sm transition ${
            dragging ? "border-accent bg-accent-soft" : "border-border-strong/70 hover:border-accent/50 hover:bg-surface-muted/50"
          }`}
        >
          <span className="mb-1 grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">
            <UploadIcon width={20} height={20} />
          </span>
          <span className="font-medium">{file ? file.name : "Drop a .glb file or click to browse"}</span>
          <span className="text-muted">
            {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : `Up to ${maxMb} MB. Compress first with npm run models:import.`}
          </span>
          <input
            type="file"
            accept=".glb,model/gltf-binary"
            className="sr-only"
            aria-labelledby="model-label"
            onChange={(e) => pick(e.target.files?.[0])}
            data-testid="model-input"
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary w-full" disabled={busy}>
        {busy && <span className="spinner size-4" aria-hidden />} {STAGE_LABEL[stage]}
      </button>
    </form>
  );
}
