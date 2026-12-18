import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Calendar } from "./Calendar";

describe("Calendar", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2030-03-15T12:00:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the month of the selected date", () => {
    render(<Calendar selectedDate="2030-03-20" onDateChange={vi.fn()} />);

    expect(screen.getByText("March 2030")).toBeInTheDocument();
  });

  it("does not allow picking past days", () => {
    render(<Calendar selectedDate="2030-03-20" onDateChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: "14" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "15" })).toBeEnabled();
  });

  it("reports the chosen date in ISO format", async () => {
    const onDateChange = vi.fn();
    render(<Calendar selectedDate="2030-03-20" onDateChange={onDateChange} />);

    await userEvent.click(screen.getByRole("button", { name: "25" }));

    expect(onDateChange).toHaveBeenCalledWith("2030-03-25");
  });

  it("moves between months", async () => {
    render(<Calendar selectedDate="2030-03-20" onDateChange={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("April 2030")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Previous month" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Previous month" }),
    );
    expect(screen.getByText("February 2030")).toBeInTheDocument();
  });
});
