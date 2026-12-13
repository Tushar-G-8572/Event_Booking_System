import Button from "../../../shared/components/Button.jsx";
import Dialog from "../../../shared/components/Dialog.jsx";
import ErrorMessage from "../../../shared/components/ErrorMessage.jsx";
import { formatCurrency } from "../../../shared/utils/format.js";

export default function CancelBookingDialog({
  isOpen,
  booking,
  onClose,
  onConfirm,
  error = null,
  isSubmitting = false,
}) {
  if (!booking) return null;

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Cancel booking">
      <div className="space-y-4">
        <ErrorMessage message={error} />
        <p className="text-sm text-ink">
          Cancel <strong>{booking.tickets} ticket(s)</strong> for{" "}
          <strong>{booking.event?.name || booking.eventSnapshot?.name || "this event"}</strong>?
        </p>
        <p className="text-sm text-muted">
          Refund amount: {formatCurrency(booking.totalPrice)}
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Keep booking
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={isSubmitting}>
            {isSubmitting ? "Cancelling..." : "Cancel booking"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
