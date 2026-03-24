import { render, screen } from "@testing-library/react";
import OptionTable from "@/components/OptionTable";
import { OptionEntry } from "@/types/analyzer";

const mockOptions: OptionEntry[] = [
  {
    strike: 190,
    expiry: "2026-03-20",
    dte: 4,
    bid: 1.15,
    ask: 1.25,
    mid: 1.20,
    volume: 342,
    open_interest: 1205,
    iv: 26.1,
    delta: -0.285,
    pop: 71.5,
    premium_yield: 0.63,
    annual_yield: 57.5,
    kelly: 0.045,
    score: 72.4,
  },
  {
    strike: 187.5,
    expiry: "2026-03-20",
    dte: 4,
    bid: 0.52,
    ask: 0.58,
    mid: 0.55,
    volume: 189,
    open_interest: 876,
    iv: 25.3,
    delta: -0.182,
    pop: 81.8,
    premium_yield: 0.29,
    annual_yield: 26.7,
    kelly: 0.028,
    score: 61.2,
  },
];

describe("OptionTable", () => {
  it("renders correct number of rows", () => {
    render(<OptionTable options={mockOptions} leg="PUT" />);
    const rows = screen.getAllByRole("row");
    // 1 header + 2 data rows
    expect(rows).toHaveLength(3);
  });

  it("shows PoP column header", () => {
    render(<OptionTable options={mockOptions} leg="PUT" />);
    expect(screen.getByText("PoP")).toBeInTheDocument();
  });

  it("shows empty state when no options", () => {
    render(<OptionTable options={[]} leg="PUT" />);
    expect(screen.getByText("No options match the filter criteria")).toBeInTheDocument();
  });

  it("shows earnings badge when crosses_earnings", () => {
    const opts = [{ ...mockOptions[0], crosses_earnings: true }];
    render(<OptionTable options={opts} leg="PUT" />);
    expect(screen.getByTitle("Expiry crosses earnings date")).toBeInTheDocument();
  });
});
