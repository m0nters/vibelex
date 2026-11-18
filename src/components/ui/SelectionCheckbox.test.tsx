import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SelectionCheckbox } from "./SelectionCheckbox";

describe("SelectionCheckbox", () => {
  it("renders the selected state, check icon, size, and title", () => {
    render(
      <SelectionCheckbox
        isSelected
        size="sm"
        title="Select item"
        className="extra"
      />,
    );

    const checkbox = screen.getByTitle("Select item");
    expect(checkbox).toHaveClass("h-4", "w-4", "border-indigo-500", "extra");
    expect(checkbox.querySelector("svg")).toBeInTheDocument();
  });

  it("renders the unselected state without a check icon", () => {
    render(<SelectionCheckbox isSelected={false} />);

    const checkbox = document.querySelector("div.flex.cursor-pointer")!;
    expect(checkbox).toHaveClass("h-5", "w-5", "bg-white");
    expect(checkbox.querySelector("svg")).not.toBeInTheDocument();
  });

  it("forwards click events", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<SelectionCheckbox isSelected={false} onClick={onClick} />);

    await user.click(document.querySelector("div.flex.cursor-pointer")!);
    expect(onClick).toHaveBeenCalledOnce();
  });
});
