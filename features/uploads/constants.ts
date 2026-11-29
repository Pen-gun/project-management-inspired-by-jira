/**
 * Raster formats only. SVG is excluded on purpose: it can carry script and would be served
 * from our bucket. The stored file extension comes from this map, never from the filename.
 *
 * Dependency-free so both the server (lib/s3.ts) and client components can import it.
 */
export const ALLOWED_IMAGE_TYPES = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
} as const;

export type AllowedImageType = keyof typeof ALLOWED_IMAGE_TYPES;

export const ACCEPTED_IMAGE_TYPES = Object.keys(ALLOWED_IMAGE_TYPES) as AllowedImageType[];

export const isAllowedImageType = (value: string): value is AllowedImageType => value in ALLOWED_IMAGE_TYPES;
