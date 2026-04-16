import 'server-only';

/** Serialize unknown errors for logs and safe JSON responses (no secrets). */
export function serializeErrorForLog(err: unknown): {
  message: string;
  name?: string;
  cause?: string;
  stack?: string;
} {
  if (err instanceof Error) {
    return {
      message: err.message,
      name: err.name,
      cause: err.cause instanceof Error ? err.cause.message : err.cause ? String(err.cause) : undefined,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    };
  }
  return { message: String(err) };
}

export function errorMessageForClient(err: unknown, fallback: string): string {
  const s = serializeErrorForLog(err);
  const base = s.message || fallback;
  if (s.cause) {
    return `${base} (${s.cause})`;
  }
  return base;
}
