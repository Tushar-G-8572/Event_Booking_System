import { useState } from "react";
import Button from "../../../shared/components/Button.jsx";
import Dialog from "../../../shared/components/Dialog.jsx";
import ErrorMessage from "../../../shared/components/ErrorMessage.jsx";
import Input from "../../../shared/components/Input.jsx";
import Select from "../../../shared/components/Select.jsx";
import { toDateTimeLocalValue, toIsoString } from "../../../shared/utils/format.js";
import { EVENT_CATEGORIES } from "../categories.js";

const buildInitialValues = (initialEvent) => {
  if (!initialEvent) {
    return {
      eventCode: "",
      name: "",
      venue: "",
      category: "concert",
      dateTime: "",
      ticketPrice: "",
      totalSeats: "",
    };
  }
  return {
    eventCode: initialEvent.eventCode || "",
    name: initialEvent.name || "",
    venue: initialEvent.venue || "",
    category: initialEvent.category || "concert",
    dateTime: toDateTimeLocalValue(initialEvent.dateTime),
    ticketPrice: String(initialEvent.ticketPrice ?? ""),
    totalSeats: "",
  };
};

export default function EventFormDialog({
  isOpen,
  onClose,
  onSubmit,
  initialEvent = null,
  error = null,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialEvent);
  const [values, setValues] = useState(() => buildInitialValues(initialEvent));
  const [fieldErrors, setFieldErrors] = useState({});


  const setField = (key) => (event) => {
    setValues((prev) => ({ ...prev, [key]: event.target.value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const validate = () => {
    const errors = {};
    if (!values.eventCode.trim()) errors.eventCode = "Event code is required";
    if (!values.name.trim()) errors.name = "Name is required";
    if (!values.venue.trim()) errors.venue = "Venue is required";
    if (!values.category) errors.category = "Category is required";
    if (!values.dateTime) errors.dateTime = "Date and time is required";

    const price = Number(values.ticketPrice);
    if (values.ticketPrice === "" || !Number.isFinite(price) || price < 0) {
      errors.ticketPrice = "Ticket price must be 0 or more";
    }

    if (!isEditing) {
      const seats = Number(values.totalSeats);
      if (!Number.isInteger(seats) || seats < 1) {
        errors.totalSeats = "Total seats must be a whole number at least 1";
      }
    }
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      eventCode: values.eventCode.trim(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category,
      dateTime: toIsoString(values.dateTime),
      ticketPrice: Number(values.ticketPrice),
    };
    if (!isEditing) {
      payload.seatsAvailable = Number(values.totalSeats);
    }

    await onSubmit(payload);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit event" : "Add event"}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <ErrorMessage message={error} />

        <Input
          label="Event code"
          name="eventCode"
          placeholder="EVT-104"
          value={values.eventCode}
          onChange={setField("eventCode")}
          error={fieldErrors.eventCode}
        />
        <Input
          label="Name"
          name="name"
          placeholder="Enter event name"
          value={values.name}
          onChange={setField("name")}
          error={fieldErrors.name}
        />
        <Input
          label="Venue"
          name="venue"
          placeholder="Enter venue name"
          value={values.venue}
          onChange={setField("venue")}
          error={fieldErrors.venue}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            label="Category"
            name="category"
            placeholder=""
            options={EVENT_CATEGORIES}
            value={values.category}
            onChange={setField("category")}
            error={fieldErrors.category}
          />
          <Input
            label="Date and time"
            name="dateTime"
            type="datetime-local"
            value={values.dateTime}
            onChange={setField("dateTime")}
            error={fieldErrors.dateTime}
          />
        </div>

        <div className={`grid grid-cols-1 gap-3 ${isEditing ? "" : "sm:grid-cols-2"}`}>
          <Input
            label="Ticket price (₹)"
            name="ticketPrice"
            type="number"
            min="0"
            step="any"
            value={values.ticketPrice}
            onChange={setField("ticketPrice")}
            error={fieldErrors.ticketPrice}
          />
          {!isEditing ? (
            <Input
              label="Total seats"
              name="totalSeats"
              type="number"
              min="1"
              step="1"
              value={values.totalSeats}
              onChange={setField("totalSeats")}
              error={fieldErrors.totalSeats}
            />
          ) : null}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? isEditing
                ? "Saving..."
                : "Adding..."
              : isEditing
                ? "Save changes"
                : "Add event"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
