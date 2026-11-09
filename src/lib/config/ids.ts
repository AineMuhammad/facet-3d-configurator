/** Turns a human label into a config id, unique among `taken`: "Oak legs" → "oak-legs", "oak-legs-2"… */
export function uniqueId(label: string, taken: Iterable<string>) {
  const used = new Set(taken);
  const base =
    label
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/, "") || "item";
  if (!used.has(base)) return base;
  for (let i = 2; ; i++) {
    const candidate = `${base}-${i}`;
    if (!used.has(candidate)) return candidate;
  }
}
