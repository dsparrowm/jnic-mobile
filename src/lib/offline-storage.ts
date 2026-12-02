import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

function safeName(key: string): string {
  return encodeURIComponent(key).replace(/%/g, "_");
}

function storageFile(key: string): File {
  return new File(new Directory(Paths.document, "jnlop"), `${safeName(key)}.json`);
}

function ensureDirectory(): void {
  const directory = new Directory(Paths.document, "jnlop");
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
}

export async function readJsonFile<T>(key: string): Promise<T | null> {
  try {
    if (Platform.OS === "web") {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
      return raw ? (JSON.parse(raw) as T) : null;
    }
    const file = storageFile(key);
    if (!file.exists) return null;
    return JSON.parse(await file.text()) as T;
  } catch {
    return null;
  }
}

export async function writeJsonFile(key: string, value: unknown): Promise<void> {
  try {
    const serialized = JSON.stringify(value);
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, serialized);
      return;
    }
    ensureDirectory();
    const file = storageFile(key);
    if (!file.exists) file.create({ intermediates: true });
    file.write(serialized);
  } catch {
    // Offline persistence must never break the form itself.
  }
}

export async function removeJsonFile(key: string): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") localStorage.removeItem(key);
      return;
    }
    const file = storageFile(key);
    if (file.exists) file.delete();
  } catch {
    // Best-effort cleanup.
  }
}
