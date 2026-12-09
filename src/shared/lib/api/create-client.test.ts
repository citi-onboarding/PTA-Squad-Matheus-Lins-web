import { z } from "zod";
import { describe, expect, it, vi } from "vitest";

import { createApiClient } from "./create-client";
import { ApiContractError, ApiError } from "./errors";

const userSchema = z.object({ id: z.string(), name: z.string() });

describe("createApiClient", () => {
  it("parses successful responses and query parameters", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ id: "1", name: "Ada" }));
    const client = createApiClient({
      baseUrl: "https://api.example.com/v1",
      fetch: fetchMock,
    });

    await expect(
      client.request("/users", {
        schema: userSchema,
        params: { active: true, tag: ["admin", "staff"], empty: null },
      }),
    ).resolves.toEqual({ id: "1", name: "Ada" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      "https://api.example.com/v1/users?active=true&tag=admin&tag=staff",
    );
    expect(init?.credentials).toBe("same-origin");
  });

  it("adds auth headers while allowing request headers to override them", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 204 }));
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      getAuthHeaders: async () => ({ Authorization: "Bearer default" }),
      fetch: fetchMock,
    });

    await client.request("users/1", {
      method: "DELETE",
      schema: z.undefined(),
      headers: { Authorization: "Bearer override" },
    });

    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("Authorization")).toBe("Bearer override");
  });

  it("throws ApiError with the raw response body", async () => {
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json(
            { message: "User not found", code: "USER_NOT_FOUND" },
            { status: 404 },
          ),
        ),
    });

    const promise = client.request("users/404", { schema: userSchema });

    await expect(promise).rejects.toMatchObject({
      name: "ApiError",
      message: "User not found",
      status: 404,
      url: "https://api.example.com/users/404",
      body: { message: "User not found", code: "USER_NOT_FOUND" },
    });
  });

  it("preserves non-JSON bodies and uses a status fallback message", async () => {
    const client = createApiClient({
      baseUrl: "https://api.example.com/",
      credentials: "omit",
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          new Response("Gateway unavailable", { status: 502 }),
        ),
    });

    await expect(
      client.request("status", { schema: z.unknown() }),
    ).rejects.toMatchObject({
      message: "API request failed with status 502.",
      body: "Gateway unavailable",
    });
  });

  it("serializes JSON request bodies", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ id: "1", name: "Ada" }));
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetch: fetchMock,
    });

    await client.request("users", {
      method: "POST",
      body: { name: "Ada" },
      schema: userSchema,
    });

    const init = fetchMock.mock.calls[0][1];
    expect(new Headers(init?.headers).get("Content-Type")).toBe(
      "application/json",
    );
    expect(init?.body).toBe('{"name":"Ada"}');
  });

  it("throws ApiContractError for an invalid success payload", async () => {
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(Response.json({ id: 1, name: "Ada" })),
    });

    const promise = client.request("users/1", { schema: userSchema });

    await expect(promise).rejects.toBeInstanceOf(ApiContractError);
    await expect(promise).rejects.toMatchObject({ status: 200 });
  });

  it("runs the unauthorized hook without hiding the API error", async () => {
    const hookError = new Error("Refresh failed");
    const onUnauthorized = vi.fn().mockRejectedValue(hookError);
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      onUnauthorized,
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json({ message: "Unauthorized" }, { status: 401 }),
        ),
    });

    const promise = client.request("profile", { schema: userSchema });

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({
      status: 401,
      cause: hookError,
    });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("F01 / RN-08 gives the unauthorized hook the headers the request was sent with", async () => {
    const onUnauthorized = vi.fn();
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      getAuthHeaders: () => ({ Authorization: "Bearer sent-token" }),
      onUnauthorized,
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json({ message: "Unauthorized" }, { status: 401 }),
        ),
    });

    await expect(
      client.request("profile", { schema: userSchema }),
    ).rejects.toMatchObject({ status: 401 });

    const [, sent] = onUnauthorized.mock.calls[0] as [
      Response,
      { headers: Headers },
    ];
    expect(sent.headers.get("Authorization")).toBe("Bearer sent-token");
  });

  it("combines caller abort signals with the configured timeout", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          if (init?.signal?.aborted) {
            reject(init.signal.reason);
            return;
          }

          init?.signal?.addEventListener(
            "abort",
            () => reject(init.signal?.reason),
            { once: true },
          );
        }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      timeoutMs: 5,
      fetch: fetchMock,
    });

    await expect(
      client.request("slow", { schema: z.unknown() }),
    ).rejects.toHaveProperty("name", "TimeoutError");

    const controller = new AbortController();
    controller.abort(new DOMException("Cancelled", "AbortError"));
    await expect(
      client.request("cancelled", {
        schema: z.unknown(),
        signal: controller.signal,
      }),
    ).rejects.toHaveProperty("name", "AbortError");
  });

  it("preserves network errors and rejects absolute request URLs", async () => {
    const networkError = new TypeError("Network unavailable");
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetch: vi.fn<typeof fetch>().mockRejectedValue(networkError),
    });

    await expect(client.request("users", { schema: userSchema })).rejects.toBe(
      networkError,
    );
    await expect(
      client.request("https://malicious.example/users", { schema: userSchema }),
    ).rejects.toThrow("relative URLs");
  });
});

