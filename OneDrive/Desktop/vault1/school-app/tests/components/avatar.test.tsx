// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Avatar } from "@/components/ui/avatar";

describe("Avatar", () => {
  it("renders initials from name", () => {
    render(<Avatar name="John Smith" />);
    expect(screen.getByText("JS")).toBeInTheDocument();
  });

  it("renders single initial for one-word name", () => {
    render(<Avatar name="Alice" />);
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("renders img when src provided", () => {
    render(<Avatar name="Jane" src="https://example.com/photo.jpg" alt="Jane" />);
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("src", "https://example.com/photo.jpg");
  });

  it("applies sm size class", () => {
    const { container } = render(<Avatar name="A B" size="sm" />);
    expect(container.firstChild).toHaveClass("w-8");
  });

  it("applies lg size class", () => {
    const { container } = render(<Avatar name="A B" size="lg" />);
    expect(container.firstChild).toHaveClass("w-12");
  });

  it("shows ? when no name provided", () => {
    render(<Avatar />);
    expect(screen.getByText("?")).toBeInTheDocument();
  });
});
