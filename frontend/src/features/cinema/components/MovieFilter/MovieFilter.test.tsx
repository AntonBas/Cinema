import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { movieApi } from "@/features/movie/api/movieApi";
import { MovieFilter } from "./MovieFilter";

vi.mock("@/features/movie/api/movieApi", () => ({
  movieApi: { public: { search: vi.fn() } },
}));

const search = vi.mocked(movieApi.public.search);

const setup = (selectedMovieId?: number) => {
  const onMovieChange = vi.fn();
  const user = userEvent.setup({
    advanceTimers: vi.advanceTimersByTime.bind(vi),
  });
  render(
    <MovieFilter
      selectedMovieId={selectedMovieId}
      onMovieChange={onMovieChange}
    />,
  );
  return { onMovieChange, user };
};

const type = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
  await user.type(screen.getByPlaceholderText("Search for a movie..."), text);
  await act(() => vi.advanceTimersByTimeAsync(350));
};

describe("MovieFilter", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    search.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not search for a single character", async () => {
    const { user } = setup();

    await type(user, "d");

    expect(search).not.toHaveBeenCalled();
  });

  it("lists matching movies and selects one", async () => {
    search.mockResolvedValue({
      data: [{ id: 5, title: "Dune", durationMinutes: 155 }],
    } as never);
    const { user, onMovieChange } = setup();

    await type(user, "du");
    await user.click(screen.getByRole("button", { name: /Dune/ }));

    expect(search).toHaveBeenCalledWith("du");
    expect(onMovieChange).toHaveBeenCalledWith(5);
    expect(screen.getByPlaceholderText("Search for a movie...")).toHaveValue(
      "Dune",
    );
  });

  it("says when nothing was found", async () => {
    search.mockResolvedValue({ data: [] } as never);
    const { user } = setup();

    await type(user, "zz");

    expect(screen.getByText(/No movies found for "zz"/)).toBeInTheDocument();
  });

  it("treats a failed search as no results", async () => {
    search.mockRejectedValue(new Error("down"));
    const { user } = setup();

    await type(user, "zz");

    expect(screen.getByText(/No movies found/)).toBeInTheDocument();
  });

  it("clears the selection", async () => {
    const { user, onMovieChange } = setup(5);

    await user.click(screen.getByRole("button", { name: "Clear" }));

    expect(onMovieChange).toHaveBeenCalledWith(undefined);
  });

  it("clears the movie when the text is erased", async () => {
    search.mockResolvedValue({ data: [] } as never);
    const { user, onMovieChange } = setup(5);
    const input = screen.getByPlaceholderText("Search for a movie...");

    await user.type(input, "ab");
    await user.clear(input);

    expect(onMovieChange).toHaveBeenCalledWith(undefined);
  });
});