// F18 / US-018 design D1: the upload sends a multipart body and the PDF is
// read as binary, through the same guards as every other request.
describe("createApiClient files", () => {
  it("F18 / US-018 sends a FormData body untouched, letting the browser set the multipart type", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ id: 42, status: "RECEIVED" }, { status: 201 }),
      );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      getAuthHeaders: () => ({ Authorization: "Bearer sent-token" }),
      fetch: fetchMock,
    });
    const form = new FormData();
    form.append(
      "file",
      new File(["%PDF-1.7"], "pedido.pdf", { type: "application/pdf" }),
    );

    await expect(
      client.request("documents", {
        method: "POST",
        body: form,
        schema: z.object({ id: z.number(), status: z.string() }),
      }),
    ).resolves.toEqual({ id: 42, status: "RECEIVED" });

    const init = fetchMock.mock.calls[0][1];
    expect(init?.body).toBe(form);
    const headers = new Headers(init?.headers);
    expect(headers.has("Content-Type")).toBe(false);
    expect(headers.get("Authorization")).toBe("Bearer sent-token");
    expect(headers.get("Accept")).toBe("application/json");
  });

  it("F18 / US-018 reads a binary answer as a Blob with the session headers", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      // A string body: a jsdom Blob given to the Node Response is stringified.
      new Response("%PDF-1.7 bytes", {
        headers: { "Content-Type": "application/pdf" },
      }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.com/v1",
      getAuthHeaders: () => ({ Authorization: "Bearer sent-token" }),
      fetch: fetchMock,
    });

    const blob = await client.requestBlob("documents/42/file");

    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    await expect(blob.text()).resolves.toBe("%PDF-1.7 bytes");
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.example.com/v1/documents/42/file");
    expect(init?.credentials).toBe("same-origin");
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer sent-token",
    );
  });

  it("F18 / US-018 throws ApiError with the problem body when a binary request fails", async () => {
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json(
            { status: 404, detail: "Document 77 was not found" },
            { status: 404 },
          ),
        ),
    });

    const promise = client.requestBlob("documents/77/file");

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({
      status: 404,
      url: "https://api.example.com/documents/77/file",
      body: { status: 404, detail: "Document 77 was not found" },
    });
  });

  it("F01 / RN-08 runs the unauthorized hook with the sent headers on a binary 401", async () => {
    const onUnauthorized = vi.fn();
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      getAuthHeaders: () => ({ Authorization: "Bearer sent-token" }),
      onUnauthorized,
      fetch: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          Response.json({ message: "Unauthorized" }, { status: 401 }),
        ),
    });

    await expect(client.requestBlob("documents/42/file")).rejects.toMatchObject(
      { name: "ApiError", status: 401 },
    );

    expect(onUnauthorized).toHaveBeenCalledOnce();
    const [, sent] = onUnauthorized.mock.calls[0] as [
      Response,
      { headers: Headers },
    ];
    expect(sent.headers.get("Authorization")).toBe("Bearer sent-token");
  });

  it("rejects absolute URLs and honours the timeout for binary requests", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener(
            "abort",
            () => reject(init.signal?.reason),
            { once: true },
          );
        }),
    );
    const client = createApiClient({
      baseUrl: "https://api.example.com",
      timeoutMs: 5,
      fetch: fetchMock,
    });

    await expect(
      client.requestBlob("https://malicious.example/documents/42/file"),
    ).rejects.toThrow("relative URLs");
    await expect(
      client.requestBlob("documents/42/file"),
    ).rejects.toHaveProperty("name", "TimeoutError");
  });
});
