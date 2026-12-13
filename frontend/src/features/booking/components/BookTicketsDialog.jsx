import { useState } from "react";
import Button from "../../../shared/components/Button.jsx";
import Dialog from "../../../shared/components/Dialog.jsx";
import ErrorMessage from "../../../shared/components/ErrorMessage.jsx";
import Input from "../../../shared/components/Input.jsx";
import { formatCurrency } from "../../../shared/utils/format.js";

export default function BookTicketsDialog({
  isOpen,
  event,
  onClose,
  onConfirm,
  error = null,
  isSubmitting = false,
}) {
  const [tickets, setTickets] = useState("1");
  const [fieldError, setFieldError] = useState("");


  if (!event) return null;
  const seatsAvailable = event.seatsAvailable ?? 0;
  const count = Number(tickets);
  const total = Number.isFinite(count) && count > 0
    ? count * Number(event.ticketPrice || 0)
    : 0;

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    if (!Number.isInteger(count) || count < 1 || count > seatsAvailable) {
      setFieldError(`Tickets must be a whole number between 1 and ${seatsAvailable}`);
      return;
    }
    setFieldError("");
    await onConfirm(count);
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={`Book ${event.name}`}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <ErrorMessage message={error} />
        <Input
          label="Tickets"
          name="tickets"
          type="number"
          min="1"
          max={seatsAvailable}
          step="1"
          value={tickets}
          onChange={(changeEvent) => {
            setTickets(changeEvent.target.value);
            setFieldError("");
          }}
          error={fieldError}
        />
        <div className="flex items-center justify-between rounded-xl bg-page p-4">
          <span className="text-sm text-muted">{count || 0} ticket(s)</span>
          <strong className="font-display text-xl text-ink">
            {formatCurrency(total)}
          </strong>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Booking..." : "Book tickets"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
