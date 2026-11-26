function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function responseList<T>(value: unknown): T[] | null {
  if (Array.isArray(value)) return value as T[];
  if (!isRecord(value)) return null;

  for (const key of ['data', 'items', 'teams']) {
    const nested = value[key];
    if (Array.isArray(nested)) return nested as T[];
    if (isRecord(nested)) {
      const list = responseList<T>(nested);
      if (list !== null) return list;
    }
  }
  return null;
}
