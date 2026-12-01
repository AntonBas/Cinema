import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BookingResponse } from "@/features/booking/types/booking";
import type {
  PaymentResponse,
  PaymentStatus,
} from "@/features/payment/types/payment";
import { PaymentPage } from "./PaymentPage";

const paymentMocks = vi.hoisted(() => ({
  create: vi.fn(),
  getById: vi.fn(),
  getLiqPayData: vi.fn(),
  retry: vi.fn(),
}));

const bookingMocks = vi.hoisted(() => ({
  booking: null,
  getById: vi.fn(),
}));

vi.mock("@/components/layout/Layout/Layout", () => ({
  Layout: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/features/payment/hooks/usePayment", () => ({
  usePayment: () => paymentMocks,
}));

vi.mock("@/features/booking/hooks/useBooking", () => ({
  useBooking: () => bookingMocks,
}));

const booking: BookingResponse = {
  id: 1,
  publicId: "booking-public-id",
  bookingNumber: "BK-2026-00001",
  status: "PENDING",
  sessionId: 5,
  sessionPublicId: "session-public-id",
  sessionTime: "2026-10-20T15:30:00Z",
  movieTitle: "Inception",
  hallName: "Hall A",
  totalPrice: "300.00",
  bonusPointsUsed: 50,
  bonusDiscountAmount: "50.00",
  finalPrice: "250.00",
  expiresAt: "2026-10-15T12:20:00Z",
  seatReservations: [
    {
      id: 1,
      seatId: 11,
      row: 3,
      seatNumber: 7,
      ticketTypeName: "Adult",
      seatPrice: "180.00",
    },
  ],
};

const payment = (
  status: PaymentStatus,
  overrides: Partial<PaymentResponse> = {},
): PaymentResponse => ({
  id: 9,
  bookingNumber: "BK-2026-00001",
  movieTitle: "Inception",
  sessionTime: "2026-10-20T15:30:00Z",
  hallName: "Hall A",
  finalAmount: "250.00",
  status,
  paymentTime: null,
  expiresAt: null,
  senderCardMask: "",
  ...overrides,
});

const renderPage = async () => {
  render(
    <MemoryRouter
      initialEntries={[
        { pathname: "/booking/payment/booking-public-id", state: { booking } },
      ]}
    >
      <Routes>
        <Route path="/booking/payment/:bookingId" element={<PaymentPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await act(async () => {});
};

const pollOnce = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(3000);
  });

describe("PaymentPage", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetAllMocks();
    paymentMocks.create.mockResolvedValue(payment("PENDING"));
    paymentMocks.getById.mockResolvedValue(payment("PENDING"));
    paymentMocks.getLiqPayData.mockResolvedValue({
      paymentUrl: "https://pay.example.com",
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the booking summary and offers to pay once the payment is ready", async () => {
    await renderPage();

    expect(paymentMocks.create).toHaveBeenCalledWith({
      bookingId: "booking-public-id",
    });
    expect(screen.getByText("Ready to Pay")).toBeInTheDocument();
    expect(screen.getByText("Row 3, Seat 7")).toBeInTheDocument();
    expect(screen.getByText("50 points")).toBeInTheDocument();
    expect(screen.getByText("Final amount:").parentElement).toHaveTextContent(
      "250.00 ₴",
    );
  });

  it("shows success after polling reports a paid payment", async () => {
    await renderPage();
    paymentMocks.getById.mockResolvedValue(
      payment("SUCCESS", { senderCardMask: "4242****4242" }),
    );

    await pollOnce();

    expect(screen.getByText("Payment Successful!")).toBeInTheDocument();
    expect(screen.getByText("Card: 4242****4242")).toBeInTheDocument();
  });

  it("asks the user to wait while the bank is confirming", async () => {
    paymentMocks.create.mockResolvedValue(payment("PROCESSING"));
    paymentMocks.getById.mockResolvedValue(payment("PROCESSING"));

    await renderPage();

    expect(screen.getByText("Payment Processing")).toBeInTheDocument();
    expect(paymentMocks.getLiqPayData).not.toHaveBeenCalled();
  });

  it("explains the automatic refund of a late payment without a retry", async () => {
    await renderPage();
    paymentMocks.getById.mockResolvedValue(payment("REFUND_REQUIRED"));

    await pollOnce();

    expect(screen.getByText("Payment Refunded")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Try Again/ }),
    ).not.toBeInTheDocument();
  });

  it("retries a failed payment", async () => {
    await renderPage();
    paymentMocks.getById.mockResolvedValue(
      payment("FAILED", { errorDescription: "Card declined" }),
    );
    await pollOnce();
    expect(screen.getByText("Card declined")).toBeInTheDocument();
    paymentMocks.retry.mockResolvedValue(payment("PENDING"));
    paymentMocks.getById.mockResolvedValue(payment("PENDING"));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Try Again/ }));
    });

    expect(paymentMocks.retry).toHaveBeenCalledWith(9);
    expect(screen.getByText("Ready to Pay")).toBeInTheDocument();
  });

  it("fails when the gateway returns no payment link", async () => {
    paymentMocks.getLiqPayData.mockResolvedValue(null);

    await renderPage();

    expect(
      screen.getByText("Failed to initialize payment gateway"),
    ).toBeInTheDocument();
  });
});
