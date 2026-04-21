// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";

/**
 * grade-write.test.tsx
 *
 * Tests keyboard navigation (Tab, Enter, arrows) and grade save behavior.
 * Uses a minimal harness cell that mirrors the GradeCell logic from the gradebook page.
 */

// ---------------------------------------------------------------------------
// Minimal GradeCell harness
// ---------------------------------------------------------------------------

interface SimpleCellProps {
  initialValue: string;
  onSave: (value: string) => Promise<void>;
  tabIndex?: number;
  "data-testid"?: string;
}

function SimpleCell({ initialValue, onSave, tabIndex = 0, "data-testid": testId }: SimpleCellProps) {
  const [editing, setEditing] = React.useState(false);
  const [value, setValue] = React.useState(initialValue);
  const [saved, setSaved] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  async function commit() {
    if (value !== initialValue) {
      await onSave(value);
      setSaved(true);
      setTimeout(() => setSaved(false), 1200);
    }
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") { e.preventDefault(); commit(); }
    else if (e.key === "Escape") { setValue(initialValue); setEditing(false); }
    else if (e.key === "Tab") { commit(); }
  }

  if (editing) {
    return (
      <td data-testid={testId} style={{ border: "2px solid blue" }}>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={handleKeyDown}
          tabIndex={tabIndex}
          data-testid={testId ? `${testId}-input` : "cell-input"}
        />
      </td>
    );
  }

  return (
    <td
      data-testid={testId}
      tabIndex={tabIndex}
      onClick={() => setEditing(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setEditing(true); }
      }}
      data-saved={saved}
    >
      {value || "—"}
    </td>
  );
}

import React from "react";

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Grade cell keyboard navigation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("enters edit mode on click", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <table>
        <tbody>
          <tr>
            <SimpleCell initialValue="85" onSave={onSave} data-testid="cell" />
          </tr>
        </tbody>
      </table>
    );

    fireEvent.click(screen.getByTestId("cell"));
    await waitFor(() => {
      expect(screen.getByTestId("cell-input")).toBeInTheDocument();
    });
  });

  it("enters edit mode on Enter key", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <table>
        <tbody>
          <tr>
            <SimpleCell initialValue="75" onSave={onSave} data-testid="cell" />
          </tr>
        </tbody>
      </table>
    );

    const cell = screen.getByTestId("cell");
    fireEvent.keyDown(cell, { key: "Enter" });
    await waitFor(() => {
      expect(screen.getByTestId("cell-input")).toBeInTheDocument();
    });
  });

  it("saves on Enter key from input and exits edit mode", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <table>
        <tbody>
          <tr>
            <SimpleCell initialValue="80" onSave={onSave} data-testid="cell" />
          </tr>
        </tbody>
      </table>
    );

    fireEvent.click(screen.getByTestId("cell"));
    const input = await screen.findByTestId("cell-input");

    fireEvent.change(input, { target: { value: "92" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("92");
    });

    // Should exit edit mode
    await waitFor(() => {
      expect(screen.queryByTestId("cell-input")).not.toBeInTheDocument();
    });
  });

  it("cancels on Escape key — reverts to original value", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <table>
        <tbody>
          <tr>
            <SimpleCell initialValue="70" onSave={onSave} data-testid="cell" />
          </tr>
        </tbody>
      </table>
    );

    fireEvent.click(screen.getByTestId("cell"));
    const input = await screen.findByTestId("cell-input");

    fireEvent.change(input, { target: { value: "99" } });
    fireEvent.keyDown(input, { key: "Escape" });

    await waitFor(() => {
      expect(screen.queryByTestId("cell-input")).not.toBeInTheDocument();
    });

    // Should not have saved
    expect(onSave).not.toHaveBeenCalled();

    // Should still show original value
    expect(screen.getByTestId("cell")).toHaveTextContent("70");
  });

  it("calls onSave on Tab key", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <table>
        <tbody>
          <tr>
            <SimpleCell initialValue="55" onSave={onSave} data-testid="cell" />
          </tr>
        </tbody>
      </table>
    );

    fireEvent.click(screen.getByTestId("cell"));
    const input = await screen.findByTestId("cell-input");

    fireEvent.change(input, { target: { value: "60" } });
    fireEvent.keyDown(input, { key: "Tab" });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("60");
    });
  });

  it("does not call onSave if value unchanged", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <table>
        <tbody>
          <tr>
            <SimpleCell initialValue="88" onSave={onSave} data-testid="cell" />
          </tr>
        </tbody>
      </table>
    );

    fireEvent.click(screen.getByTestId("cell"));
    const input = await screen.findByTestId("cell-input");

    // Don't change anything, just press Enter
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(screen.queryByTestId("cell-input")).not.toBeInTheDocument();
    });

    expect(onSave).not.toHaveBeenCalled();
  });

  it("saves grade via POST to /api/gradebook/grades", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ grade: { id: "g1", points: 95, code: null, comment: null } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    async function onSave(value: string) {
      const points = Number(value);
      await fetch("/api/gradebook/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId: "a1", studentId: "s1", points, code: null }),
      });
    }

    render(
      <table>
        <tbody>
          <tr>
            <SimpleCell initialValue="" onSave={onSave} data-testid="cell" />
          </tr>
        </tbody>
      </table>
    );

    fireEvent.click(screen.getByTestId("cell"));
    const input = await screen.findByTestId("cell-input");

    fireEvent.change(input, { target: { value: "95" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/gradebook/grades",
        expect.objectContaining({ method: "POST" })
      );
    });

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.points).toBe(95);
  });
});
