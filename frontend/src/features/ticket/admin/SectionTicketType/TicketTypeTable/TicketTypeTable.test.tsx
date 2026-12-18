import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { TicketTypeResponse } from "@/features/ticket/types/ticketType";
import { TicketTypeTable } from "./TicketTypeTable";

const type = (overrides: Partial<TicketTypeResponse>): TicketTypeResponse => ({
  id: 1,
  displayName: "Student",
  priceMultiplier: "0.8",
  requiresDocument: true,
  documentType: "Student card",
  active: true,
  category: "STUDENT",
  ...overrides,
});

const renderTable = (ticketTypes: TicketTypeResponse[]) => {
  const props = {
    ticketTypes,
    onEdit: vi.fn(),
    onDelete: vi.fn().mockResolvedValue(undefined),
    onToggleActive: vi.fn().mockResolvedValue(undefined),
  };
  render(<TicketTypeTable {...props} />);
  return props;
};

describe("TicketTypeTable", () => {
  it("invites to create the first ticket type", () => {
    renderTable([]);

    expect(screen.getByText("No Ticket Types Found")).toBeInTheDocument();
  });

  it("shows price, category and status", () => {
    renderTable([type({})]);

    expect(screen.getAllByText("Student")).toHaveLength(2);
    expect(screen.getByText("× 0.8")).toBeInTheDocument();
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it.each([
    [{ minAge: 6, maxAge: 12 }, "6-12 years"],
    [{ minAge: 65 }, "≥ 65 years"],
    [{ maxAge: 5 }, "≤ 5 years"],
    [{}, "Any age"],
  ])("formats the age range %o", (ages, text) => {
    renderTable([type(ages)]);

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("toggles and edits a row", async () => {
    const { onToggleActive, onEdit } = renderTable([type({})]);

    await userEvent.click(
      screen.getByRole("button", { name: "Deactivate ticket type" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Edit ticket type" }),
    );

    expect(onToggleActive).toHaveBeenCalledWith(1);
    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });

  it("offers to activate an inactive type", () => {
    renderTable([type({ active: false })]);

    expect(
      screen.getByRole("button", { name: "Activate ticket type" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });

  it("asks before deleting", async () => {
    const { onDelete } = renderTable([type({})]);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete ticket type" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Delete Ticket Type" }),
    );

    expect(onDelete).toHaveBeenCalledWith(1);
  });
});
