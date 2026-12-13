import {
  formatCurrency,
  formatDateTime,
  formatStubDate,
  toDateTimeLocalValue,
  toIsoString,
} from "./format.js";

describe("format utils", () => {
  it("formats currency in INR using en-IN locale", () => {
    expect(formatCurrency(1200)).toBe("₹1,200");
    expect(formatCurrency(1499.5)).toBe("₹1,499.5");
  });

  it("extracts stub day and short month", () => {
    const stub = formatStubDate("2026-05-18T14:00:00.000Z");
    expect(stub.day).toBeTruthy();
    expect(stub.month).toBeTruthy();
  });

  it("formats dateTime into a readable string and handles invalid dates", () => {
    expect(formatDateTime("2026-05-18T14:00:00.000Z")).not.toBe("—");
    expect(formatDateTime(null)).toBe("—");
  });

  it("converts between ISO and datetime-local strings in local time", () => {
    const localInput = "2026-08-15T19:30";
    const iso = toIsoString(localInput);
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(toDateTimeLocalValue(iso)).toBe(localInput);
  });
});
