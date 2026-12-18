import { vi } from "vitest";

export const apiCalls = vi.fn((name: string, ...args: unknown[]) => {
  void args;
  return Promise.resolve({ data: `result:${name}` });
});

export const apiProxy = (prefix: string): unknown => {
  const build = (path: string[]): unknown =>
    new Proxy(() => undefined, {
      get: (_, key) => build([...path, String(key)]),
      apply: (_, __, args: unknown[]) => apiCalls(path.join("."), ...args),
    });
  return build([prefix]);
};
