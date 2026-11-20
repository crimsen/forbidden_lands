/** Grenze, damit `String.fromCharCode(...)` bei großen Bildern nicht den Stack sprengt. */
const CHUNK_SIZE = 0x8000;

/** Bytes → Base64. */
export const toBase64 = (bytes: Uint8Array): string => {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
    binary += String.fromCharCode(
      ...bytes.subarray(offset, offset + CHUNK_SIZE)
    );
  }
  return btoa(binary);
};

/** Liest eine Bilddatei als Data-URL, damit sie in der Datenbank liegen kann. */
export const readImageAsDataUrl = async (file: File): Promise<string> => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return `data:${file.type};base64,${toBase64(bytes)}`;
};
