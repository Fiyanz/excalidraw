export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

export interface ApiErrorPayload {
  error?: string;
  code?: string;
  details?: Array<{
    path?: Array<string | number>;
    message?: string;
  }>;
}

export function formatApiErrorMessage(
  payload: ApiErrorPayload | null,
  status: number,
): string {
  const baseMessage = payload?.error || `Request failed (${status})`;
  const firstIssue = payload?.details?.[0];
  if (!firstIssue?.message) {
    return baseMessage;
  }

  const issuePath = firstIssue.path?.length
    ? `${firstIssue.path.join(".")}: `
    : "";
  return `${baseMessage} (${issuePath}${firstIssue.message})`;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    let errorPayload: ApiErrorPayload | null = null;
    try {
      errorPayload = (await response.json()) as ApiErrorPayload;
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new ApiClientError(
      formatApiErrorMessage(errorPayload, response.status),
      response.status,
      errorPayload?.code,
    );
  }

  return response.json() as Promise<T>;
}
