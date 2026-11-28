const MB = 1024 * 1024;

export const UPLOAD_TYPES = ["photo", "document"] as const;
export type UploadType = (typeof UPLOAD_TYPES)[number];

export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const UPLOAD_RULES: Record<
  UploadType,
  {
    mimeTypes: readonly string[];
    maxBytes: number;
    typeError: string;
    sizeError: string;
  }
> = {
  photo: {
    mimeTypes: IMAGE_MIME_TYPES,
    maxBytes: 5 * MB,
    typeError: "Profile photo must be JPG, PNG or WEBP.",
    sizeError: "Profile photo must be 5 MB or smaller",
  },
  document: {
    mimeTypes: [...IMAGE_MIME_TYPES, "application/pdf"],
    maxBytes: 10 * MB,
    typeError: "Documents must be PDF, JPG, PNG or WEBP.",
    sizeError: "Documents must be 10 MB or smaller",
  },
};

export const EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

export function isUploadType(value: unknown): value is UploadType {
  return typeof value === "string" && (UPLOAD_TYPES as readonly string[]).includes(value);
}
