import Button from "../../../shared/components/Button.jsx";
import Dialog from "../../../shared/components/Dialog.jsx";
import ErrorMessage from "../../../shared/components/ErrorMessage.jsx";

export default function DeleteEventDialog({
  isOpen,
  event,
  onClose,
  onConfirm,
  error = null,
  isSubmitting = false,
}) {
  if (!event) return null;

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Delete event">
      <div className="space-y-4">
        <ErrorMessage message={error} />

        <p className="text-sm text-ink">
          Are you sure you want to delete{" "}
          <span className="font-semibold">{event.name}</span> ({event.eventCode})?
        </p>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={isSubmitting}>
            {isSubmitting ? "Deleting..." : "Delete event"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
