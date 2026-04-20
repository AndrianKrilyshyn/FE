import { Injectable, signal } from '@angular/core';
import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface QueuedChunk {
  id?: number;
  blob: Blob;
  presignedUrl: string;
  attemptId: string;
  createdAt: number;
}

interface RetryQueueDB extends DBSchema {
  chunks: {
    key: number;
    value: QueuedChunk;
    indexes: { 'by-attempt': string };
  };
}

const DB_NAME = 'proctoring-retry-queue';
const DB_VERSION = 1;
const STORE_NAME = 'chunks';

@Injectable({ providedIn: 'root' })
export class RetryQueueService {
  private db: IDBPDatabase<RetryQueueDB> | null = null;

  /** Exposed for UI indicators — number of items currently in the retry queue */
  readonly queueSize = signal(0);

  private async getDb(): Promise<IDBPDatabase<RetryQueueDB>> {
    if (!this.db) {
      this.db = await openDB<RetryQueueDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          const store = db.createObjectStore(STORE_NAME, {
            keyPath: 'id',
            autoIncrement: true,
          });
          store.createIndex('by-attempt', 'attemptId');
        },
      });
    }
    return this.db;
  }

  /** Persist a failed chunk to IndexedDB for later retry */
  async enqueue(blob: Blob, presignedUrl: string, attemptId: string): Promise<void> {
    const db = await this.getDb();
    await db.add(STORE_NAME, {
      blob,
      presignedUrl,
      attemptId,
      createdAt: Date.now(),
    });
    await this.refreshCount();
  }

  /** Retrieve all queued chunks for a specific attempt */
  async dequeueAll(attemptId: string): Promise<QueuedChunk[]> {
    const db = await this.getDb();
    return db.getAllFromIndex(STORE_NAME, 'by-attempt', attemptId);
  }

  /** Retrieve ALL queued chunks regardless of attempt */
  async dequeueAllGlobal(): Promise<QueuedChunk[]> {
    const db = await this.getDb();
    return db.getAll(STORE_NAME);
  }

  /** Remove a successfully uploaded chunk from the queue */
  async remove(id: number): Promise<void> {
    const db = await this.getDb();
    await db.delete(STORE_NAME, id);
    await this.refreshCount();
  }

  /** Check if the queue is empty for a specific attempt */
  async isEmpty(attemptId: string): Promise<boolean> {
    const items = await this.dequeueAll(attemptId);
    return items.length === 0;
  }

  /** Get total count of items in the queue */
  async refreshCount(): Promise<void> {
    const db = await this.getDb();
    const count = await db.count(STORE_NAME);
    this.queueSize.set(count);
  }

  /** Clear all items for a specific attempt (cleanup) */
  async clearForAttempt(attemptId: string): Promise<void> {
    const items = await this.dequeueAll(attemptId);
    const db = await this.getDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    for (const item of items) {
      if (item.id !== undefined) {
        await tx.store.delete(item.id);
      }
    }
    await tx.done;
    await this.refreshCount();
  }
}
