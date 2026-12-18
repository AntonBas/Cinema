import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiErrorException } from "@/utils/apiErrorHandler";
import { GenreFormModal } from "./GenreFormModal";

const renderModal = (
  props: Partial<React.ComponentProps<typeof GenreFormModal>> = {},
) => {
  const handlers = {
    onClose: vi.fn(),
    onSubmit: vi.fn().mockResolvedValue(undefined),
  };
  render(<GenreFormModal isOpen {...handlers} {...props} />);
  return handlers;
};

const input = () => screen.getByPlaceholderText("Enter genre name");

describe("GenreFormModal", () => {
  it("creates a genre with the trimmed name", async () => {
    const { onSubmit } = renderModal();

    await userEvent.type(input(), "  Drama ");
    await userEvent.click(screen.getByRole("button", { name: "Create Genre" }));

    expect(onSubmit).toHaveBeenCalledWith("Drama");
  });

  it("keeps the submit button off until the name is long enough", async () => {
    renderModal();

    expect(screen.getByRole("button", { name: "Create Genre" })).toBeDisabled();
    await userEvent.type(input(), "A");
    expect(screen.getByRole("button", { name: "Create Genre" })).toBeDisabled();
    await userEvent.type(input(), "b");
    expect(screen.getByRole("button", { name: "Create Genre" })).toBeEnabled();
  });

  it("counts the characters left", async () => {
    renderModal();

    await userEvent.type(input(), "Drama");

    expect(screen.getByText("25 characters remaining")).toBeInTheDocument();
  });

  it("starts from the genre being edited", () => {
    renderModal({ genre: { id: 1, name: "Comedy" } as never });

    expect(input()).toHaveValue("Comedy");
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeEnabled();
  });

  it("survives a rejected save", async () => {
    const error = new ApiErrorException({
      message: "Genre already exists",
      status: "BAD_REQUEST",
      statusCode: 400,
      timestamp: "now",
      errors: ["name: Genre already exists"],
    } as never);
    const { onSubmit } = renderModal();
    onSubmit.mockRejectedValue(error);

    await userEvent.type(input(), "Drama");
    await userEvent.click(screen.getByRole("button", { name: "Create Genre" }));

    expect(onSubmit).toHaveBeenCalled();
  });

  it("closes from the cancel button", async () => {
    const { onClose } = renderModal();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onClose).toHaveBeenCalled();
  });

  it("cannot be closed while saving", async () => {
    const { onClose } = renderModal({ loading: true });

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
