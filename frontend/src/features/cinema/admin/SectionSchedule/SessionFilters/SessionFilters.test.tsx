import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SessionFilters } from "./SessionFilters";

const movies = vi.hoisted(() => ({ search: vi.fn() }));

vi.mock("@/features/movie/hooks/useMovie", () => ({
  useMovie: () => ({ search: movies.search }),
}));

const setup = (filters = {}) => {
  const handlers = {
    onDateFromChange: vi.fn(),
    onDateToChange: vi.fn(),
    onHallChange: vi.fn(),
    onMovieTitleChange: vi.fn(),
    onStatusChange: vi.fn(),
    onSortChange: vi.fn(),
    onClearFilters: vi.fn(),
  };
  const user = userEvent.setup({
    advanceTimers: vi.advanceTimersByTime.bind(vi),
  });
  render(
    <SessionFilters
      filters={filters}
      halls={[{ id: 3, name: "Hall 3" } as never]}
      {...handlers}
    />,
  );
  return { ...handlers, user };
};

describe("SessionFilters", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    movies.search.mockReset().mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports date changes", async () => {
    const { user, onDateFromChange } = setup();

    await user.type(screen.getByLabelText("Date From"), "2030-01-05");

    expect(onDateFromChange).toHaveBeenLastCalledWith("2030-01-05");
  });

  it("counts active filters and clears them all", async () => {
    const { user, onClearFilters } = setup({
      dateFrom: "2030-01-01",
      status: "SCHEDULED",
    });

    expect(screen.getByText(/active filters/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear All" }));

    expect(onClearFilters).toHaveBeenCalled();
  });

  it("does not show the clear button without filters", () => {
    setup();

    expect(screen.queryByRole("button", { name: "Clear All" })).toBeNull();
  });

  it("searches movies after a pause and selects one", async () => {
    movies.search.mockResolvedValue([
      { id: 1, title: "Dune", durationMinutes: 155 },
    ]);
    const { user, onMovieTitleChange } = setup();

    await user.type(
      screen.getByPlaceholderText("Search by movie title..."),
      "du",
    );
    await act(() => vi.advanceTimersByTimeAsync(350));
    await user.click(await screen.findByText("Dune"));

    expect(movies.search).toHaveBeenCalledWith("du");
    expect(onMovieTitleChange).toHaveBeenCalledWith("Dune");
  });

  it("says when no movie matches", async () => {
    const { user } = setup();

    await user.type(
      screen.getByPlaceholderText("Search by movie title..."),
      "zz",
    );
    await act(() => vi.advanceTimersByTimeAsync(350));

    expect(
      await screen.findByText(/No movies found for "zz"/),
    ).toBeInTheDocument();
  });

  it("clears the movie filter", async () => {
    const { user, onMovieTitleChange } = setup({ movieTitle: "Dune" });

    await user.click(
      screen.getByRole("button", { name: "Clear movie filter" }),
    );

    expect(onMovieTitleChange).toHaveBeenCalledWith(undefined);
  });
});
