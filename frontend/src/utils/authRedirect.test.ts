import { afterEach, describe, expect, it } from "vitest";
import {
  buildLoginPath,
  consumeOAuth2Redirect,
  getRedirectFromSearch,
  rememberOAuth2Redirect,
} from "./authRedirect";

const redirectFrom = (target: string) =>
  getRedirectFromSearch(new URLSearchParams({ redirect: target }));

describe("redirect after sign-in", () => {
  afterEach(() => sessionStorage.clear());

  it("returns to the page the visitor came from", () => {
    expect(redirectFrom("/booking/5")).toBe("/booking/5");
    expect(buildLoginPath("/booking/5")).toBe("/login?redirect=%2Fbooking%2F5");
  });

  it.each(["https://evil.test", "//evil.test", "/\\evil.test", ""])(
    "never leads away from the site: %s",
    (target) => {
      expect(redirectFrom(target)).toBe("/");
    },
  );

  it("does not send a signed-in visitor back to a sign-in page", () => {
    expect(redirectFrom("/login?redirect=/")).toBe("/");
    expect(buildLoginPath("/register")).toBe("/login");
  });

  it("keeps the target across Google sign-in once", () => {
    rememberOAuth2Redirect("/account/tickets");

    expect(consumeOAuth2Redirect()).toBe("/account/tickets");
    expect(consumeOAuth2Redirect()).toBe("/");
  });
});
