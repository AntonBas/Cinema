import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MovieDetailPage } from "./MovieDetailPage";

const hook = vi.hoisted(() => ({
  movieDetail: null as unknown,
  loading: false,
  getBySlug: vi.fn(),
}));

vi.mock("@/features/movie/hooks/useMovie", () => ({
  useMovie: () => hook,
}));
vi.mock("@/components/layout/Layout/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/features/movie/components/SessionSection/SessionSection", () => ({
  SessionSection: ({
    dateList,
    selectedDate,
  }: {
    dateList: string[];
    selectedDate: string | null;
  }) => (
    <p>
      dates {dateList.join(",")} selected {selectedDate}
    </p>
  ),
}));

const movie = {
  title: "Dune",
  description: "Spice",
  posterUrl: "",
  trailerUrl: "https://example.com/trailer",
  status: "CURRENTLY_SHOWING",
  ageRating: "PEGI_12",
  durationMinutes: 155,
  releaseDate: "2030-01-01",
  endShowingDate: "2030-03-01",
  genres: [{ id: 1, name: "Sci-Fi" }],
  directors: [{ id: 1, name: "Villeneuve" }],
  screenwriters: [],
  actors: [
    { id: 2, name: "Chalamet" },
    { id: 3, name: "Zendaya" },
  ],
  sessions: [
    { id: 2, startTime: "2030-01-03T18:00:00" },
    { id: 1, startTime: "2030-01-02T18:00:00" },
  ],
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/movies/dune"]}>
      <Routes>
        <Route path="/movies/:slug" element={<MovieDetailPage />} />
        <Route path="/movies/current" element={<p>current movies</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe("MovieDetailPage", () => {
  beforeEach(() => {
    hook.loading = false;
    hook.movieDetail = movie;
    hook.getBySlug.mockReset().mockResolvedValue(movie);
  });

  it("loads the movie by its slug", async () => {
    renderPage();

    expect(await screen.findByText("Dune")).toBeInTheDocument();
    expect(hook.getBySlug).toHaveBeenCalledWith("dune");
  });

  it("shows the details of the movie", async () => {
    renderPage();
    await screen.findByText("Dune");

    expect(screen.getByText("155 min")).toBeInTheDocument();
    expect(screen.getByText("Sci-Fi")).toBeInTheDocument();
    expect(screen.getByText("Director:")).toBeInTheDocument();
    expect(screen.getByText("Cast:")).toBeInTheDocument();
    expect(screen.queryByText(/Screenwriter/)).toBeNull();
    expect(screen.getByText("Spice")).toBeInTheDocument();
  });

  it("hands the sorted dates to the showtimes and selects the first", async () => {
    renderPage();

    expect(
      await screen.findByText(
        "dates 2030-01-02,2030-01-03 selected 2030-01-02",
      ),
    ).toBeInTheDocument();
  });

  it("opens the trailer in a new tab", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    renderPage();

    await userEvent.click(
      await screen.findByRole("button", { name: "Watch Trailer" }),
    );

    expect(open).toHaveBeenCalledWith(
      "https://example.com/trailer",
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("offers a way out when the movie does not exist", async () => {
    hook.movieDetail = null;
    hook.getBySlug.mockResolvedValue(null);
    renderPage();

    await userEvent.click(
      await screen.findByRole("button", { name: "Browse Current Movies" }),
    );

    expect(screen.getByText("current movies")).toBeInTheDocument();
  });

  it("shows the spinner while loading", () => {
    hook.loading = true;
    renderPage();

    expect(
      document.querySelector('[data-text="Loading movie details..."]'),
    ).not.toBeNull();
  });
});
