import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmailChangeForm } from "./EmailChangeForm";

const requestEmailChange = vi.hoisted(() => vi.fn());

vi.mock("@/features/user/hooks/useUser", () => ({
  useUser: () => ({ requestEmailChange, loading: false }),
}));

const email = () => screen.getByPlaceholderText("Enter your new email address");
const password = () =>
  screen.getByPlaceholderText("Enter your current password to confirm");
const submit = () =>
  userEvent.click(screen.getByRole("button", { name: "Change Email Address" }));

describe("EmailChangeForm", () => {
  beforeEach(() => {
    requestEmailChange.mockReset();
  });

  it("requires a valid email and the password", async () => {
    render(<EmailChangeForm />);

    await submit();

    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(requestEmailChange).not.toHaveBeenCalled();
  });

  it("sends the request and clears the form", async () => {
    requestEmailChange.mockResolvedValue(undefined);
    render(<EmailChangeForm />);
    await userEvent.type(email(), "new@example.com");
    await userEvent.type(password(), "Secret123!");

    await submit();

    expect(requestEmailChange).toHaveBeenCalledWith(
      "new@example.com",
      "Secret123!",
    );
    expect(email()).toHaveValue("");
    expect(password()).toHaveValue("");
  });

  it("keeps what was typed when the request fails", async () => {
    requestEmailChange.mockRejectedValue(new Error("wrong password"));
    render(<EmailChangeForm />);
    await userEvent.type(email(), "new@example.com");
    await userEvent.type(password(), "bad");

    await submit();

    expect(email()).toHaveValue("new@example.com");
  });
});
