import * as React from "react";

// Every "Book consultation" button on the site now opens the real booking system
// (/book-consultation), which reads live consultant availability from the database.
// The previous dialog offered a fixed list of times that were not checked against
// anyone's calendar, so it is no longer used.
type Ctx = { openBooking: () => void; closeBooking: () => void };

const go = () => {
  if (typeof window !== "undefined") window.location.assign("/book-consultation");
};
const BookingContext = React.createContext<Ctx>({ openBooking: go, closeBooking: () => {} });

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const value = React.useMemo<Ctx>(() => ({ openBooking: go, closeBooking: () => {} }), []);
  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBooking() {
  return React.useContext(BookingContext);
}
