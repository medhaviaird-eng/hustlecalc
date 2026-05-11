/**
 * Structured logging with correlation ID support.
 * All logs include searchable fields for debugging and observability.
 */

export enum LogLevel {
  DEBUG = "debug",
  INFO = "info",
  WARN = "warn",
  ERROR = "error",
}

export interface LogContext {
  correlationId?: string
  requestId?: string
  userId?: string
  sessionId?: string
  method?: string
  path?: string
  statusCode?: number
  duration?: number
  service?: string
  [key: string]: string | number | boolean | null | undefined
}

const LOG_LEVEL = (process.env.LOG_LEVEL ?? LogLevel.INFO) as LogLevel
const LOG_LEVELS: Record<LogLevel, number> = {
  [LogLevel.DEBUG]: 0,
  [LogLevel.INFO]: 1,
  [LogLevel.WARN]: 2,
  [LogLevel.ERROR]: 3,
}

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[LOG_LEVEL]
}

function formatTimestamp(): string {
  return new Date().toISOString()
}

function serialize(value: unknown): string {
  if (value === null || value === undefined) return ""
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value)
  }
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

function formatMessage(level: LogLevel, message: string, context?: LogContext): string {
  const timestamp = formatTimestamp()
  const base = {
    timestamp,
    level,
    message,
    ...context,
  }
  return JSON.stringify(base)
}

export function log(message: string, context?: LogContext): void {
  if (shouldLog(LogLevel.INFO)) {
    console.log(formatMessage(LogLevel.INFO, message, context))
  }
}

export function logDebug(message: string, context?: LogContext): void {
  if (shouldLog(LogLevel.DEBUG)) {
    console.log(formatMessage(LogLevel.DEBUG, message, context))
  }
}

export function logInfo(message: string, context?: LogContext): void {
  if (shouldLog(LogLevel.INFO)) {
    console.log(formatMessage(LogLevel.INFO, message, context))
  }
}

export function logWarn(message: string, context?: LogContext): void {
  if (shouldLog(LogLevel.WARN)) {
    console.warn(formatMessage(LogLevel.WARN, message, context))
  }
}

export function logError(message: string, context?: LogContext): void {
  if (shouldLog(LogLevel.ERROR)) {
    console.error(formatMessage(LogLevel.ERROR, message, context))
  }
}

export function logRequest(
  method: string,
  path: string,
  statusCode: number,
  duration: number,
  context?: Partial<LogContext>
): void {
  const level = statusCode >= 500 ? LogLevel.ERROR : statusCode >= 400 ? LogLevel.WARN : LogLevel.INFO
  log(
    `${method} ${path} ${statusCode} ${duration}ms`,
    {
      ...context,
      method,
      path,
      statusCode,
      duration,
    }
  )
}