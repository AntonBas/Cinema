import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserProfileResponse } from "@/features/user/types/user";
import { ProfileEditForm } from "./ProfileEditForm";

const user = {
  firstName: "Anna",
  lastName: "Koval",
  dateOfBirth: "1990-05-20",
  city: "Lviv",
  phoneNumber: "+380991234567",
  verificationStatus: "VERIFIED",
} as UserProfileResponse;

const renderForm = (profile = user) => {
  const props = {
    onCancel: vi.fn(),
    onSuccess: vi.fn().mockResolvedValue(undefined),
  };
  render(<ProfileEditForm user={profile} {...props} />);
  return props;
};

describe("ProfileEditForm", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("starts with the current profile", () => {
    renderForm();

    expect(screen.getByLabelText("First Name")).toHaveValue("Anna");
    expect(screen.getByLabelText("City")).toHaveValue("Lviv");
    expect(screen.getByText(/Date of Birth: Verified/)).toBeInTheDocument();
  });

  it("saves the edited values", async () => {
    const { onSuccess } = renderForm();
    const city = screen.getByLabelText("City");

    await userEvent.clear(city);
    await userEvent.type(city, "Kyiv");
    await userEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(onSuccess).toHaveBeenCalledWith(
      expect.objectContaining({ city: "Kyiv", firstName: "Anna" }),
    );
  });

  it("does not save invalid values", async () => {
    const { onSuccess } = renderForm();

    await userEvent.clear(screen.getByLabelText("First Name"));
    await userEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("warns before changing a verified date of birth and can revert", async () => {
    renderForm();
    const date = screen.getByLabelText("Date of Birth");

    await userEvent.clear(date);
    await userEvent.type(date, "1991-01-01");
    expect(
      await screen.findByText("Date of Birth Change Warning"),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Keep Original Date" }),
    );

    expect(screen.getByLabelText("Date of Birth")).toHaveValue("1990-05-20");
  });

  it("explains how to verify an unverified date", () => {
    renderForm({ ...user, verificationStatus: "NOT_VERIFIED" });

    expect(screen.getByText(/visit any cinema cash desk/)).toBeInTheDocument();
  });

  it("cancels", async () => {
    const { onCancel } = renderForm();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalled();
  });
});
