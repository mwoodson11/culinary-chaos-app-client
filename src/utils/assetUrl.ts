// Files in public/ are written as "/folder/file.jpg". The hosted site lives under
// a sub-path, which Vite only adds to index.html and imports, not to strings.
export function assetUrl(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\//, "");
}
