import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { BackButton } from "./BackButton";

function LocationProbe() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

describe("BackButton", () => {
  it("navigates to the previous route when clicked", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/", "/history"]} initialIndex={1}>
        <BackButton className="custom" />
        <LocationProbe />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button")).toHaveClass("custom");
    expect(screen.getByTestId("location")).toHaveTextContent("/history");

    await user.click(screen.getByRole("button"));
    expect(screen.getByTestId("location")).toHaveTextContent("/");
  });
});
