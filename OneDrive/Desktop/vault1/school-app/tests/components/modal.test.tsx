// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Modal } from "@/components/ui/modal";

describe("Modal", () => {
  it("does not render when open=false", () => {
    render(<Modal open={false} onClose={vi.fn()} title="Test">Content</Modal>);
    expect(screen.queryByText("Content")).not.toBeInTheDocument();
  });

  it("renders content when open=true", () => {
    render(<Modal open onClose={vi.fn()} title="Test">Content</Modal>);
    expect(screen.getByText("Content")).toBeInTheDocument();
  });

  it("renders title", () => {
    render(<Modal open onClose={vi.fn()} title="My Modal">x</Modal>);
    expect(screen.getByText("My Modal")).toBeInTheDocument();
  });

  it("calls onClose when close button clicked", () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} title="Test">x</Modal>);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape is pressed", () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} title="Test">x</Modal>);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders footer content", () => {
    render(
      <Modal open onClose={vi.fn()} footer={<button>Save</button>}>x</Modal>
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("has role=dialog", () => {
    render(<Modal open onClose={vi.fn()} title="T">x</Modal>);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
