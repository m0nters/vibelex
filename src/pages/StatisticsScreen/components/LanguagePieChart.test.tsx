import { render, screen } from "@testing-library/react";
import type { LanguageData } from "@/types";
import { LanguagePieChart } from "./LanguagePieChart";

const data: LanguageData[] = [
  { code: "en", name: "English", value: 3, percentage: "60.0" },
  { code: "vi", name: "Vietnamese", value: 2, percentage: "40.0" },
];

describe("LanguagePieChart", () => {
  it("renders a legend with language counts and percentages", () => {
    render(<LanguagePieChart data={data} />);

    expect(screen.getByText("English")).toBeInTheDocument();
    expect(screen.getByText("Vietnamese")).toBeInTheDocument();
    expect(screen.getByTitle("English: 60.0%")).toBeInTheDocument();
    expect(screen.getByTitle("Vietnamese: 40.0%")).toBeInTheDocument();
  });

  it("renders safely when there are no languages", () => {
    const { container } = render(<LanguagePieChart data={[]} />);

    expect(container.firstElementChild).toBeInTheDocument();
    expect(container.querySelectorAll("[title]")).toHaveLength(0);
  });
});
