import { useEffect, useRef, useState } from "react";
import Button from "../../../shared/components/Button.jsx";
import Input from "../../../shared/components/Input.jsx";
import Select from "../../../shared/components/Select.jsx";
import { EVENT_CATEGORIES } from "../categories.js";

const EMPTY_FILTERS = {
  name: "",
  venue: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
};

export default function EventFilters({ onSearch, onClear, isLoading = false }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const isInitialRender = useRef(true);

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;
      return;
    }
    const hasTextFilter = Boolean(filters.name.trim() || filters.venue.trim());
    if (!hasTextFilter) return;
    const timeoutId = window.setTimeout(() => onSearch(filters), 350);
    return () => window.clearTimeout(timeoutId);
  }, [filters, onSearch]);

  const updateField = (field) => (event) => {
    setFilters((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch(filters);
  };

  const handleClear = () => {
    setFilters(EMPTY_FILTERS);
    onClear();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-line bg-surface p-4 sm:p-5"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Input
          label="Name"
          name="name"
          placeholder="Search event name"
          value={filters.name}
          onChange={updateField("name")}
        />
        <Input
          label="Venue"
          name="venue"
          placeholder="City or venue"
          value={filters.venue}
          onChange={updateField("venue")}
        />
        <Select
          label="Category"
          name="category"
          placeholder="All categories"
          options={EVENT_CATEGORIES}
          value={filters.category}
          onChange={updateField("category")}
        />
        <Input
          label="Date from"
          name="dateFrom"
          type="date"
          value={filters.dateFrom}
          onChange={updateField("dateFrom")}
        />
        <Input
          label="Date to"
          name="dateTo"
          type="date"
          value={filters.dateTo}
          onChange={updateField("dateTo")}
        />
        <Input
          label="Min price (₹)"
          name="minPrice"
          type="number"
          min="0"
          placeholder="0"
          value={filters.minPrice}
          onChange={updateField("minPrice")}
        />
        <Input
          label="Max price (₹)"
          name="maxPrice"
          type="number"
          min="0"
          placeholder="5000"
          value={filters.maxPrice}
          onChange={updateField("maxPrice")}
        />
        <div className="col-span-2 flex flex-wrap items-end gap-2 lg:col-span-1">
          <Button type="submit" disabled={isLoading}>
            Search
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={isLoading}
            onClick={handleClear}
          >
            Clear filters
          </Button>
        </div>
      </div>
    </form>
  );
}
