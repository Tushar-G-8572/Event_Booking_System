import { useState } from "react";
import Button from "../../../shared/components/Button.jsx";
import Dialog from "../../../shared/components/Dialog.jsx";
import ErrorMessage from "../../../shared/components/ErrorMessage.jsx";
import Input from "../../../shared/components/Input.jsx";

export default function AddSeatsDialog({
  isOpen,
  event,
  onClose,
  onConfirm,
  error = null,
  isSubmitting = false,
}) {
  const [seats, setSeats] = useState("10");
  const [fieldError, setFieldError] = useState("");


  if (!event) return null;
  const seatsAvailable = event.seatsAvailable ?? 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const count = Number(seats);
    if (!Number.isInteger(count) || count < 1) {
      setFieldError("Seats must be a whole number at least 1");
      return;
    }
    setFieldError("");
    await onConfirm(count);
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Add seats">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="rounded-lg border border-line bg-page p-3">
          <p className="text-sm font-semibold text-ink">{event.name}</p>
          <p className="mt-0.5 text-xs text-muted tabular-nums">
            Currently {seatsAvailable} seats available
          </p>
        </div>

        <ErrorMessage message={error} />

        <Input
          label="Seats to add"
          name="seats"
          type="number"
          min="1"
          step="1"
          value={seats}
          onChange={(e) => {
            setSeats(e.target.value);
            if (fieldError) setFieldError("");
          }}
          error={fieldError}
        />

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Adding seats..." : "Add seats"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
