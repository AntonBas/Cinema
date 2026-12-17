import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminRoute } from "./AdminRoute";
import { ProtectedRoute } from "./ProtectedRoute";

const auth = vi.hoisted(() => ({
  state: {
    user: null as { userRole: string } | null,
    isAuthenticated: false,
    loading: false,
  },
}));

vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth.state }));

function Where() {
  const location = useLocation();
  return <p>{`at ${location.pathname}${location.search}`}</p>;
}

function renderAt(element: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={["/secret"]}>
      <Routes>
        <Route path="/secret" element={element} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}

const signedIn = (userRole: string) => ({
  user: { userRole },
  isAuthenticated: true,
  loading: false,
});

describe("route guards", () => {
  beforeEach(() => {
    auth.state = { user: null, isAuthenticated: false, loading: false };
  });

  it("sends a guest to sign in and remembers the page", () => {
    renderAt(<ProtectedRoute>secret</ProtectedRoute>);

    expect(screen.getByText("at /login?redirect=%2Fsecret")).toBeDefined();
  });

  it("shows a protected page to a signed-in visitor", () => {
    auth.state = signedIn("ROLE_USER");

    renderAt(<ProtectedRoute>secret</ProtectedRoute>);

    expect(screen.getByText("secret")).toBeDefined();
  });

  it("keeps an ordinary user out of the admin area", () => {
    auth.state = signedIn("ROLE_USER");

    renderAt(<AdminRoute>secret</AdminRoute>);

    expect(screen.getByText("at /")).toBeDefined();
    expect(screen.queryByText("secret")).toBeNull();
  });

  it("lets staff into the admin area", () => {
    auth.state = signedIn("ROLE_CASHIER");

    renderAt(<AdminRoute>secret</AdminRoute>);

    expect(screen.getByText("secret")).toBeDefined();
  });
});
