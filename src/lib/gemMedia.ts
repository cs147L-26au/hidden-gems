import { Directory, File, Paths } from "expo-file-system";

const MEDIA_FOLDER = "gem-media";

/**
 * Copies a picked photo or recorded voice memo out of temporary storage, which the OS can clear at
 * any time, so a posted gem keeps it.
 */
export async function saveGemMedia(uri: string, name: string): Promise<string> {
  const folder = new Directory(Paths.document, MEDIA_FOLDER);
  folder.create({ intermediates: true, idempotent: true });
  const extension = /\.[a-z0-9]+$/i.exec(uri)?.[0] ?? "";
  const destination = new File(folder, `${name}${extension}`);
  await new File(uri).copy(destination, { overwrite: true });
  return destination.uri;
}

/** Deletes our saved copy of a photo or memo. Never touches the original or an online photo. */
export function deleteGemMedia(uri: string | undefined): void {
  if (!uri?.includes(`/${MEDIA_FOLDER}/`)) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // A leftover file is harmless; the gem no longer uses it.
  }
}

/** iOS can move the app's folder on update, so re-point saved files at the current one. */
export function currentMediaUri(uri: string | undefined): string | undefined {
  const name = uri?.split(`/${MEDIA_FOLDER}/`)[1];
  return name ? new File(Paths.document, MEDIA_FOLDER, name).uri : uri;
}
