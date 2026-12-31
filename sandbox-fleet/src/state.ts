import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export type SandboxStatus = "running" | "stopped" | "unknown";

export interface SandboxRecord {
  id: string;
  name: string;
  kitRefs: string[];
  status: SandboxStatus;
  tailnetHost?: string;
  createdAt: string;
  updatedAt: string;
}

export type SandboxRecordInput = Omit<SandboxRecord, "createdAt" | "updatedAt"> & {
  createdAt?: string;
};

export class FleetState {
  constructor(private readonly file: string) {}

  async list(): Promise<SandboxRecord[]> {
    try {
      const raw = await readFile(this.file, "utf8");
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        throw new Error(`state file ${this.file} must contain a JSON array`);
      }
      return parsed as SandboxRecord[];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return [];
      }
      throw error;
    }
  }

  async upsert(input: SandboxRecordInput): Promise<SandboxRecord> {
    const records = await this.list();
    const now = new Date().toISOString();
    const index = records.findIndex((existing) => existing.id === input.id);
    const existing = index === -1 ? undefined : records[index];
    const record: SandboxRecord = {
      ...input,
      createdAt: existing?.createdAt ?? input.createdAt ?? now,
      updatedAt: now,
    };
    if (index === -1) {
      records.push(record);
    } else {
      records[index] = record;
    }
    await this.save(records);
    return record;
  }

  async remove(id: string): Promise<void> {
    const records = await this.list();
    await this.save(records.filter((record) => record.id !== id));
  }

  private async save(records: SandboxRecord[]): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await writeFile(tmp, `${JSON.stringify(records, null, 2)}\n`, { mode: 0o600 });
    await rename(tmp, this.file);
  }
}
