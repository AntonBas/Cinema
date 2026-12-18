import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import type { SessionScheduleResponse } from "@/features/cinema/types/session";
import { SessionList } from "./SessionList";

const session = (
  overrides: Partial<SessionScheduleResponse>,
): SessionScheduleResponse => ({
  id: 1,
  publicId: "s1",
  startTime: "2030-01-01T18:00:00",
  endTime: "2030-01-01T20:00:00",
  basePrice: 150,
  availableSeats: 20,
  movieId: 1,
  movieTitle: "Dune",
  movieSlug: "dune",
  moviePosterUrl: "",
  movieAgeRating: "PEGI_12",
  movieDuration: 155,
  hallId: 1,
  hallName: "Hall 1",
  hallCapacity: 100,
  ...overrides,
});

const Location = () => <p>{useLocation().pathname}</p>;

const renderList = (sessions: SessionScheduleResponse[]) =>
  render(
    <MemoryRouter initialEntries={["/sessions"]}>
      <Routes>
        <Route path="/sessions" element={<SessionList sessions={sessions} />} />
        <Route path="*" element={<Location />} />
      </Routes>
    </MemoryRouter>,
  );

describe("SessionList", () => {
  it("renders nothing without sessions", () => {
    const { container } = render(
      <MemoryRouter>
        <SessionList sessions={[]} />
      </MemoryRouter>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("groups sessions by movie and orders them by time", () => {
    renderList([
      session({ id: 2, publicId: "s2", startTime: "2030-01-01T21:00:00" }),
      session({ id: 1, publicId: "s1", startTime: "2030-01-01T18:00:00" }),
      session({
        id: 3,
        publicId: "s3",
        movieId: 2,
        movieTitle: "Barbie",
        movieSlug: "barbie",
      }),
    ]);

    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
    expect(screen.getByText("2 sessions")).toBeInTheDocument();
    expect(screen.getByText("1 session")).toBeInTheDocument();
    expect(screen.getAllByText("2h 35m")).toHaveLength(2);
    const buttons = screen.getAllByRole("button", { name: /book now/ });
    expect(buttons[0]).toHaveAccessibleName(/6:00|18:00/);
  });

  it("opens booking for an available session", async () => {
    renderList([session({})]);

    await userEvent.click(screen.getByRole("button", { name: /book now/ }));

    expect(screen.getByText("/booking/s1")).toBeInTheDocument();
  });

  it("opens the booking with the keyboard", async () => {
    renderList([session({})]);

    screen.getByRole("button", { name: /book now/ }).focus();
    await userEvent.keyboard("{Enter}");

    expect(screen.getByText("/booking/s1")).toBeInTheDocument();
  });

  it("does not open a sold out session", async () => {
    renderList([session({ availableSeats: 0 })]);

    const card = screen.getByRole("button", { name: /sold out/ });
    await userEvent.click(card);

    expect(card).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByText("/booking/s1")).toBeNull();
  });

  it("opens the movie details", async () => {
    renderList([session({})]);

    await userEvent.click(screen.getByRole("button", { name: "Details" }));

    expect(screen.getByText("/movies/dune")).toBeInTheDocument();
  });
});
