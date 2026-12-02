import {
  clearSessionToken,
  getSessionToken,
} from "@/shared/lib/auth/session-token";
import { env } from "@/shared/lib/env/env";

import { createApiClient } from "./create-client";
import type { ApiClientConfig } from "./create-client";

type BrowserApiClientConfig = Omit<ApiClientConfig, "baseUrl"> & {
  baseUrl?: string;
};

/** The Authorization value for a token; sending and comparing must agree. */
const bearer = (token: string) => `Bearer ${token}`;

/** Sends the session token as a Bearer header, when there is one. */
function sessionAuthHeaders(): HeadersInit {
  const token = getSessionToken();
  return token ? { Authorization: bearer(token) } : {};
}

/**
 * A 401 ends the session only when the request carried the current token: a
 * late answer to a request of a previous session, or of a request sent
 * without a token, must not sign out the current user (RN-08).
 */
function endSessionIfCurrent(
  _response: Response,
  request: { headers: Headers },
) {
  const token = getSessionToken();
  if (token && request.headers.get("Authorization") === bearer(token))
    clearSessionToken();
}

export function createBrowserApiClient(config: BrowserApiClientConfig = {}) {
  return createApiClient({
    getAuthHeaders: sessionAuthHeaders,
    // The UI reacts to the cleared token.
    onUnauthorized: endSessionIfCurrent,
    ...config,
    baseUrl: config.baseUrl ?? env.VITE_API_URL,
  });
}
