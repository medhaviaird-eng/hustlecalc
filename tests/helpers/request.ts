/**
 * Test helpers for API integration tests.
 * Provides a typed fetch wrapper that returns { status, body, headers }.
 */

type Body = Record<string, unknown> | string | null | undefined;

interface FetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: Body;
  headers?: Record<string, string>;
}

/**
 * Makes an HTTP request and returns a structured response.
 * Works with supertest-style conventions for easy assertions.
 */
export async function buildRequest(base: string) {
  return async function request(
    path: string,
    options: FetchOptions = {}
  ) {
    const { method = 'GET', body, headers = {} } = options;
    const url = `${base}${path}`;

    const fetchOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    if (body && method !== 'GET') {
      fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    const res = await fetch(url, fetchOptions);
    const contentType = res.headers.get('content-type') ?? '';
    let bodyData: unknown;

    if (contentType.includes('application/json')) {
      bodyData = await res.json();
    } else {
      bodyData = await res.text();
    }

    return {
      status: res.status,
      body: bodyData as Record<string, unknown>,
      headers: res.headers,
    };
  };
}
