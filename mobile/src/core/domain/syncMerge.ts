import { compareTradesDesc, Trade } from './trade';

export function mergeCompleted(
  cloud: Record<string, boolean>,
  local: Record<string, boolean>
): { merged: Record<string, boolean>; toUpload: string[] } {
  const toUpload = Object.entries(local)
    .filter(([id, done]) => done && !cloud[id])
    .map(([id]) => id);
  return { merged: { ...cloud, ...local }, toUpload };
}

/**
 * Trade lokal yang belum ada di cloud diunggah. Untuk trade yang ada di keduanya: tanpa `pending`
 * lokal menang (perilaku lama); dengan `pending` (id yang upsert-nya belum sampai ke cloud) versi
 * cloud menang kecuali id tersebut masih tertunda, agar editan dari perangkat lain tidak tertimpa
 * cache lokal yang usang.
 */
export function mergeTrades(
  cloud: Trade[],
  local: Trade[],
  pending?: ReadonlySet<string>,
): { merged: Trade[]; toUpload: Trade[] } {
  const byId = new Map<string, Trade>();
  cloud.forEach((t) => byId.set(t.id, t));
  const toUpload: Trade[] = [];
  local.forEach((t) => {
    const inCloud = byId.has(t.id);
    if (inCloud && pending && !pending.has(t.id)) return;
    if (!inCloud || pending) toUpload.push(t);
    byId.set(t.id, t);
  });
  const merged = Array.from(byId.values()).sort(compareTradesDesc);
  return { merged, toUpload };
}
