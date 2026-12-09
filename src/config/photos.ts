import sources from "./image-sources.json";

/**
 * Photo register. Every image on the site comes from this list, which is also
 * read by scripts/fetch-images.mjs and the /credits page.
 *
 * All current photos are licensed stock images (Pexels and Unsplash licences).
 * Replace them with Goodlicious's own photos when you have them: drop the file
 * in public/images, update the entry and set `stock` to false.
 */
export type PhotoSource = {
  id: string;
  file: string;
  download: string;
  source: string;
  provider: string;
  photographer: string;
  photographerUrl: string;
  license: string;
  licenseUrl: string;
  licenseChecked: string;
  alt: string;
  use: string;
  focus: string;
  stock?: boolean;
};

export const photoList: PhotoSource[] = (sources as PhotoSource[]).map((p) => ({ stock: true, ...p }));

const byId: Record<string, PhotoSource> = Object.fromEntries(photoList.map((p) => [p.id, p]));

export type PhotoId = string;

export function photo(id: PhotoId): PhotoSource {
  const p = byId[id];
  if (!p) throw new Error(`Unknown photo id: ${id}`);
  return p;
}

export function photoSrc(id: PhotoId): string {
  return photo(id).file;
}
