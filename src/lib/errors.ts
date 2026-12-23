import { CombinedGraphQLErrors } from '@apollo/client/errors';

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

/** The error code of anything a request can throw. */
export function errorCodeOf(error: unknown): string {
  if (error instanceof ApiError || error instanceof NetworkError) return error.code;
  if (CombinedGraphQLErrors.is(error)) {
    const code = error.errors[0]?.extensions?.code;
    return typeof code === 'string' ? code : UNKNOWN_ERROR;
  }
  return UNKNOWN_ERROR;
}
