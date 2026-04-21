// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Tooltip } from "@/components/ui/tooltip";

describe("Tooltip", () => {
  it("does not show tooltip by default", () => {
    render(
      <Tooltip content="Helpful tip">
        <button>Hover me</button>
      </Tooltip>
    );
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows tooltip on mouseenter after delay=0", async () => {
    render(
      <Tooltip content="Helpful tip" delay={0}>
        <button>Hover me</button>
      </Tooltip>
    );
    await act(async () => {
      fireEvent.mouseEnter(screen.getByText("Hover me").closest("span")!);
      // delay=0 means setTimeout fires immediately
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Helpful tip");
  });

  it("hides tooltip on mouseleave", async () => {
    render(
      <Tooltip content="Tip" delay={0}>
        <button>x</button>
      </Tooltip>
    );
    const wrapper = screen.getByRole("button").closest("span")!;
    await act(async () => {
      fireEvent.mouseEnter(wrapper);
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.mouseLeave(wrapper);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});
