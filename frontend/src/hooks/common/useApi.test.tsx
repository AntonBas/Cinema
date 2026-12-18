import { act, renderHook } from "@testing-library/react";
import type { AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useApi } from "./useApi";

const showNotification = vi.fn();

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification }),
}));

const ok = <T,>(data: T) => Promise.resolve({ data } as AxiosResponse<T>);

describe("useApi", () => {
  beforeEach(() => {
    showNotification.mockReset();
  });

  it("stores the response and reports success", async () => {
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useApi<string>());

    await act(() =>
      result.current.execute(() => ok("done"), {
        successMessage: "Saved",
        onSuccess,
      }),
    );

    expect(result.current.data).toBe("done");
    expect(result.current.loading).toBe(false);
    expect(onSuccess).toHaveBeenCalledWith("done");
    expect(showNotification).toHaveBeenCalledWith("Saved", "success");
  });

  it("shows the error, keeps it in state and rethrows", async () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useApi<string>());

    await act(async () => {
      await expect(
        result.current.execute(() => Promise.reject(new Error("boom")), {
          onError,
        }),
      ).rejects.toThrow("boom");
    });

    expect(result.current.error?.message).toBe("boom");
    expect(result.current.getErrorMessage).toBe("boom");
    expect(onError).toHaveBeenCalled();
    expect(showNotification).toHaveBeenCalledWith("boom", "error");
  });

  it("stays quiet when notifications are switched off", async () => {
    const { result } = renderHook(() => useApi<string>());

    await act(async () => {
      await result.current
        .execute(() => Promise.reject(new Error("boom")), {
          showErrorNotification: false,
        })
        .catch(() => undefined);
    });

    expect(showNotification).not.toHaveBeenCalled();
  });

  it("shares one request between calls with the same key", async () => {
    const { result } = renderHook(() => useApi<string>());
    const call = vi.fn(() => ok("shared"));

    await act(async () => {
      await Promise.all([
        result.current.execute(call, { dedupeKey: "k" }),
        result.current.execute(call, { dedupeKey: "k" }),
      ]);
    });

    expect(call).toHaveBeenCalledTimes(1);
  });

  it("clears everything on reset", async () => {
    const { result } = renderHook(() => useApi<string>());
    await act(() => result.current.execute(() => ok("done")));

    act(() => result.current.reset());

    expect(result.current.data).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("updates data in place", async () => {
    const { result } = renderHook(() => useApi<number>());
    await act(() => result.current.execute(() => ok(1)));

    act(() => result.current.updateData((previous) => (previous ?? 0) + 1));

    expect(result.current.data).toBe(2);
  });
});
