import type {
  AxiosAdapter,
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiErrorException } from "@/utils/apiErrorHandler";
import { api, setUnauthorizedHandler } from "./api";

type Reply = { status: number; data?: unknown } | { code: string };

const respond =
  (replies: Record<string, Reply[]>): AxiosAdapter =>
  (config: InternalAxiosRequestConfig) => {
    const reply = replies[config.url ?? ""]?.shift() ?? { status: 200 };
    if ("code" in reply) {
      return Promise.reject({ code: reply.code, config, message: reply.code });
    }
    const response = {
      status: reply.status,
      data: reply.data ?? {},
      statusText: "",
      headers: {},
      config,
    };
    return reply.status < 400
      ? Promise.resolve(response)
      : Promise.reject({ response, config, isAxiosError: true });
  };

const failWith = async (url: string, replies: Record<string, Reply[]>) => {
  api.defaults.adapter = respond(replies);
  return api.get(url).then(
    () => null,
    (error: unknown) => error as AxiosError | ApiErrorException,
  );
};

describe("api client errors", () => {
  beforeEach(() => {
    setUnauthorizedHandler(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("turns the server error body into an ApiErrorException", async () => {
    const body = {
      status: "BAD_REQUEST",
      statusCode: 400,
      message: "Invalid",
      timestamp: "now",
    };
    const error = await failWith("/api/x", {
      "/api/x": [{ status: 400, data: body }],
    });

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).message).toBe("Invalid");
  });

  it("explains rate limiting", async () => {
    const error = await failWith("/api/x", { "/api/x": [{ status: 429 }] });

    expect((error as ApiErrorException).message).toMatch(/Too many requests/);
  });

  it("explains network failures and timeouts", async () => {
    const network = await failWith("/api/x", {
      "/api/x": [{ code: "ERR_NETWORK" }],
    });
    const timeout = await failWith("/api/x", {
      "/api/x": [{ code: "ECONNABORTED" }],
    });

    expect((network as ApiErrorException).message).toMatch(/Network error/);
    expect((timeout as ApiErrorException).message).toMatch(/timed out/);
  });

  it("retries the request when the session is still valid", async () => {
    const result = await (async () => {
      api.defaults.adapter = respond({
        "/api/secret": [{ status: 401 }, { status: 200, data: "ok" }],
        "/api/auth/me": [{ status: 200 }],
      });
      return api.get("/api/secret");
    })();

    expect(result.data).toBe("ok");
  });

  it("signs the user out when the session is gone", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    vi.spyOn(window, "location", "get").mockReturnValue({
      pathname: "/login",
      search: "",
    } as Location);

    await failWith("/api/secret", {
      "/api/secret": [{ status: 401 }],
      "/api/auth/me": [{ status: 401 }],
    });

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
