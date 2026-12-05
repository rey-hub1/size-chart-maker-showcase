/** Ubah teks bebas jadi nama file yang aman. */
export function slugify(s: string) {
  const cleaned = s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "chart";
}
