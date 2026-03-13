import "server-only";

import { promises as fs } from "fs";
import path from "path";

import { redactScanForStorage } from "@/lib/security";
import { ScanRecord } from "@/lib/types";

const HISTORY_PATH = path.join(process.cwd(), "data", "history.json");
const HISTORY_LIMIT = 30;

let writeQueue = Promise.resolve();

async function ensureHistoryFile() {
  await fs.mkdir(path.dirname(HISTORY_PATH), { recursive: true });

  try {
    await fs.access(HISTORY_PATH);
  } catch {
    await fs.writeFile(HISTORY_PATH, "[]", "utf8");
  }
}

export async function getHistory() {
  await ensureHistoryFile();

  try {
    const raw = await fs.readFile(HISTORY_PATH, "utf8");
    const parsed = JSON.parse(raw) as ScanRecord[];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeHistory(records: ScanRecord[]) {
  await ensureHistoryFile();
  await fs.writeFile(HISTORY_PATH, JSON.stringify(records, null, 2), "utf8");
}

export async function saveScan(scan: ScanRecord) {
  let nextHistory: ScanRecord[] = [];
  const redactedScan = redactScanForStorage(scan);

  writeQueue = writeQueue.then(async () => {
    const current = await getHistory();
    nextHistory = [redactedScan, ...current].slice(0, HISTORY_LIMIT);
    await writeHistory(nextHistory);
  });

  await writeQueue;

  return nextHistory;
}
