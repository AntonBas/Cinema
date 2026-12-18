import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiCalls } from "@/test/apiMock";
import { useEntityAuditHistory } from "./useEntityAuditHistory";

vi.mock("@/features/audit/api/auditApi", async () => {
  const { apiProxy } = await import("@/test/apiMock");
  return { auditApi: apiProxy("auditApi") };
});

vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: vi.fn() }),
}));

type Action = (...args: unknown[]) => Promise<unknown>;

describe("useEntityAuditHistory", () => {
  beforeEach(() => {
    apiCalls.mockClear();
  });

  it.each<[string, unknown[], string]>([
    ["getEntityHistory", ["x", 1], "auditApi.admin.getEntityHistory"],
  ])("%s calls %s", async (action, args, apiName) => {
    const { result } = renderHook(() => useEntityAuditHistory());
    let value: unknown;

    await act(async () => {
      value = await (result.current as unknown as Record<string, Action>)[
        action
      ](...args);
    });

    expect(apiCalls.mock.calls[0][0]).toBe(apiName);
    expect(value).toBe(`result:${apiName}`);
  });
});
