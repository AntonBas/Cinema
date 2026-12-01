import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MovieAdminResponse } from "@/features/movie/types/movie";
import { MovieForm } from "./MovieForm";

const movieMocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  loading: false,
}));

const genreMocks = vi.hoisted(() => ({
  allGenres: [{ id: 1, name: "Drama" }],
  getAllOptions: vi.fn(),
}));

vi.mock("@/features/movie/hooks/useMovie", () => ({
  useMovie: () => movieMocks,
}));

vi.mock("@/features/movie/hooks/useGenre", () => ({
  useGenre: () => genreMocks,
}));

vi.mock("./PersonSelect/PersonSelect", () => ({
  PersonSelect: ({ role }: { role: string }) => <div>{role} search</div>,
}));

const person = (id: number) => ({ id, firstName: "Jane", lastName: "Doe" });

const movie = {
  id: 7,
  title: "Inception",
  trailerUrl: "https://example.com/trailer",
  description: "A dream within a dream",
  durationMinutes: 148,
  releaseDate: "2026-10-01",
  endShowingDate: "2026-11-01",
  ageRating: "PEGI_12",
  genres: [{ id: 1, name: "Drama" }],
  actors: [person(2)],
  directors: [person(3)],
  screenwriters: [person(4)],
  posterUrl: "https://example.com/poster.jpg",
} as unknown as MovieAdminResponse;

describe("MovieForm", () => {
  beforeEach(() => {
    movieMocks.create.mockReset();
    movieMocks.update.mockReset();
  });

  it("shows required field errors and does not submit an empty form", () => {
    render(<MovieForm onSuccess={vi.fn()} onCancel={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Create Movie" }));

    expect(screen.getByText("Poster is required")).toBeInTheDocument();
    expect(screen.getByText("Title is required")).toBeInTheDocument();
    expect(
      screen.getByText("At least one cast member is required"),
    ).toBeInTheDocument();
    expect(movieMocks.create).not.toHaveBeenCalled();
  });

  it("submits the edited movie with the loaded values", async () => {
    movieMocks.update.mockResolvedValue({ id: 7 });
    const onSuccess = vi.fn();
    render(
      <MovieForm movie={movie} onSuccess={onSuccess} onCancel={vi.fn()} />,
    );
    fireEvent.change(screen.getByDisplayValue("Inception"), {
      target: { value: "Inception 2" },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    });

    expect(movieMocks.update).toHaveBeenCalledWith(
      7,
      expect.objectContaining({
        title: "Inception 2",
        durationMinutes: 148,
        genreIds: [1],
        actorIds: [2],
        directorIds: [3],
        screenwriterIds: [4],
        removePoster: false,
      }),
    );
    expect(onSuccess).toHaveBeenCalled();
  });

  it("requires a new poster after the current one is removed", () => {
    render(<MovieForm movie={movie} onSuccess={vi.fn()} onCancel={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Remove Poster" }));
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(screen.getByText("Poster is required")).toBeInTheDocument();
    expect(movieMocks.update).not.toHaveBeenCalled();
  });
});
