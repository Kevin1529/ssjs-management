import fs from "fs";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const HEADER_BYTES = 12;

/** Detects the real MIME type from a file's first bytes, or null if unsupported. */
export function detectMimeType(header: Buffer): string | null {
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return "image/jpeg";
  }
  if (header.subarray(0, 8).equals(PNG_SIGNATURE)) return "image/png";
  if (
    header.toString("ascii", 0, 4) === "RIFF" &&
    header.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (header.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";

  return null;
}

export async function readFileHeader(filePath: string): Promise<Buffer> {
  const handle = await fs.promises.open(filePath, "r");
  const header = Buffer.alloc(HEADER_BYTES);

  try {
    await handle.read(header, 0, HEADER_BYTES, 0);
  } finally {
    await handle.close();
  }

  return header;
}

/** Deletes a file, ignoring errors (e.g. it is already gone). */
export async function removeFileQuietly(filePath: string): Promise<void> {
  await fs.promises.unlink(filePath).catch(() => undefined);
}
