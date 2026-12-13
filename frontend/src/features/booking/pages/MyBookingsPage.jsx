import { useEffect, useState } from "react";
import BookingCard from "../components/BookingCard.jsx";
import EmptyState from "../../../shared/components/EmptyState.jsx";
import ErrorMessage from "../../../shared/components/ErrorMessage.jsx";
import Loader from "../../../shared/components/Loader.jsx";
import useBookings from "../hooks/useBookings.js";
import useEvents from "../../event/hooks/useEvents.js";
import CancelBookingDialog from "../components/CancelBookingDialog.jsx";

export default function MyBookingsPage() {
  const bookingsApi = useBookings();
  const loadBookings = bookingsApi.loadBookings;
  const eventsApi = useEvents();
  const [cancelBooking, setCancelBooking] = useState(null);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    document.title = "My bookings | TicketBox";
  }, []);

  const handleCancel = async () => {
    if (!cancelBooking) return;
    const result = await bookingsApi.cancelBooking(cancelBooking._id);
    if (result?.meta?.requestStatus === "fulfilled") {
      setCancelBooking(null);
      eventsApi.loadEvents(eventsApi.activeFilters);
    }
  };

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">My bookings</h1>
        <p className="text-sm text-muted">Review and manage your tickets.</p>
      </div>

      {bookingsApi.listStatus === "loading" ? (
        <Loader label="Loading bookings..." />
      ) : null}
      {bookingsApi.listStatus === "failed" ? (
        <ErrorMessage message={bookingsApi.listError} />
      ) : null}
      {bookingsApi.listStatus === "succeeded" && bookingsApi.bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="Browse upcoming events and reserve your first tickets."
        />
      ) : null}
      {bookingsApi.listStatus === "succeeded" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {bookingsApi.bookings.map((booking) => (
            <BookingCard
              key={booking._id}
              booking={booking}
              onCancel={setCancelBooking}
            />
          ))}
        </div>
      ) : null}

      <CancelBookingDialog
        key={cancelBooking?._id || "no-cancel"}
        isOpen={Boolean(cancelBooking)}
        booking={cancelBooking}
        onClose={() => setCancelBooking(null)}
        onConfirm={handleCancel}
        error={bookingsApi.actionError}
        isSubmitting={bookingsApi.actionStatus === "pending"}
      />
    </section>
  );
}
