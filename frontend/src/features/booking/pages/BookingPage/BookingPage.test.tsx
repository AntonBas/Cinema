import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BookingPage } from "./BookingPage";

const seat = { id: 7, row: 1, seatNumber: 3, seatType: "STANDARD" };

const mocks = vi.hoisted(() => ({
  selectSeat: vi.fn(),
  deselectSeat: vi.fn(),
  isSeatSelected: vi.fn(),
  create: vi.fn(),
  showNotification: vi.fn(),
  isAuthenticated: true,
  selected: [] as unknown[],
}));

vi.mock("@/features/booking/hooks/useSeatReservation", () => ({
  useSeatReservation: () => ({
    data: {
      movieTitle: "Inception",
      sessionTime: "2030-01-01T18:00:00",
      hallName: "Hall 1",
      availableSeats: 10,
      basePrice: 200,
      seats: [seat],
    },
    loading: false,
    loadingSeats: [],
    selectedSeats: mocks.selected,
    totalPrice: 200,
    getAvailability: vi.fn().mockResolvedValue(undefined),
    selectSeat: mocks.selectSeat,
    deselectSeat: mocks.deselectSeat,
    isSeatSelected: mocks.isSeatSelected,
    updateSeatTicketType: vi.fn(),
  }),
}));
vi.mock("@/features/bonus/hooks/useBonus", () => ({
  useBonus: () => ({ getBalance: vi.fn().mockResolvedValue(undefined) }),
}));
vi.mock("@/features/booking/hooks/useBooking", () => ({
  useBooking: () => ({ create: mocks.create, loading: false }),
}));
vi.mock("@/context/NotificationContext", () => ({
  useNotification: () => ({ showNotification: mocks.showNotification }),
}));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: mocks.isAuthenticated }),
}));
vi.mock("@/components/layout/Layout/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/features/cinema/components/CinemaHall/CinemaHall", () => ({
  CinemaHall: ({ onSeatClick }: { onSeatClick: (id: number) => void }) => (
    <button onClick={() => onSeatClick(7)}>seat</button>
  ),
}));
vi.mock("@/features/booking/components/BookingSidebar/BookingSidebar", () => ({
  BookingSidebar: ({ onBooking }: { onBooking: (points: number) => void }) => (
    <button onClick={() => onBooking(0)}>book</button>
  ),
}));

const renderPage = async () => {
  render(
    <MemoryRouter initialEntries={["/booking/abc"]}>
      <Routes>
        <Route path="/booking/:sessionId" element={<BookingPage />} />
        <Route path="/booking/summary/:id" element={<p>summary page</p>} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByText("Inception");
};

const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

describe("BookingPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAuthenticated = true;
    mocks.selected = [{ seat, ticketTypeId: 1 }];
    mocks.selectSeat.mockResolvedValue(undefined);
    mocks.isSeatSelected.mockReturnValue(false);
  });

  it("selects a free seat", async () => {
    await renderPage();
    await click("seat");
    expect(mocks.selectSeat).toHaveBeenCalledWith(seat);
  });

  it("releases a seat that is already selected", async () => {
    mocks.isSeatSelected.mockReturnValue(true);
    await renderPage();
    await click("seat");
    expect(mocks.deselectSeat).toHaveBeenCalledWith(7);
  });

  it("stays usable when the seat is taken by someone else", async () => {
    mocks.selectSeat.mockImplementation(() =>
      Promise.reject(new Error("taken")),
    );
    await renderPage();
    await click("seat");
    expect(screen.getByText("Inception")).toBeInTheDocument();
  });

  it("opens the summary after booking", async () => {
    mocks.create.mockResolvedValue({ publicId: "b1" });
    await renderPage();
    await click("book");
    expect(mocks.create).toHaveBeenCalledWith({
      sessionId: "abc",
      seats: [{ seatId: 7, ticketTypeId: 1 }],
      bonusPointsToUse: undefined,
    });
    expect(await screen.findByText("summary page")).toBeInTheDocument();
  });

  it("does not book for a guest", async () => {
    mocks.isAuthenticated = false;
    await renderPage();
    await click("book");
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.showNotification).toHaveBeenCalledWith(
      "You need to be logged in to book tickets",
      "warning",
    );
  });
});
