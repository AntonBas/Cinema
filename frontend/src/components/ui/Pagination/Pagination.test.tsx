import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "./Pagination";

const pages = () =>
  screen
    .getAllByRole("button")
    .map((button) => button.textContent)
    .filter((text) => /^\d+$/.test(text ?? ""));

describe("Pagination", () => {
  it("renders nothing when there is nothing to page", () => {
    const { container } = render(
      <Pagination
        currentPage={0}
        totalPages={0}
        totalElements={0}
        pageSize={10}
        onPageChange={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows every page when there are few", () => {
    render(
      <Pagination
        currentPage={0}
        totalPages={4}
        totalElements={40}
        pageSize={10}
        onPageChange={vi.fn()}
      />,
    );
    expect(pages()).toEqual(["1", "2", "3", "4"]);
  });

  it("collapses the middle of a long range", () => {
    render(
      <Pagination
        currentPage={5}
        totalPages={12}
        totalElements={120}
        pageSize={10}
        onPageChange={vi.fn()}
      />,
    );
    expect(pages()).toEqual(["1", "4", "5", "6", "7", "8", "12"]);
    expect(screen.getAllByText("⋯")).toHaveLength(2);
  });

  it("moves between pages and disables the edges", async () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        currentPage={0}
        totalPages={3}
        totalElements={30}
        pageSize={10}
        onPageChange={onPageChange}
      />,
    );
    const [previous, , , , next] = screen.getAllByRole("button");
    expect(previous).toBeDisabled();

    await userEvent.click(next);
    await userEvent.click(screen.getByRole("button", { name: "3" }));

    expect(onPageChange).toHaveBeenNthCalledWith(1, 1);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 2);
  });

  it("offers to load more until the last page", async () => {
    const onLoadMore = vi.fn();
    const { rerender } = render(
      <Pagination
        variant="load-more"
        currentPage={0}
        totalPages={2}
        totalElements={20}
        pageSize={10}
        onLoadMore={onLoadMore}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Load More" }));
    expect(onLoadMore).toHaveBeenCalled();

    rerender(
      <Pagination
        variant="load-more"
        currentPage={1}
        totalPages={2}
        totalElements={20}
        pageSize={10}
        onLoadMore={onLoadMore}
      />,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});
