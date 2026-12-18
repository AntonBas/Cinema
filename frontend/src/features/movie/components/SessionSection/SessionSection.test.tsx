import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { SessionSection } from "./SessionSection";

const Location = () => <p>{useLocation().pathname}</p>;

const sessions = {
  "2030-01-01": [
    {
      id: 1,
      publicId: "abc",
      startTime: "2030-01-01T18:00:00",
      endTime: "2030-01-01T20:00:00",
      basePrice: 150,
      availableSeats: 10,
      hallName: "Hall 1",
    },
  ],
};

const renderSection = (
  props: Partial<React.ComponentProps<typeof SessionSection>> = {},
) => {
  const handlers = { onDateSelect: vi.fn(), onScrollDates: vi.fn() };
  render(
    <MemoryRouter initialEntries={["/movie"]}>
      <Routes>
        <Route
          path="/movie"
          element={
            <SessionSection
              dateList={["2030-01-01", "2030-01-02", "2030-01-03"]}
              sessionsByDate={sessions}
              selectedDate="2030-01-01"
              dateScrollIndex={0}
              datesPerView={2}
              {...handlers}
              {...props}
            />
          }
        />
        <Route path="*" element={<Location />} />
      </Routes>
    </MemoryRouter>,
  );
  return handlers;
};

describe("SessionSection", () => {
  it("explains when there are no showtimes", () => {
    renderSection({ dateList: [] });

    expect(screen.getByText("No Showtimes Available")).toBeInTheDocument();
  });

  it("shows only the dates in view", () => {
    renderSection();

    expect(screen.getAllByRole("button", { pressed: false })).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: /Tuesday, January 1/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("selects another date", async () => {
    const { onDateSelect } = renderSection();

    await userEvent.click(
      screen.getByRole("button", { name: /Wednesday, January 2/ }),
    );

    expect(onDateSelect).toHaveBeenCalledWith("2030-01-02");
  });

  it("scrolls the dates and disables the left edge", async () => {
    const { onScrollDates } = renderSection();
    const [left, right] = screen
      .getAllByRole("button")
      .filter((button) => !button.getAttribute("aria-label"));

    expect(left).toBeDisabled();
    await userEvent.click(right);

    expect(onScrollDates).toHaveBeenCalledWith("right");
  });

  it("opens booking for a chosen showtime", async () => {
    renderSection();

    await userEvent.click(screen.getByRole("button", { name: /Hall 1/ }));

    expect(screen.getByText("/booking/abc")).toBeInTheDocument();
  });
});
