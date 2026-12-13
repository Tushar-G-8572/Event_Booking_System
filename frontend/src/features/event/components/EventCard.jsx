import Button from "../../../shared/components/Button.jsx";
import {
  formatCurrency,
  formatStubDate,
  formatTime,
} from "../../../shared/utils/format.js";
import { getCategoryChip } from "../categories.js";

export default function EventCard({
  event,
  isAdmin = false,
  onBook,
  onEdit,
  onAddSeats,
  onDelete,
}) {
  const hasStarted = new Date(event.dateTime) <= new Date();
  const seatsAvailable = event.seatsAvailable ?? 0;
  const isSoldOut = seatsAvailable <= 0;
  const isUnavailable = hasStarted || isSoldOut;

  const stub = formatStubDate(event.dateTime);
  const category = getCategoryChip(event.category);

  let bookLabel = "Book tickets";
  if (hasStarted) bookLabel = "Started";
  else if (isSoldOut) bookLabel = "Sold out";

  const seatsColor =
    isSoldOut && !hasStarted ? "text-danger" : hasStarted ? "text-muted" : "text-success";

  return (
    <article className="flex overflow-hidden rounded-2xl border border-line bg-surface">
      <div
        className={`relative flex w-22 shrink-0 flex-col items-center justify-center border-r border-dashed border-line p-3 text-center sm:w-26 ${
          isUnavailable ? "bg-line text-muted" : "bg-marigold text-ink"
        }`}
      >
        <span
          aria-hidden="true"
          className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full border border-line bg-page"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-2.5 -right-2.5 h-5 w-5 rounded-full border border-line bg-page"
        />
        <span className="font-display text-2xl font-bold leading-none tabular-nums sm:text-3xl">
          {stub.day}
        </span>
        <span className="mt-1 text-xs font-semibold">{stub.month}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${category.className}`}
            >
              {category.label}
            </span>
            <span className="text-xs font-medium text-muted tabular-nums">
              {event.eventCode}
            </span>
          </div>

          <h2 className="mt-2 font-display text-lg font-bold text-ink">
            {event.name}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {event.venue}, {formatTime(event.dateTime)}
          </p>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
          <div>
            <p className="font-display text-lg font-bold text-ink tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </p>
            <p className={`text-xs font-medium tabular-nums ${seatsColor}`}>
              {seatsAvailable} seats left
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin ? (
              <>
                <Button
                  variant="secondary"
                  className="px-2.5 py-1.5 text-xs"
                  onClick={() => onEdit(event)}
                >
                  Edit
                </Button>
                <Button
                  variant="secondary"
                  className="px-2.5 py-1.5 text-xs"
                  onClick={() => onAddSeats(event)}
                >
                  Add seats
                </Button>
                <Button
                  variant="danger"
                  className="px-2.5 py-1.5 text-xs"
                  onClick={() => onDelete(event)}
                >
                  Delete
                </Button>
              </>
            ) : null}

            <Button
              disabled={isUnavailable}
              onClick={() => onBook(event)}
            >
              {bookLabel}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
