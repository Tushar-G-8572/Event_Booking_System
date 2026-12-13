import EmptyState from "../../../shared/components/EmptyState.jsx";
import ErrorMessage from "../../../shared/components/ErrorMessage.jsx";
import Loader from "../../../shared/components/Loader.jsx";
import EventCard from "./EventCard.jsx";

export default function EventList({
  events,
  status,
  error,
  isAdmin = false,
  onBook,
  onEdit,
  onAddSeats,
  onDelete,
}) {
  if (status === "loading") {
    return <Loader label="Loading upcoming events..." />;
  }

  if (status === "failed") {
    return <ErrorMessage message={error} />;
  }

  if (events.length === 0) {
    return (
      <EmptyState
        title="No upcoming events found"
        description="Try adjusting your filters or check back later for new events."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {events.map((event) => (
        <EventCard
          key={event._id}
          event={event}
          isAdmin={isAdmin}
          onBook={onBook}
          onEdit={onEdit}
          onAddSeats={onAddSeats}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
