export interface ZipFileEntry {
  name: string;
  blob: Blob;
}

/** Lazy-loads JSZip only when the user actually exports multiple files as a ZIP */
export async function bundleFilesAsZip(entries: ZipFileEntry[]): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const entry of entries) {
    let finalName = entry.name;
    const count = usedNames.get(finalName) ?? 0;
    if (count > 0) {
      const dot = finalName.lastIndexOf(".");
      if (dot > 0) {
        finalName = `${finalName.slice(0, dot)}-${count + 1}${finalName.slice(dot)}`;
      } else {
        finalName = `${finalName}-${count + 1}`;
      }
    }
    usedNames.set(entry.name, count + 1);
    zip.file(finalName, entry.blob);
  }

  return zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}
