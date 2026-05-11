/**
 * API validation middleware using Zod schemas
 */

import { NextRequest, NextResponse } from "next/server";
import type { ZodSchema } from "zod";
import { z } from "zod";
import { corsHeaders, securityHeaders } from "./cors";

/**
 * Extracts a typed ZodError for API responses.
 */
export function formatZodErrors(err: z.ZodError): { field: string; message: string }[] {
  return err.issues.map((e: z.ZodIssue) => ({
    field: e.path.join("."),
    message: e.message,
  }));
}

/**
 * Parses query params from a NextRequest URL into a plain object.
 */
function parseQueryParams(url: URL): Record<string, string | null> {
  const params: Record<string, string | null> = {};
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return params;
}

/**
 * Validates request query parameters against a Zod schema.
 * Returns the parsed data on success, or a NextResponse with 400 on failure.
 */
export function validateQuery<T>(
  req: NextRequest,
  schema: ZodSchema<T>
): { data: T } | { error: NextResponse } {
  const url = new URL(req.url);
  const raw = parseQueryParams(url);
  const result = schema.safeParse(raw);

  if (!result.success) {
    const errors = formatZodErrors(result.error);
    return {
      error: NextResponse.json(
        { error: "Invalid query parameters", details: errors },
        { status: 400, headers: { ...corsHeaders(req), ...securityHeaders() } }
      ),
    };
  }

  return { data: result.data };
}

/**
 * Parses and validates request JSON body against a Zod schema.
 * Returns the parsed data on success, or a NextResponse with 400 on failure.
 */
export async function validateBody<T>(
  req: NextRequest,
  schema: ZodSchema<T>
): Promise<{ data: T } | { error: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return {
      error: NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400, headers: { ...corsHeaders(req), ...securityHeaders() } }
      ),
    };
  }

  const result = schema.safeParse(raw);

  if (!result.success) {
    const errors = formatZodErrors(result.error);
    return {
      error: NextResponse.json(
        { error: "Invalid request body", details: errors },
        { status: 400, headers: { ...corsHeaders(req), ...securityHeaders() } }
      ),
    };
  }

  return { data: result.data };
}

/**
 * Helper to extract session ID from request body and validate.
 */
export async function validateSessionId(
  req: NextRequest
): Promise<{ sessionId: string } | { error: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return {
      error: NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400, headers: { ...corsHeaders(req), ...securityHeaders() } }
      ),
    };
  }

  const schema = z.object({ sessionId: z.string().min(1, "Session ID required") });
  const result = schema.safeParse(raw);

  if (!result.success) {
    return {
      error: NextResponse.json(
        { verified: false, error: "Session ID required" },
        { status: 400, headers: { ...corsHeaders(req), ...securityHeaders() } }
      ),
    };
  }

  return { sessionId: result.data.sessionId };
}