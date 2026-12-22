/**
 * Section 37 Resource Management utilities:
 * - Bounded lazy asset cache with pinned-key protection so active gameplay assets are never evicted.
 * - Grouped disposable tracker for safe scene/modal transitions without leaking GPU/CPU handles.
 * - Generic object pool to reduce GC churn during transitions, particles, and temporary probes.
 */

export interface DisposableHandle {
  dispose(): void;
}

export interface CacheEntryStats {
  size: number;
  pinnedCount: number;
  hits: number;
  misses: number;
  evictions: number;
}

export class PinnedResourceCache<T> {
  private readonly entries = new Map<string, { value: T; lastUsedAt: number; onDispose?: (v: T) => void }>();
  private readonly pinnedKeys = new Set<string>();
  private readonly inFlight = new Map<string, Promise<T>>();
  private readonly maxSize: number;
  private hits = 0;
  private misses = 0;
  private evictions = 0;
  private tick = 0;

  constructor(maxSize = 64) {
    this.maxSize = Math.max(1, maxSize);
  }

  public get(key: string): T | undefined {
    const entry = this.entries.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }
    this.hits++;
    entry.lastUsedAt = ++this.tick;
    return entry.value;
  }

  public set(key: string, value: T, onDispose?: (v: T) => void, pin = false): T {
    const existing = this.entries.get(key);
    if (existing && existing.value !== value) {
      existing.onDispose?.(existing.value);
    }
    this.entries.set(key, { value, lastUsedAt: ++this.tick, onDispose });
    if (pin) this.pinnedKeys.add(key);
    this.evictIfNeeded();
    return value;
  }

  /** Lazy-loads an asset once, coalescing concurrent requests for the same key. */
  public async getOrLoad(
    key: string,
    loader: () => Promise<T>,
    options?: { onDispose?: (v: T) => void; pin?: boolean }
  ): Promise<T> {
    const cached = this.get(key);
    if (cached !== undefined) {
      if (options?.pin) this.pinnedKeys.add(key);
      return cached;
    }
    const existingPromise = this.inFlight.get(key);
    if (existingPromise) return existingPromise;

    const promise = loader()
      .then((value) => {
        this.inFlight.delete(key);
        this.set(key, value, options?.onDispose, Boolean(options?.pin));
        return value;
      })
      .catch((err) => {
        this.inFlight.delete(key);
        throw err;
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  public pin(key: string): void {
    if (this.entries.has(key)) {
      this.pinnedKeys.add(key);
    }
  }

  public unpin(key: string): void {
    this.pinnedKeys.delete(key);
  }

  public isPinned(key: string): boolean {
    return this.pinnedKeys.has(key);
  }

  public has(key: string): boolean {
    return this.entries.has(key);
  }

  /** Releases unpinned entries down to maxSize (oldest-used first). Never unloads pinned gameplay assets. */
  public evictUnused(targetSize: number = this.maxSize): number {
    let removed = 0;
    while (this.entries.size > targetSize) {
      let oldestKey: string | null = null;
      let oldestTick = Infinity;
      for (const [key, entry] of this.entries.entries()) {
        if (this.pinnedKeys.has(key)) continue;
        if (entry.lastUsedAt < oldestTick) {
          oldestTick = entry.lastUsedAt;
          oldestKey = key;
        }
      }
      if (!oldestKey) break; // Only pinned gameplay assets remain
      const entry = this.entries.get(oldestKey);
      this.entries.delete(oldestKey);
      entry?.onDispose?.(entry.value);
      this.evictions++;
      removed++;
    }
    return removed;
  }

  private evictIfNeeded(): void {
    if (this.entries.size > this.maxSize) {
      this.evictUnused(this.maxSize);
    }
  }

  public disposeAll(includePinned = true): number {
    let disposed = 0;
    for (const [key, entry] of Array.from(this.entries.entries())) {
      if (!includePinned && this.pinnedKeys.has(key)) continue;
      this.entries.delete(key);
      this.pinnedKeys.delete(key);
      entry.onDispose?.(entry.value);
      disposed++;
    }
    if (includePinned) {
      this.inFlight.clear();
    }
    return disposed;
  }

  public getStats(): CacheEntryStats {
    return {
      size: this.entries.size,
      pinnedCount: this.pinnedKeys.size,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
    };
  }
}

/** Tracks disposable resources by scene/overlay group so transitions never leak or break active gameplay. */
export class ScopedResourceTracker {
  private readonly groups = new Map<string, Set<DisposableHandle>>();
  private readonly pinnedGroups = new Set<string>();

  public pinGroup(group: string): void {
    this.pinnedGroups.add(group);
  }

  public unpinGroup(group: string): void {
    this.pinnedGroups.delete(group);
  }

  public track<T extends DisposableHandle>(group: string, resource: T): T {
    let bucket = this.groups.get(group);
    if (!bucket) {
      bucket = new Set();
      this.groups.set(group, bucket);
    }
    bucket.add(resource);
    return resource;
  }

  /** Disposes all handles in a non-pinned group safely. Returns count disposed. */
  public releaseGroup(group: string): number {
    if (this.pinnedGroups.has(group)) return 0;
    const bucket = this.groups.get(group);
    if (!bucket) return 0;
    let count = 0;
    for (const handle of bucket) {
      try {
        handle.dispose();
      } catch {
        // Never allow a single dispose failure to break teardown
      }
      count++;
    }
    bucket.clear();
    this.groups.delete(group);
    return count;
  }

  public getGroupCount(group: string): number {
    return this.groups.get(group)?.size ?? 0;
  }

  public disposeAll(includePinned = true): number {
    let total = 0;
    for (const group of Array.from(this.groups.keys())) {
      if (!includePinned && this.pinnedGroups.has(group)) continue;
      if (includePinned) this.pinnedGroups.delete(group);
      total += this.releaseGroup(group);
    }
    return total;
  }
}

/** Reusable object pool avoiding repeated allocations during bursts/scene transitions. */
export class ObjectPool<T> {
  private readonly freeList: T[] = [];
  private readonly factory: () => T;
  private readonly resetFn?: (item: T) => void;
  private readonly maxFree: number;
  private createdCount = 0;
  private reusedCount = 0;

  constructor(options: { factory: () => T; reset?: (item: T) => void; maxFree?: number }) {
    this.factory = options.factory;
    this.resetFn = options.reset;
    this.maxFree = Math.max(0, options.maxFree ?? 128);
  }

  public acquire(): T {
    const pooled = this.freeList.pop();
    if (pooled !== undefined) {
      this.reusedCount++;
      return pooled;
    }
    this.createdCount++;
    return this.factory();
  }

  public release(item: T): void {
    this.resetFn?.(item);
    if (this.freeList.length < this.maxFree) {
      this.freeList.push(item);
    }
  }

  public clear(): void {
    this.freeList.length = 0;
  }

  public getStats(): { available: number; created: number; reused: number } {
    return {
      available: this.freeList.length,
      created: this.createdCount,
      reused: this.reusedCount,
    };
  }
}
