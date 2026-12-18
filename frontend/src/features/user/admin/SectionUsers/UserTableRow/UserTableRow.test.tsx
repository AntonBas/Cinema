import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminUserListResponse } from "@/features/user/types/user";
import { UserTableRow } from "./UserTableRow";

const mocks = vi.hoisted(() => ({
  isAdmin: true,
  updateRole: vi.fn(),
  updateStatus: vi.fn(),
  updateBirthDateVerification: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ isAdmin: mocks.isAdmin }),
}));
vi.mock("@/features/user/hooks/useAdminUsers", () => ({
  useAdminUsers: () => ({
    updateRole: mocks.updateRole,
    updateStatus: mocks.updateStatus,
    updateBirthDateVerification: mocks.updateBirthDateVerification,
    loading: false,
  }),
}));
vi.mock("../UserDetailsModal/UserDetailsModal", () => ({
  UserDetailsModal: () => <p>details modal</p>,
}));

const user: AdminUserListResponse = {
  id: 9,
  email: "anna@example.com",
  firstName: "Anna",
  lastName: "Koval",
  userRole: "ROLE_USER",
  enabled: true,
  verificationStatus: "NOT_VERIFIED",
  verifiedAt: null,
  ticketsCount: 3,
  lastActivity: "2030-01-01T10:00:00",
};

const renderRow = (overrides: Partial<AdminUserListResponse> = {}) => {
  const onUpdate = vi.fn();
  render(
    <table>
      <tbody>
        <UserTableRow user={{ ...user, ...overrides }} onUpdate={onUpdate} />
      </tbody>
    </table>,
  );
  return onUpdate;
};

describe("UserTableRow", () => {
  beforeEach(() => {
    mocks.isAdmin = true;
    mocks.updateRole.mockReset().mockResolvedValue(undefined);
    mocks.updateStatus.mockReset().mockResolvedValue(undefined);
    mocks.updateBirthDateVerification.mockReset().mockResolvedValue(undefined);
  });

  it("shows the user and the number of tickets", () => {
    renderRow();

    expect(screen.getByText("Anna Koval")).toBeInTheDocument();
    expect(screen.getByText("anna@example.com")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("blocks the user after confirmation and refreshes the list", async () => {
    const onUpdate = renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Block user" }));
    await userEvent.click(screen.getByRole("button", { name: "Block" }));

    expect(mocks.updateStatus).toHaveBeenCalledWith(9, false, "Anna Koval");
    expect(onUpdate).toHaveBeenCalled();
  });

  it("activates a blocked user", async () => {
    renderRow({ enabled: false });

    await userEvent.click(
      screen.getByRole("button", { name: "Activate user" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Activate" }));

    expect(mocks.updateStatus).toHaveBeenCalledWith(9, true, "Anna Koval");
  });

  it("verifies the date of birth", async () => {
    const onUpdate = renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Verify user" }));
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));

    expect(mocks.updateBirthDateVerification).toHaveBeenCalledWith(
      9,
      "VERIFIED",
      "Anna Koval",
    );
    expect(onUpdate).toHaveBeenCalled();
  });

  it("revokes an existing verification", async () => {
    renderRow({
      verificationStatus: "VERIFIED",
      verifiedAt: "2030-01-01T10:00:00",
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Revoke verification" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Revoke" }));

    expect(mocks.updateBirthDateVerification).toHaveBeenCalledWith(
      9,
      "NOT_VERIFIED",
      "Anna Koval",
    );
  });

  it("does not refresh the list when the change fails", async () => {
    mocks.updateStatus.mockRejectedValue(new Error("no"));
    const onUpdate = renderRow();

    await userEvent.click(screen.getByRole("button", { name: "Block user" }));
    await userEvent.click(screen.getByRole("button", { name: "Block" }));

    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("hides blocking and role editing from non-admins", () => {
    mocks.isAdmin = false;
    renderRow();

    expect(screen.queryByRole("button", { name: "Block user" })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("opens the activity details", async () => {
    renderRow();

    await userEvent.click(
      screen.getByRole("button", { name: "View activity" }),
    );

    expect(screen.getByText("details modal")).toBeInTheDocument();
  });
});
