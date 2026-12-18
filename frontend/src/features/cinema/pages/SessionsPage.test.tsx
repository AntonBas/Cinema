import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SessionsPage } from "./SessionsPage";

const hook = vi.hoisted(() => ({
  loading: false,
  getSchedule: vi.fn(),
  getScheduleDates: vi.fn(),
}));

vi.mock("@/features/cinema/hooks/useSession", () => ({
  useSession: () => hook,
}));
vi.mock("@/components/layout/Layout/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/features/cinema/components/DateFilter/DateFilter", () => ({
  DateFilter: ({ onDateChange }: { onDateChange: (date: string) => void }) => (
    <button onClick={() => onDateChange("2031-02-03")}>pick date</button>
  ),
}));
vi.mock("@/features/cinema/components/MovieFilter/MovieFilter", () => ({
  MovieFilter: ({
    onMovieChange,
  }: {
    onMovieChange: (id: number | undefined) => void;
  }) => <button onClick={() => onMovieChange(7)}>pick movie</button>,
}));
vi.mock("@/features/cinema/components/SessionList/SessionList", () => ({
  SessionList: ({ sessions }: { sessions: unknown[] }) => (
    <p>{sessions.length} cards</p>
  ),
}));

const session = (id: number, movieId: number) => ({ id, movieId });

const renderPage = (url = "/schedule") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <SessionsPage />
    </MemoryRouter>,
  );

describe("SessionsPage", () => {
  beforeEach(() => {
    hook.loading = false;
    hook.getSchedule.mockReset().mockResolvedValue([]);
    hook.getScheduleDates.mockReset().mockResolvedValue(["2031-02-03"]);
  });

  it("explains when nothing is scheduled", async () => {
    renderPage();

    expect(await screen.findByText("No Sessions Found")).toBeInTheDocument();
  });

  it("counts movies and sessions", async () => {
    hook.getSchedule.mockResolvedValue([
      session(1, 1),
      session(2, 1),
      session(3, 2),
    ]);
    renderPage();

    expect(
      await screen.findByText("2 movies • 3 sessions"),
    ).toBeInTheDocument();
    expect(screen.getByText("3 cards")).toBeInTheDocument();
  });

  it("loads the schedule for the chosen date and movie", async () => {
    renderPage("/schedule?date=2031-02-03&movieId=7");

    await screen.findByText("No Sessions Found");

    expect(hook.getSchedule).toHaveBeenCalledWith({
      date: "2031-02-03",
      movieId: 7,
    });
    expect(hook.getScheduleDates).toHaveBeenCalledWith(7);
  });

  it("reloads when a filter changes and can clear them", async () => {
    renderPage();
    await screen.findByText("No Sessions Found");

    await userEvent.click(screen.getByText("pick movie"));
    expect(hook.getSchedule).toHaveBeenLastCalledWith(
      expect.objectContaining({ movieId: 7 }),
    );

    await userEvent.click(screen.getByText("pick date"));
    expect(hook.getSchedule).toHaveBeenLastCalledWith({
      date: "2031-02-03",
      movieId: 7,
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Clear Filters" }),
    );
    expect(hook.getSchedule).toHaveBeenLastCalledWith(
      expect.objectContaining({ movieId: undefined }),
    );
  });

  it("shows a failed load", async () => {
    hook.getSchedule.mockRejectedValue(new Error("Server down"));
    renderPage();

    expect(await screen.findByText("Server down")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try Again" })).toBeVisible();
  });

  it("shows the spinner while loading", async () => {
    hook.loading = true;
    renderPage();

    expect(
      document.querySelector('[data-text="Loading sessions..."]'),
    ).not.toBeNull();
  });
});
