// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "@/components/ui/badge";

describe("Badge", () => {
  it("renders children", () => {
    render(<Badge>Present</Badge>);
    expect(screen.getByText("Present")).toBeInTheDocument();
  });

  it("applies present variant class", () => {
    const { container } = render(<Badge variant="present">Present</Badge>);
    expect(container.firstChild).toHaveClass("badge-present");
  });

  it("applies absent variant class", () => {
    const { container } = render(<Badge variant="absent">Absent</Badge>);
    expect(container.firstChild).toHaveClass("badge-absent");
  });

  it("applies late variant class", () => {
    const { container } = render(<Badge variant="late">Late</Badge>);
    expect(container.firstChild).toHaveClass("badge-late");
  });

  it("applies excused variant class", () => {
    const { container } = render(<Badge variant="excused">Excused</Badge>);
    expect(container.firstChild).toHaveClass("badge-excused");
  });

  it("uses chip as base class", () => {
    const { container } = render(<Badge>Default</Badge>);
    expect(container.firstChild).toHaveClass("chip");
  });
});
