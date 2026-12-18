import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TicketQRModal } from "./TicketQRModal";

const hook = vi.hoisted(() => ({
  getQRCode: vi.fn(),
  loading: false,
}));

vi.mock("@/features/ticket/hooks/useTicket", () => ({
  useTicket: () => ({ getQRCode: hook.getQRCode, loading: hook.loading }),
}));

const renderModal = () => {
  const onClose = vi.fn();
  render(<TicketQRModal ticketCode="TK-1" onClose={onClose} />);
  return onClose;
};

describe("TicketQRModal", () => {
  beforeEach(() => {
    hook.loading = false;
    hook.getQRCode.mockReset().mockResolvedValue(new Blob(["x"]));
    URL.createObjectURL = vi.fn(() => "blob:qr");
    URL.revokeObjectURL = vi.fn();
  });

  it("shows the generated QR code", async () => {
    renderModal();

    expect(await screen.findByAltText("Ticket QR Code")).toHaveAttribute(
      "src",
      "blob:qr",
    );
    expect(hook.getQRCode).toHaveBeenCalledWith("TK-1");
    expect(
      screen.getByRole("button", { name: "Download QR Code" }),
    ).toBeEnabled();
  });

  it("offers a retry when the code cannot be loaded", async () => {
    hook.getQRCode.mockResolvedValueOnce(null);
    renderModal();

    expect(
      await screen.findByText("Failed to load QR code"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Download QR Code" }),
    ).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByAltText("Ticket QR Code")).toBeInTheDocument();
    expect(hook.getQRCode).toHaveBeenCalledTimes(2);
  });

  it("shows an error when the request throws", async () => {
    hook.getQRCode.mockRejectedValueOnce(new Error("down"));
    renderModal();

    expect(
      await screen.findByText("Failed to load QR code"),
    ).toBeInTheDocument();
  });

  it("copies the ticket code", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    renderModal();

    await userEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(writeText).toHaveBeenCalledWith("TK-1");
    expect(await screen.findByText("Copied!")).toBeInTheDocument();
  });

  it("downloads the image under a readable name", async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    renderModal();
    await screen.findByAltText("Ticket QR Code");

    await userEvent.click(
      screen.getByRole("button", { name: "Download QR Code" }),
    );

    expect(click).toHaveBeenCalled();
  });

  it("closes", async () => {
    const onClose = renderModal();

    await userEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalled();
  });
});
