import type { TypedDocumentNode } from '@apollo/client';
import { print } from 'graphql';
import {
  ChangePasswordDocument,
  LoginDocument,
  LogoutDocument,
  OwnerSignUpOpenDocument,
  RefreshSessionDocument,
  SignUpOwnerDocument,
  type ChangePasswordInput,
  type LoginInput,
  type SessionPayloadFragment,
  type SignUpOwnerInput,
} from '@/graphql/generated/graphql';
import { GRAPHQL_URL } from '@/lib/env';
import { ApiError, NetworkError } from '@/lib/errors';

type GraphQLBody<T> = {
  data?: T | null;
  errors?: { message: string; extensions?: { code?: string; details?: Record<string, unknown> } }[];
};

/**
 * One request for the login operations. They go straight to the API (not through Apollo) and send
 * the refresh cookie (`credentials: 'include'`): the API sets, rotates and clears it. Only JSON
 * POSTs, which the API's CSRF guard accepts from this origin.
 */
export async function authRequest<TData, TVariables extends Record<string, unknown>>(
  document: TypedDocumentNode<TData, TVariables>,
  variables: TVariables,
  accessToken?: string | null,
): Promise<TData> {
  let response: Response;
  try {
    response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'content-type': 'application/json',
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ query: print(document), variables }),
    });
  } catch (cause) {
    throw new NetworkError(cause);
  }
  let body: GraphQLBody<TData>;
  try {
    body = (await response.json()) as GraphQLBody<TData>;
  } catch (cause) {
    throw response.ok ? new ApiError('INTERNAL_ERROR') : new NetworkError(cause);
  }
  const first = body.errors?.[0];
  if (first) {
    throw new ApiError(
      first.extensions?.code ?? 'INTERNAL_ERROR',
      first.message,
      first.extensions?.details,
    );
  }
  if (!body.data) throw new ApiError('INTERNAL_ERROR');
  return body.data;
}

export type SessionPayload = SessionPayloadFragment;

export const authApi = {
  ownerSignUpOpen: async () => (await authRequest(OwnerSignUpOpenDocument, {})).ownerSignUpOpen,
  signUpOwner: async (input: SignUpOwnerInput) =>
    (await authRequest(SignUpOwnerDocument, { input })).signUpOwner,
  login: async (input: LoginInput) => (await authRequest(LoginDocument, { input })).login,
  refresh: async () => (await authRequest(RefreshSessionDocument, {})).refreshSession,
  logout: async () => {
    await authRequest(LogoutDocument, {});
  },
  changePassword: async (input: ChangePasswordInput, accessToken: string) =>
    (await authRequest(ChangePasswordDocument, { input }, accessToken)).changePassword,
};
