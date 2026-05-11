/**
 * Correlation ID utilities for request tracing across services.
 * Correlation IDs propagate through all API calls for end-to-end debugging.
 */

import { NextRequest } from "next/server"
import { LogContext } from "./logger"

export const CORRELATION_ID_HEADER = "x-correlation-id"
export const REQUEST_ID_HEADER = "x-request-id"

/**
 * Generate a new unique correlation ID.
 * Format: timestamp-based with random suffix for uniqueness.
 */
export function generateCorrelationId(): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substring(2, 10)
  return `${timestamp}-${random}`
}

/**
 * Extract correlation ID from request headers.
 * Falls back to generating a new one if not present.
 */
export function getCorrelationId(req: NextRequest): string {
  return (
    req.headers.get(CORRELATION_ID_HEADER) ??
    req.headers.get(REQUEST_ID_HEADER) ??
    generateCorrelationId()
  )
}

/**
 * Get request ID specifically (may differ from correlation ID).
 */
export function getRequestId(req: NextRequest): string {
  return (
    req.headers.get(REQUEST_ID_HEADER) ??
    generateCorrelationId()
  )
}

/**
 * Build log context from a request with correlation data.
 */
export function buildLogContext(req: NextRequest, extra?: Partial<LogContext>): LogContext {
  return {
    correlationId: getCorrelationId(req),
    requestId: getRequestId(req),
    ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "unknown",
    userAgent: req.headers.get("user-agent") ?? "unknown",
    ...extra,
  }
}