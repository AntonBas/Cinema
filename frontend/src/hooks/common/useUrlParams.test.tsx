import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import {
  parseBooleanParam,
  parseEnumParam,
  parseNumberParam,
  parseOptionalEnumParam,
  toUrlEnumValue,
  useUrlParams,
} from "./useUrlParams";

const setup = (url: string) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  );
  return renderHook(
    () => ({ params: useUrlParams(), location: useLocation() }),
    { wrapper },
  );
};

describe("url parameter parsers", () => {
  it("matches enums case-insensitively", () => {
    expect(parseOptionalEnumParam("vip", ["VIP", "STANDARD"])).toBe("VIP");
    expect(parseOptionalEnumParam("other", ["VIP"])).toBeUndefined();
    expect(parseEnumParam("other", ["VIP", "STANDARD"], "STANDARD")).toBe(
      "STANDARD",
    );
  });

  it("parses numbers and booleans strictly", () => {
    expect(parseNumberParam("12")).toBe(12);
    expect(parseNumberParam("1.5")).toBeUndefined();
    expect(parseNumberParam(undefined)).toBeUndefined();
    expect(parseBooleanParam("true")).toBe(true);
    expect(parseBooleanParam("false")).toBe(false);
    expect(parseBooleanParam("yes")).toBeUndefined();
  });

  it("omits default enum values from the url", () => {
    expect(toUrlEnumValue("ACTIVE", "ACTIVE")).toBeUndefined();
    expect(toUrlEnumValue("BLOCKED", "ACTIVE")).toBe("blocked");
    expect(toUrlEnumValue(undefined)).toBeUndefined();
  });
});

describe("useUrlParams", () => {
  it("reads page, query and sort from the url", () => {
    const { result } = setup("/?page=3&q=dune&sort=title");

    expect(result.current.params.page).toBe(2);
    expect(result.current.params.query).toBe("dune");
    expect(result.current.params.sort).toBe("title");
  });

  it("falls back to the first page for invalid values", () => {
    expect(setup("/?page=abc").result.current.params.page).toBe(0);
    expect(setup("/?page=0").result.current.params.page).toBe(0);
  });

  it("resets the page when a filter changes", () => {
    const { result } = setup("/?page=4&status=a");

    act(() => result.current.params.setFilters({ status: "b" }));

    expect(result.current.location.search).toBe("?status=b");
  });

  it("writes a one-based page and drops the first page", () => {
    const { result } = setup("/");

    act(() => result.current.params.setPage(2));
    expect(result.current.location.search).toBe("?page=3");

    act(() => result.current.params.setPage(0));
    expect(result.current.location.search).toBe("");
  });

  it("trims the search text and clears all parameters", () => {
    const { result } = setup("/?x=1");

    act(() => result.current.params.setSearch("  dune "));
    expect(result.current.location.search).toBe("?x=1&q=dune");

    act(() => result.current.params.clearParams());
    expect(result.current.location.search).toBe("");
  });
});
