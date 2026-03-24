import { render, screen } from "@testing-library/react";
import TopCards from "@/components/TopCards";

describe("TopCards", () => {
  it("renders all four metric cards", () => {
    render(
      <TopCards ivRank={42.3} atmIv={24.8} support={187.5} resistance={198.25} />,
    );
    expect(screen.getByText("42.3%")).toBeInTheDocument();
    expect(screen.getByText("24.8%")).toBeInTheDocument();
    expect(screen.getByText("$187.50")).toBeInTheDocument();
    expect(screen.getByText("$198.25")).toBeInTheDocument();
  });

  it("renders IV Rank label", () => {
    render(
      <TopCards ivRank={60} atmIv={20} support={100} resistance={110} />,
    );
    expect(screen.getByText("HV Rank")).toBeInTheDocument();
  });
});
