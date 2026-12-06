import type { AppState } from '../types';
import { COPY } from '../copy';
import { parseImport, MAX_IMPORT_BYTES } from './importExport';

// Reads a JSON file the user picked and checks it. Returns the answers it
// holds, or the message to show if the file is too big, not JSON, or not in
// this app's format.

export type ImportResult = { ok: true; state: AppState } | { ok: false; message: string };

export async function readImportFile(file: File): Promise<ImportResult> {
  if (file.size > MAX_IMPORT_BYTES) return { ok: false, message: COPY.tooBig };
  let text: string;
  try {
    text = await file.text();
  } catch {
    return { ok: false, message: COPY.badJson };
  }
  const result = parseImport(text);
  if (result.ok) return { ok: true, state: result.state };
  const message = result.error === 'too-big' ? COPY.tooBig : result.error === 'not-json' ? COPY.badJson : COPY.badSchema;
  return { ok: false, message };
}
