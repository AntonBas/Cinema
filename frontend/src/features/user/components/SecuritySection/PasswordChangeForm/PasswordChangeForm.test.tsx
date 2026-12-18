import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PasswordChangeForm } from "./PasswordChangeForm";

const mocks = vi.hoisted(() => ({
  updatePassword: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("@/features/user/hooks/useUser", () => ({
  useUser: () => ({ updatePassword: mocks.updatePassword, loading: false }),
}));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ logout: mocks.logout }),
}));

const type = async (placeholder: string, value: string) =>
  userEvent.type(screen.getByPlaceholderText(placeholder), value);

const submit = () =>
  userEvent.click(screen.getByRole("button", { name: "Update Password" }));

describe("PasswordChangeForm", () => {
  beforeEach(() => {
    mocks.updatePassword.mockReset();
    mocks.logout.mockReset();
  });

  it("requires every field", async () => {
    render(<PasswordChangeForm />);

    await submit();

    expect(
      screen.getByText("Current password is required"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Please confirm your new password"),
    ).toBeInTheDocument();
    expect(mocks.updatePassword).not.toHaveBeenCalled();
  });

  it("rejects a confirmation that does not match", async () => {
    render(<PasswordChangeForm />);
    await type("Enter your current password", "OldPass123!");
    await type("Enter new password (min 8 characters)", "NewPass123!");
    await type("Confirm your new password", "Other123!");

    await submit();

    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(mocks.updatePassword).not.toHaveBeenCalled();
  });

  it("changes the password and signs the user out", async () => {
    mocks.updatePassword.mockResolvedValue(true);
    render(<PasswordChangeForm />);
    await type("Enter your current password", "OldPass123!");
    await type("Enter new password (min 8 characters)", "NewPass123!");
    await type("Confirm your new password", "NewPass123!");

    await submit();

    expect(mocks.updatePassword).toHaveBeenCalledWith({
      currentPassword: "OldPass123!",
      newPassword: "NewPass123!",
      passwordConfirm: "NewPass123!",
    });
    expect(mocks.logout).toHaveBeenCalledWith("/login?reason=password-changed");
  });
});
