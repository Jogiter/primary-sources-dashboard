const SOURCE_PRIORITY: Record<string, number> = {
  reuters: 100,
  ap: 90,
  bbc: 85,
  ft: 80,
  cnbc: 70,
  xinhua: 65,
};

export function normalizeTitleForDedup(title: string): string {
  return title
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/\s-\s(?:ap news|reuters|financial times|bbc news|cgtn|associated press)$/i, '')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

export function sourceDedupPriority(sourceId: string): number {
  return SOURCE_PRIORITY[sourceId] ?? 50;
}

export function shouldSkipAsDuplicate(
  title: string,
  sourceId: string,
  existing: ReadonlyMap<string, string>
): boolean {
  const key = normalizeTitleForDedup(title);
  if (!key || key.length < 6) return false;
  const holder = existing.get(key);
  if (!holder) return false;
  return sourceDedupPriority(sourceId) <= sourceDedupPriority(holder);
}

export function rememberTitle(
  title: string,
  sourceId: string,
  map: Map<string, string>
): void {
  const key = normalizeTitleForDedup(title);
  if (!key || key.length < 6) return;
  const current = map.get(key);
  if (!current || sourceDedupPriority(sourceId) > sourceDedupPriority(current)) {
    map.set(key, sourceId);
  }
}