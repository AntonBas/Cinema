import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { TicketResponse } from "@/features/ticket/types/ticket";
import { TicketRefundModal } from "./TicketRefundModal";

const refundMocks = vi.hoisted(() => ({
  create: vi.fn(),
  loading: false,
  refundResult: null,
  getPreview: vi.fn(() => Promise.resolve()),
  previewResult: {
    isRefundable: true,
    refundAmount: "85.00",
    refundPercentage: 85,
    feeAmount: "15.00",
    feePercentage: 15,
    policyName: "Standard Refund",
    bonusPointsToRefund: 0,
  },
  previewLoading: false,
  getPolicy: vi.fn(() => Promise.resolve()),
  policy: null,
}));

vi.mock("@/features/refund/hooks/useRefund", () => ({
  useRefund: () => refundMocks,
}));

const ticket = {
  id: 1,
  status: "ACTIVE",
  refundable: true,
  movieTitle: "Inception",
  hallName: "Hall A",
  sessionTime: "2026-10-20T15:30:00Z",
  row: 3,
  seatNumber: 7,
  price: "100.00",
} as unknown as TicketResponse;

describe("TicketRefundModal", () => {
  it("warns that the previewed amount can still change", () => {
    render(<TicketRefundModal ticket={ticket} onClose={vi.fn()} />);

    expect(screen.getByText(/85\.00 ₴/)).toBeInTheDocument();
    expect(
      screen.getByText(/recalculated when you submit and can be lower/),
    ).toBeInTheDocument();
  });
});
