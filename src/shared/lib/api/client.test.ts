import { z } from "zod";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearSessionToken,
  getSessionToken,
  setSessionToken,
} from "../auth/session-token";
import { createBrowserApiClient } from "./client";

afterEach(() => {
  clearSessionToken();
  sessionStorage.clear();
});

describe("createBrowserApiClient", () => {
  it("F01 / US-001 sends the session token as a Bearer header", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ ok: true }));
    setSessionToken("token-123");
    const client = createBrowserApiClient({ fetch: fetchMock });

    await client.request("status", { schema: z.object({ ok: z.boolean() }) });

    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("Authorization")).toBe("Bearer token-123");
  });

  it("F01 / US-001 sends no Authorization header without a session", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ ok: true }));
    const client = createBrowserApiClient({ fetch: fetchMock });

    await client.request("status", { schema: z.object({ ok: z.boolean() }) });

    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.has("Authorization")).toBe(false);
  });

  it("F01 / US-001 discards the session on a 401 for the current session", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ status: 401 }, { status: 401 }));
    setSessionToken("expired-token");
    const client = createBrowserApiClient({ fetch: fetchMock });

    await expect(
      client.request("status", { schema: z.object({ ok: z.boolean() }) }),
    ).rejects.toMatchObject({ status: 401 });
    expect(getSessionToken()).toBeNull();
  });

  /** A fetch whose answer is released later, to simulate a slow request. */
  function deferredUnauthorizedFetch() {
    let release = () => {};
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          release = () =>
            resolve(Response.json({ status: 401 }, { status: 401 }));
        }),
    );
    return { fetchMock, release: () => release() };
  }

  it("F01 / RN-08 keeps a newer session when a late 401 answers a request sent with an older token", async () => {
    const { fetchMock, release } = deferredUnauthorizedFetch();
    setSessionToken("token-A");
    const client = createBrowserApiClient({ fetch: fetchMock });

    const late = client.request("status", {
      schema: z.object({ ok: z.boolean() }),
    });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    setSessionToken("token-B");
    release();

    await expect(late).rejects.toMatchObject({ status: 401 });
    expect(getSessionToken()).toBe("token-B");
  });

  it("F01 / RN-08 keeps the session when a request sent without a token answers 401", async () => {
    const { fetchMock, release } = deferredUnauthorizedFetch();
    const client = createBrowserApiClient({ fetch: fetchMock });

    const anonymous = client.request("status", {
      schema: z.object({ ok: z.boolean() }),
    });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    setSessionToken("token-B");
    release();

    await expect(anonymous).rejects.toMatchObject({ status: 401 });
    expect(getSessionToken()).toBe("token-B");
  });

  it("uses the validated public API URL by default", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ ok: true }));
    const client = createBrowserApiClient({ fetch: fetchMock });

    await client.request("status", { schema: z.object({ ok: z.boolean() }) });

    expect(String(fetchMock.mock.calls[0][0])).toBe(
      "http://localhost:3001/status",
    );
  });
});
