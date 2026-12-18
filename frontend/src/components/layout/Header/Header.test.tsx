import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "./Header";

const auth = vi.hoisted(() => ({
  state: {} as Record<string, unknown>,
  logout: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ ...auth.state, logout: auth.logout }),
}));

const signedIn = {
  user: { firstName: "Anna", lastName: "Koval", email: "anna@example.com" },
  isAuthenticated: true,
  isAdmin: false,
  isCashier: false,
  isContentManager: false,
};

const renderHeader = (path = "/") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Header />
    </MemoryRouter>,
  );

describe("Header", () => {
  beforeEach(() => {
    auth.logout.mockReset();
    auth.state = { ...signedIn };
  });

  it("sends a guest to the login page and remembers where they were", () => {
    auth.state = { isAuthenticated: false };
    renderHeader("/schedule?day=1");

    const login = screen.getAllByRole("link", { name: "Login" })[0];

    expect(login.getAttribute("href")).toMatch(/^\/login\?redirect=/);
    expect(screen.queryByText("My Tickets")).toBeNull();
  });

  it("shows the account menu for a signed-in user", async () => {
    renderHeader();

    await userEvent.click(screen.getByRole("button", { name: /Anna/ }));

    expect(screen.getAllByText("anna@example.com").length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: "Profile" }).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: "Admin Panel" })).toBeNull();
  });

  it("links the admin panel by role", async () => {
    auth.state = { ...signedIn, isCashier: true };
    renderHeader();
    await userEvent.click(screen.getByRole("button", { name: /Anna/ }));

    expect(
      screen.getAllByRole("link", { name: "Admin Panel" })[0],
    ).toHaveAttribute("href", "/admin/users");
  });

  it("sends a content manager to the movies admin", async () => {
    auth.state = { ...signedIn, isContentManager: true };
    renderHeader();
    await userEvent.click(screen.getByRole("button", { name: /Anna/ }));

    expect(
      screen.getAllByRole("link", { name: "Admin Panel" })[0],
    ).toHaveAttribute("href", "/admin/movies");
  });

  it("logs out from the menu", async () => {
    renderHeader();
    await userEvent.click(screen.getByRole("button", { name: /Anna/ }));

    await userEvent.click(screen.getAllByRole("button", { name: "Logout" })[0]);

    expect(auth.logout).toHaveBeenCalled();
  });

  it("opens and closes the mobile menu", async () => {
    renderHeader();
    const toggle = screen.getByRole("button", { name: "Open menu" });

    await userEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    await userEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("marks the current section as active", () => {
    renderHeader("/movies/current");

    expect(
      screen.getAllByRole("link", { name: "Movies" })[0].className,
    ).toMatch(/active/);
  });
});
