import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EventFilters from "./EventFilters.jsx";

describe("EventFilters", () => {
  it("submits filled filter values and resets on Clear filters", async () => {
    const user = userEvent.setup();
    const onSearch = jest.fn();
    const onClear = jest.fn();

    render(<EventFilters onSearch={onSearch} onClear={onClear} />);

    await user.type(screen.getByLabelText("Name"), "Indie");
    await user.selectOptions(screen.getByLabelText("Category"), "concert");
    await user.type(screen.getByLabelText("Max price (₹)"), "2000");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(onSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Indie",
        category: "concert",
        maxPrice: "2000",
      })
    );

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Category")).toHaveValue("");
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
