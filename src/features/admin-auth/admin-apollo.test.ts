import { ApolloClient, ApolloLink, gql, InMemoryCache } from '@apollo/client';
import { firstValueFrom, Observable } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { makeAdminLink } from './admin-apollo';

const QUERY = gql`
  query Me {
    me {
      id
    }
  }
`;

/** A fake API: answers TOKEN_EXPIRED to `expired` tokens, data to the others. */
function fakeApi(expired: Set<string>) {
  const seen: (string | null)[] = [];
  const link = new ApolloLink((operation) => {
    const auth =
      (operation.getContext().headers as Record<string, string> | undefined)?.authorization ?? null;
    seen.push(auth);
    const token = auth?.replace('Bearer ', '') ?? '';
    return new Observable((observer) => {
      observer.next(
        expired.has(token)
          ? { errors: [{ message: 'Session expired', extensions: { code: 'TOKEN_EXPIRED' } }] }
          : { data: { me: { id: 's1' } } },
      );
      observer.complete();
    });
  });
  return { link, seen };
}

/** Runs one request through `link` the way Apollo Client does. */
const client = new ApolloClient({ cache: new InMemoryCache(), link: ApolloLink.empty() });
const run = (link: ApolloLink) =>
  firstValueFrom(ApolloLink.execute(link, { query: QUERY, variables: {} }, { client }));

describe('makeAdminLink', () => {
  it('sends the access token', async () => {
    const api = fakeApi(new Set());
    const session = { getAccessToken: vi.fn().mockResolvedValue('t1'), refresh: vi.fn() };
    await run(makeAdminLink(session, api.link));
    expect(api.seen).toEqual(['Bearer t1']);
  });

  it('a token that expired on the way: refreshes once and sends the request again', async () => {
    const api = fakeApi(new Set(['old']));
    const session = {
      getAccessToken: vi.fn().mockResolvedValueOnce('old').mockResolvedValue('new'),
      refresh: vi.fn().mockResolvedValue('new'),
    };
    const result = await run(makeAdminLink(session, api.link));
    expect(result).toMatchObject({ data: { me: { id: 's1' } } });
    expect(session.refresh).toHaveBeenCalledTimes(1);
    expect(api.seen).toEqual(['Bearer old', 'Bearer new']);
  });

  it('retries only once: a second TOKEN_EXPIRED is the answer', async () => {
    const api = fakeApi(new Set(['old', 'new']));
    const session = {
      getAccessToken: vi.fn().mockResolvedValueOnce('old').mockResolvedValue('new'),
      refresh: vi.fn().mockResolvedValue('new'),
    };
    const result = await run(makeAdminLink(session, api.link));
    expect(result.errors?.[0]?.extensions?.code).toBe('TOKEN_EXPIRED');
    expect(session.refresh).toHaveBeenCalledTimes(1);
    expect(api.seen).toHaveLength(2);
  });

  it('when the login is over (no new token) the original error is the answer', async () => {
    const api = fakeApi(new Set(['old']));
    const session = {
      getAccessToken: vi.fn().mockResolvedValue('old'),
      refresh: vi.fn().mockResolvedValue(null),
    };
    await expect(run(makeAdminLink(session, api.link))).rejects.toBeDefined();
    expect(api.seen).toHaveLength(1);
  });

  it('no token: the request goes without one (the API answers UNAUTHENTICATED)', async () => {
    const api = fakeApi(new Set());
    const session = { getAccessToken: vi.fn().mockResolvedValue(null), refresh: vi.fn() };
    await run(makeAdminLink(session, api.link));
    expect(api.seen).toEqual([null]);
  });
});
