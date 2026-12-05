export type NativeFileReference = { path: string; bytes: number; mimeType: string };
export type NativeFileRange = { path: string; offset: number; length: number };

const PIECE = 512 * 1024;

/** Each bridge response holds only one piece of the user's recording or selected file. */
export async function readNativeFile(
  file: NativeFileReference,
  read: (range: NativeFileRange) => Promise<{ data: string }>,
): Promise<Blob> {
  const parts: Uint8Array<ArrayBuffer>[] = [];
  for (let offset = 0; offset < file.bytes; offset += PIECE) {
    const { data } = await read({ path: file.path, offset, length: PIECE });
    const raw = atob(data);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    parts.push(bytes);
  }
  return new Blob(parts, { type: file.mimeType });
}
