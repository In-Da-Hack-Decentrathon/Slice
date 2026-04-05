/**
 * Structured logger — replaces console.log in production code.
 * JSON output for machine parsing, human-readable in dev.
 */

const IS_DEV = process.env.NODE_ENV !== "production";

type LogLevel = "debug" | "info" | "warn" | "error";

function formatMessage(level: LogLevel, msg: string, meta?: Record<string, unknown>): string {
  if (IS_DEV) {
    const prefix = { debug: "🔍", info: "ℹ️ ", warn: "⚠️ ", error: "❌" }[level];
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : "";
    return `${prefix} ${msg}${metaStr}`;
  }
  return JSON.stringify({ level, msg, ts: new Date().toISOString(), ...meta });
}

export const log = {
  debug(msg: string, meta?: Record<string, unknown>) {
    if (IS_DEV) console.debug(formatMessage("debug", msg, meta));
  },
  info(msg: string, meta?: Record<string, unknown>) {
    console.log(formatMessage("info", msg, meta));
  },
  warn(msg: string, meta?: Record<string, unknown>) {
    console.warn(formatMessage("warn", msg, meta));
  },
  error(msg: string, meta?: Record<string, unknown>) {
    console.error(formatMessage("error", msg, meta));
  },
};
