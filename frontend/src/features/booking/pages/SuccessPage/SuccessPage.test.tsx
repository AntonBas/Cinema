import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SuccessPage } from "./SuccessPage";

const getById = vi.hoisted(() => vi.fn());

vi.mock("@/features/payment/hooks/usePayment", () => ({
  usePayment: () => ({ getById }),
}));
vi.mock("@/components/layout/Layout/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => children,
}));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/success?paymentId=7&bookingId=3"]}>
      <SuccessPage />
    </MemoryRouter>,
  );

describe("payment result page", () => {
  beforeEach(() => {
    getById.mockReset();
  });

  it.each([
    ["SUCCESS", "Payment Successful!"],
    ["FAILED", "Payment Failed"],
    ["PROCESSING", "Payment Processing"],
  ])("tells the buyer about a %s payment", async (status, title) => {
    getById.mockResolvedValue({ status });

    renderPage();

    expect(await screen.findByText(title)).toBeDefined();
    expect(getById).toHaveBeenCalledWith(7);
  });

  it("offers to try again when the payment cannot be loaded", async () => {
    getById.mockRejectedValue(new Error("offline"));

    renderPage();

    expect(await screen.findByText("Couldn't Load Payment")).toBeDefined();
  });
});
