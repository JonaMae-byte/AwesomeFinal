function tryParseJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // ignore
  }
  return null;
}

/** Parses JSON even when Symfony dev mode prepends warnings or appends HTML after the payload. */
export function parseJsonBody(text: string, status: number): Record<string, unknown> {
  const trimmed = text.trim().replace(/^\uFEFF/, '');
  if ('' === trimmed) {
    throw new Error(`Server returned an empty response (${status}).`);
  }

  const direct = tryParseJsonObject(trimmed);
  if (direct) {
    return direct;
  }

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    const extracted = tryParseJsonObject(trimmed.slice(start, end + 1));
    if (extracted) {
      return extracted;
    }
  }

  if (trimmed.startsWith('<') && start < 0) {
    throw new Error(
      'Server returned HTML instead of JSON. Check API_BASE_URL ends with /api and Symfony is running.',
    );
  }

  if (__DEV__) {
    console.warn('[parseJsonBody] could not parse body:', trimmed.slice(0, 400));
  }

  throw new Error(`Server returned an invalid response (${status}).`);
}
