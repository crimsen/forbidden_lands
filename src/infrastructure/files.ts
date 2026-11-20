import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";

const JSON_FILTER = [{ name: "JSON", extensions: ["json"] }];

/**
 * Fragt einen Speicherort ab und schreibt den Text dorthin. Liefert den Pfad
 * oder null, wenn der Dialog abgebrochen wurde.
 */
export const saveTextFile = async (
  defaultName: string,
  contents: string
): Promise<string | null> => {
  const path = await save({ defaultPath: defaultName, filters: JSON_FILTER });
  if (path === null) return null;
  await invoke("write_text_file", { path, contents });
  return path;
};

/** Fragt eine Datei ab und liefert ihren Text, oder null bei Abbruch. */
export const openTextFile = async (): Promise<string | null> => {
  const path = await open({
    multiple: false,
    directory: false,
    filters: JSON_FILTER
  });
  if (typeof path !== "string") return null;
  return invoke<string>("read_text_file", { path });
};
