const RESPONSE_FIELDS = ['answer', 'response', 'text'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export function getAIResponseText(response: unknown): string | null {
  if (!isRecord(response)) return null;

  const candidates: unknown[] = [response];
  if (isRecord(response.data)) candidates.push(response.data);

  for (const candidate of candidates) {
    if (!isRecord(candidate)) continue;

    for (const field of RESPONSE_FIELDS) {
      const value = candidate[field];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }

  return null;
}
