import { render, screen } from "@testing-library/react";
import RecommendedCard from "@/components/RecommendedCard";
import { OptionEntry } from "@/types/analyzer";

const mockOption: OptionEntry = {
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
};

describe("RecommendedCard", () => {
  it("renders option details", () => {
    render(<RecommendedCard option={mockOption} leg="PUT" currentPrice={192.53} />);
    expect(screen.getByText("$190.00")).toBeInTheDocument();
    expect(screen.getByText("Top Pick")).toBeInTheDocument();
  });

  it("renders PoP value", () => {
    render(<RecommendedCard option={mockOption} leg="PUT" currentPrice={192.53} />);
    expect(screen.getByText("71.5%")).toBeInTheDocument();
  });

  it("shows fallback when no option", () => {
    render(<RecommendedCard option={null} leg="PUT" currentPrice={192.53} />);
    expect(screen.getByText("No options found for this expiry window")).toBeInTheDocument();
  });
});
