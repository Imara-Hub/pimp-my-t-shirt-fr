import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';
import { describe, expect, it } from 'vitest';
import { ApiError, NetworkError, toApiError } from './errors';

describe('toApiError', () => {
  it('keeps the code and the refused fields of a GraphQL error', () => {
    const error = new CombinedGraphQLErrors({
      errors: [
        {
          message: 'Invalid input',
          extensions: { code: 'BAD_USER_INPUT', details: { fields: { price: 'x' } } },
        },
      ],
    });
    const api = toApiError(error);
    expect(api).toBeInstanceOf(ApiError);
    expect(api).toMatchObject({ code: 'BAD_USER_INPUT', fields: { price: 'x' } });
  });

  it('an error status with the API JSON body keeps its code; an error page is a network problem', () => {
    const csrf = new ServerError('403', {
      response: new Response('', { status: 403 }),
      bodyText: JSON.stringify({ error: { code: 'CSRF_REJECTED' } }),
    });
    expect(toApiError(csrf).code).toBe('CSRF_REJECTED');
    const page = new ServerError('502', {
      response: new Response('', { status: 502 }),
      bodyText: '<html>',
    });
    expect(toApiError(page)).toBeInstanceOf(NetworkError);
  });

  it('no answer at all is a network problem', () => {
    expect(toApiError(new TypeError('Failed to fetch'))).toBeInstanceOf(NetworkError);
  });
});
