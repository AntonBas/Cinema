import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RegisterForm } from "./RegisterForm";

const actions = vi.hoisted(() => ({
  register: vi.fn(),
  loginWithGoogle: vi.fn(),
}));

vi.mock("@/features/auth/hooks/useAuthActions", () => ({
  useAuthActions: () => ({
    loading: false,
    error: null,
    register: actions.register,
    loginWithGoogle: actions.loginWithGoogle,
  }),
}));

const renderForm = () =>
  render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<RegisterForm />} />
        <Route path="/check-email" element={<p>check your email</p>} />
      </Routes>
    </MemoryRouter>,
  );

const fill = async (label: string, value: string) =>
  userEvent.type(screen.getByLabelText(label), value);

describe("RegisterForm", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    actions.register.mockReset();
  });

  it("does not submit an empty form", async () => {
    renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Sign Up" }));

    expect(actions.register).not.toHaveBeenCalled();
  });

  it("rejects mismatching passwords", async () => {
    renderForm();
    await fill("Password", "Secret123!");
    await fill("Confirm password", "Different1!");

    await userEvent.click(screen.getByRole("button", { name: "Sign Up" }));

    expect(actions.register).not.toHaveBeenCalled();
  });

  it("registers and moves on to email confirmation", async () => {
    actions.register.mockResolvedValue(true);
    renderForm();
    await fill("First name", "Anna");
    await fill("Last name", "Koval");
    await userEvent.type(screen.getByLabelText("Date of birth"), "1990-05-20");
    await fill("City", "Lviv");
    await fill("Email", "anna@example.com");
    await fill("Phone number", "+380991234567");
    await fill("Password", "Secret123!");
    await fill("Confirm password", "Secret123!");

    await userEvent.click(screen.getByRole("button", { name: "Sign Up" }));

    expect(actions.register).toHaveBeenCalledWith(
      expect.objectContaining({ email: "anna@example.com", city: "Lviv" }),
    );
    expect(await screen.findByText("check your email")).toBeInTheDocument();
  });
});
