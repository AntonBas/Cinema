import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookingSidebar } from "./BookingSidebar";

const bonus = vi.hoisted(() => ({
  balance: null as unknown,
}));

vi.mock("@/features/bonus/hooks/useBonus", () => ({
  useBonus: () => ({
    balance: bonus.balance,
    getBalance: vi.fn().mockResolvedValue(undefined),
    loading: false,
  }),
}));
vi.mock(
  "@/features/booking/components/TicketTypeSelect/TicketTypeSelect",
  () => ({
    TicketTypeSelect: () => null,
  }),
);

const seat = {
  seat: { id: 1, row: 2, seatNumber: 5 },
  ticketTypeId: 1,
  price: 200,
};

const renderSidebar = (overrides = {}) => {
  const props = {
    selectedSeats: [seat],
    totalPrice: 200,
    onTicketTypeChange: vi.fn(),
    onBooking: vi.fn().mockResolvedValue(undefined),
    isBooking: false,
    ...overrides,
  };
  render(<BookingSidebar {...props} />);
  return props;
};

describe("BookingSidebar", () => {
  beforeEach(() => {
    bonus.balance = {
      pointsBalance: 100,
      maxUsablePoints: 80,
      minUsablePoints: 10,
      pointValue: "1",
      maxDiscountPercentage: "0.5",
    };
  });

  it("asks to pick seats when none are selected", () => {
    renderSidebar({ selectedSeats: [] });

    expect(screen.getByText("No Seats Selected")).toBeInTheDocument();
  });

  it("lists the selected seats and the price", () => {
    renderSidebar();

    expect(screen.getByText("Row 2, Seat 5")).toBeInTheDocument();
    expect(screen.getByText("1 seat")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Book Now for/ })).toBeEnabled();
  });

  it("books without a discount by default", async () => {
    const { onBooking } = renderSidebar();

    await userEvent.click(screen.getByRole("button", { name: /Book Now for/ }));

    expect(onBooking).toHaveBeenCalledWith(0);
  });

  it("caps bonus points at the usable maximum", async () => {
    renderSidebar();

    await userEvent.click(screen.getByRole("button", { name: "Use Max" }));

    expect(screen.getByLabelText("Bonus points to use")).toHaveValue(80);
    expect(screen.getByText("Max: 80")).toBeInTheDocument();
  });

  it("applies the discount and passes the points on", async () => {
    const { onBooking } = renderSidebar();

    await userEvent.type(screen.getByLabelText("Bonus points to use"), "40");
    expect(screen.getByText("Bonus discount:")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Book Now for/ }));

    expect(onBooking).toHaveBeenCalledWith(40);
  });

  it("blocks booking below the minimum number of points", async () => {
    renderSidebar();

    await userEvent.type(screen.getByLabelText("Bonus points to use"), "5");

    expect(screen.getByRole("alert")).toHaveTextContent("at least 10");
    expect(screen.getByRole("button", { name: /Book Now for/ })).toBeDisabled();
  });

  it("hides the bonus block when no points can be used", () => {
    bonus.balance = {
      pointsBalance: 0,
      maxUsablePoints: 0,
      minUsablePoints: 10,
      pointValue: "1",
      maxDiscountPercentage: "0.5",
    };
    renderSidebar();

    expect(screen.queryByLabelText("Bonus points to use")).toBeNull();
  });
});
