import { CombinedGraphQLErrors, ServerError, ServerParseError } from '@apollo/client/errors';

/** The app's own code for a request that never got an answer (offline, server down, CORS). */
export const NETWORK_ERROR = 'NETWORK_ERROR';
/** Fallback when there is no code we know. */
export const UNKNOWN_ERROR = 'UNKNOWN';

/** An error answer from the API, with its stable code (`INVALID_CREDENTIALS`, ...). */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message?: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message ?? code);
    this.name = 'ApiError';
  }

  /** Field problems sent with BAD_USER_INPUT (`details.fields`), by field name. */
  get fields(): Record<string, string> {
    const fields = this.details?.fields;
    return fields && typeof fields === 'object' ? (fields as Record<string, string>) : {};
  }
}

export class NetworkError extends Error {
  readonly code = NETWORK_ERROR;
  constructor(cause?: unknown) {
    super('The server could not be reached', { cause });
    this.name = 'NetworkError';
  }
}

interface WireError {
  message?: string;
  extensions?: { code?: unknown; details?: unknown };
}

function fromWire(error: WireError | undefined): ApiError {
  const code = typeof error?.extensions?.code === 'string' ? error.extensions.code : UNKNOWN_ERROR;
  const details = error?.extensions?.details;
  return new ApiError(
    code,
    error?.message,
    details && typeof details === 'object' ? (details as Record<string, unknown>) : undefined,
  );
}

/**
 * Any request failure as an ApiError (with the API's code and field details) or a NetworkError.
 * Apollo's errors (GraphQL errors in a 200, an error status with a JSON body, no answer) and our own
 * fetch errors all end up here, so the screens handle one shape.
 */
export function toApiError(error: unknown): ApiError | NetworkError {
  if (error instanceof ApiError || error instanceof NetworkError) return error;
  if (CombinedGraphQLErrors.is(error)) return fromWire(error.errors[0] as WireError | undefined);
  if (ServerError.is(error)) {
    try {
      const body = JSON.parse(error.bodyText) as {
        errors?: WireError[];
        error?: { code?: string };
      };
      if (body.errors?.length) return fromWire(body.errors[0]);
      if (body.error?.code) return new ApiError(body.error.code);
    } catch {
      // not JSON: a proxy or server error page
    }
    return error.statusCode >= 500 ? new NetworkError(error) : new ApiError(UNKNOWN_ERROR);
  }
  if (ServerParseError.is(error) || error instanceof TypeError) return new NetworkError(error);
  return new ApiError(UNKNOWN_ERROR);
}

/** The error code of anything a request can throw. */
export function errorCodeOf(error: unknown): string {
  return toApiError(error).code;
}
