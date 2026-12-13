import { useCallback, useEffect, useState } from "react";
import useAuth from "../../auth/hooks/useAuth.js";
import useBookings from "../../booking/hooks/useBookings.js";
import Button from "../../../shared/components/Button.jsx";
import EventFilters from "../components/EventFilters.jsx";
import EventList from "../components/EventList.jsx";
import EventFormDialog from "../components/EventFormDialog.jsx";
import AddSeatsDialog from "../components/AddSeatsDialog.jsx";
import DeleteEventDialog from "../components/DeleteEventDialog.jsx";
import BookTicketsDialog from "../../booking/components/BookTicketsDialog.jsx";
import useEvents from "../hooks/useEvents.js";

const EVENTS_PER_PAGE = 6;

export default function EventsPage() {
  const { user } = useAuth();
  const eventsApi = useEvents();
  const bookingsApi = useBookings();
  const isAdmin = user?.role === "admin";
  const loadEvents = eventsApi.loadEvents;
  const [visibleCount, setVisibleCount] = useState(EVENTS_PER_PAGE);
  const [bookingEvent, setBookingEvent] = useState(null);
  const [formEvent, setFormEvent] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [addSeatsEvent, setAddSeatsEvent] = useState(null);
  const [deleteEvent, setDeleteEvent] = useState(null);

  useEffect(() => {
    loadEvents({});
  }, [loadEvents]);

  useEffect(() => {
    document.title = "Events | TicketBox";
  }, []);

  const handleSearch = useCallback(
    (filters) => {
      setVisibleCount(EVENTS_PER_PAGE);
      loadEvents(filters);
    },
    [loadEvents],
  );
  const handleClear = useCallback(
    () => {
      setVisibleCount(EVENTS_PER_PAGE);
      loadEvents({});
    },
    [loadEvents],
  );

  const openCreate = () => {
    setFormEvent(null);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    let result;
    if (formEvent) {
      result = await eventsApi.updateEvent(formEvent._id, payload);
    } else {
      result = await eventsApi.createEvent(payload);
    }
    if (result?.meta?.requestStatus === "fulfilled") {
      setIsFormOpen(false);
    }
  };

  const handleBook = async (tickets) => {
    if (!bookingEvent) return;
    const result = await bookingsApi.bookTickets(bookingEvent._id, tickets);
    if (result?.meta?.requestStatus === "fulfilled") {
      setBookingEvent(null);
      eventsApi.loadEvents(eventsApi.activeFilters);
    }
  };

  const handleAddSeats = async (seats) => {
    if (!addSeatsEvent) return;
    const result = await eventsApi.addSeats(addSeatsEvent._id, seats);
    if (result?.meta?.requestStatus === "fulfilled") {
      setAddSeatsEvent(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteEvent) return;
    const result = await eventsApi.deleteEvent(deleteEvent._id);
    if (result?.meta?.requestStatus === "fulfilled") {
      setDeleteEvent(null);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Upcoming events</h1>
          <p className="text-sm text-muted">Find and book your next experience.</p>
        </div>
        {isAdmin ? <Button onClick={openCreate}>Add event</Button> : null}
      </div>

      <EventFilters
        onSearch={handleSearch}
        onClear={handleClear}
        isLoading={eventsApi.listStatus === "loading"}
      />

      <EventList
        events={eventsApi.events.slice(0, visibleCount)}
        status={eventsApi.listStatus}
        error={eventsApi.listError}
        isAdmin={isAdmin}
        onBook={setBookingEvent}
        onEdit={(event) => {
          setFormEvent(event);
          setIsFormOpen(true);
        }}
        onAddSeats={setAddSeatsEvent}
        onDelete={setDeleteEvent}
      />

      {eventsApi.listStatus === "succeeded" &&
      eventsApi.events.length > visibleCount ? (
        <div className="flex justify-center">
          <Button
            onClick={() => setVisibleCount((count) => count + EVENTS_PER_PAGE)}
          >
            Load more events
          </Button>
        </div>
      ) : null}

      <BookTicketsDialog
        key={bookingEvent?._id || "no-booking"}
        isOpen={Boolean(bookingEvent)}
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onConfirm={handleBook}
        error={bookingsApi.actionError}
        isSubmitting={bookingsApi.actionStatus === "pending"}
      />

      <EventFormDialog
        key={formEvent?._id || "new-event"}
        isOpen={isFormOpen}
        initialEvent={formEvent}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
        error={eventsApi.actionError}
        isSubmitting={eventsApi.actionStatus === "pending"}
      />

      <AddSeatsDialog
        key={addSeatsEvent?._id || "no-add-seats"}
        isOpen={Boolean(addSeatsEvent)}
        event={addSeatsEvent}
        onClose={() => setAddSeatsEvent(null)}
        onConfirm={handleAddSeats}
        error={eventsApi.actionError}
        isSubmitting={eventsApi.actionStatus === "pending"}
      />

      <DeleteEventDialog
        isOpen={Boolean(deleteEvent)}
        event={deleteEvent}
        onClose={() => setDeleteEvent(null)}
        onConfirm={handleDelete}
        error={eventsApi.actionError}
        isSubmitting={eventsApi.actionStatus === "pending"}
      />
    </section>
  );
}
