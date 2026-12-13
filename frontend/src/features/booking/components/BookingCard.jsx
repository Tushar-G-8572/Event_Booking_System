import Button from "../../../shared/components/Button.jsx";
import { formatCurrency, formatDateTime } from "../../../shared/utils/format.js";

export default function BookingCard({ booking, onCancel }) {
  const event = booking.eventSnapshot || booking.event;
  const eventDate = event?.dateTime;
  const isPast = eventDate ? new Date(eventDate) <= new Date() : false;
  const canCancel =
    booking.status === "confirmed" && Boolean(eventDate) && !isPast;

  let eventName = "Event unavailable";
  if (event?.name) eventName = event.name;
  if (isPast) eventName = event.name || "Past event";

  return (
    <article className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">
            {eventName}
          </h2>
          {eventDate ? (
            <p className="mt-1 text-sm text-muted">{formatDateTime(eventDate)}</p>
          ) : null}
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            booking.status === "cancelled"
              ? "bg-page text-muted"
              : isPast
                ? "bg-page text-muted"
                : "bg-success/10 text-success"
          }`}
        >
          {booking.status === "cancelled"
            ? "Cancelled"
            : isPast
              ? "Past event"
              : "Confirmed"}
        </span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-4">
        <div className="text-sm text-muted">
          {booking.tickets} ticket(s)
        </div>
        <strong className="font-display text-xl text-ink">
          {formatCurrency(booking.totalPrice)}
        </strong>
      </div>
      {canCancel ? (
        <div className="mt-4 flex justify-end">
          <Button variant="danger" onClick={() => onCancel(booking)}>
            Cancel booking
          </Button>
        </div>
      ) : null}
    </article>
  );
}
