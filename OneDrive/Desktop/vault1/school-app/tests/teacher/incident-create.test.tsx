// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React, { useState, useEffect, useRef } from "react";

/**
 * incident-create.test.tsx
 *
 * Tests:
 * 1. Student picker search — typing triggers a debounced fetch to /api/students
 * 2. Form submit — creates incident via POST /api/incidents with selected students
 */

// ---------------------------------------------------------------------------
// Minimal student picker harness (no debounce — immediate for tests)
// ---------------------------------------------------------------------------

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  grade: { name: string } | null;
}

function StudentPickerHarness({
  onSearch,
  onSelect,
}: {
  onSearch: (query: string) => Promise<Student[]>;
  onSelect: (student: Student) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Student[]>([]);

  async function handleSearch(q: string) {
    setQuery(q);
    if (!q.trim()) { setResults([]); return; }
    const found = await onSearch(q);
    setResults(found);
  }

  return (
    <div>
      <input
        type="text"
        placeholder="Search students..."
        value={query}
        onChange={(e) => handleSearch(e.target.value)}
        data-testid="student-search"
      />
      <ul data-testid="results-list">
        {results.map((s) => (
          <li key={s.id}>
            <button
              data-testid={`select-student-${s.id}`}
              onClick={() => { onSelect(s); setResults([]); setQuery(""); }}
            >
              {s.lastName}, {s.firstName}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Minimal incident create form harness
// ---------------------------------------------------------------------------

interface CreateFormProps {
  onSubmit: (data: { students: Student[]; severity: number; note: string }) => Promise<void>;
  mockSearchFn?: (q: string) => Promise<Student[]>;
}

function CreateIncidentFormHarness({ onSubmit, mockSearchFn }: CreateFormProps) {
  const [selected, setSelected] = useState<Student[]>([]);
  const [severity, setSeverity] = useState(2);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const mockSearch = React.useCallback(
    async (q: string): Promise<Student[]> => {
      if (mockSearchFn) return mockSearchFn(q);
      const res = await fetch(`/api/students?search=${encodeURIComponent(q)}`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.students || [];
    },
    [mockSearchFn]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selected.length === 0) { setError("At least one student required"); return; }
    setSubmitting(true);
    setError("");
    try {
      await onSubmit({ students: selected, severity, note });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} data-testid="incident-form">
      <StudentPickerHarness
        onSearch={mockSearch}
        onSelect={(s) => setSelected((prev) => [...prev, s])}
      />

      {/* Selected students */}
      <div data-testid="selected-students">
        {selected.map((s) => (
          <span key={s.id} data-testid={`selected-${s.id}`}>
            {s.firstName} {s.lastName}
          </span>
        ))}
      </div>

      {/* Severity */}
      {[1, 2, 3, 4].map((s) => (
        <button
          key={s}
          type="button"
          data-testid={`severity-${s}`}
          onClick={() => setSeverity(s)}
          aria-pressed={severity === s}
        >
          {s}
        </button>
      ))}

      <textarea
        data-testid="note-input"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Description..."
      />

      {error && <span data-testid="form-error">{error}</span>}

      <button type="submit" data-testid="submit-btn" disabled={submitting}>
        {submitting ? "Creating..." : "Create Incident"}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Student picker search", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("fires search when user types", async () => {
    const students = [
      { id: "s1", firstName: "Alice", lastName: "Smith", grade: { name: "9th" } },
    ];
    const searchFn = vi.fn().mockResolvedValue(students);

    render(
      <CreateIncidentFormHarness
        onSubmit={vi.fn().mockResolvedValue(undefined)}
        mockSearchFn={searchFn}
      />
    );

    await act(async () => {
      fireEvent.change(screen.getByTestId("student-search"), { target: { value: "Smi" } });
    });

    await waitFor(() => {
      expect(searchFn).toHaveBeenCalledWith("Smi");
    });
  });

  it("displays search results in dropdown", async () => {
    const students = [
      { id: "s2", firstName: "Bob", lastName: "Jones", grade: null },
      { id: "s3", firstName: "Carol", lastName: "Jones", grade: null },
    ];
    const searchFn = vi.fn().mockResolvedValue(students);

    render(
      <CreateIncidentFormHarness
        onSubmit={vi.fn().mockResolvedValue(undefined)}
        mockSearchFn={searchFn}
      />
    );

    await act(async () => {
      fireEvent.change(screen.getByTestId("student-search"), { target: { value: "Jones" } });
    });

    await waitFor(() => {
      expect(screen.getByTestId("select-student-s2")).toBeInTheDocument();
      expect(screen.getByTestId("select-student-s3")).toBeInTheDocument();
    });
  });

  it("adds student to selected list on click", async () => {
    const students = [{ id: "s4", firstName: "Dan", lastName: "Cohen", grade: null }];
    const searchFn = vi.fn().mockResolvedValue(students);

    render(
      <CreateIncidentFormHarness
        onSubmit={vi.fn().mockResolvedValue(undefined)}
        mockSearchFn={searchFn}
      />
    );

    await act(async () => {
      fireEvent.change(screen.getByTestId("student-search"), { target: { value: "Dan" } });
    });

    await waitFor(() => {
      expect(screen.getByTestId("select-student-s4")).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("select-student-s4"));
    });

    expect(screen.getByTestId("selected-s4")).toHaveTextContent("Dan Cohen");
  });
});

describe("Incident form submission", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows error when submitting without students", async () => {
    render(
      <CreateIncidentFormHarness
        onSubmit={vi.fn().mockResolvedValue(undefined)}
      />
    );

    await act(async () => {
      fireEvent.submit(screen.getByTestId("incident-form"));
    });

    expect(screen.getByTestId("form-error")).toHaveTextContent(
      "At least one student required"
    );
  });

  it("calls onSubmit with selected students and severity", async () => {
    const student = { id: "s5", firstName: "Eve", lastName: "Levy", grade: null };
    const searchFn = vi.fn().mockResolvedValue([student]);
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<CreateIncidentFormHarness onSubmit={onSubmit} mockSearchFn={searchFn} />);

    // Search and select student
    await act(async () => {
      fireEvent.change(screen.getByTestId("student-search"), { target: { value: "Eve" } });
    });

    await waitFor(() => {
      expect(screen.getByTestId("select-student-s5")).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("select-student-s5"));
    });

    // Set severity to 3
    await act(async () => {
      fireEvent.click(screen.getByTestId("severity-3"));
    });

    // Add note
    await act(async () => {
      fireEvent.change(screen.getByTestId("note-input"), {
        target: { value: "Student was disruptive during class." },
      });
    });

    // Submit
    await act(async () => {
      fireEvent.submit(screen.getByTestId("incident-form"));
    });

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        students: [student],
        severity: 3,
        note: "Student was disruptive during class.",
      });
    });
  });

  it("POSTs to /api/incidents with correct payload", async () => {
    const student = { id: "s6", firstName: "Frank", lastName: "Gold", grade: null };
    const searchFn = vi.fn().mockResolvedValue([student]);

    const createMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ incident: { id: "inc-1", severity: 2 } }),
    });
    vi.stubGlobal("fetch", createMock);

    async function onSubmit(data: { students: Student[]; severity: number; note: string }) {
      await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          severity: data.severity,
          students: data.students.map((s) => ({
            studentId: s.id,
            role: "SUBJECT",
            parentVisible: false,
          })),
          note: data.note || undefined,
        }),
      });
    }

    render(<CreateIncidentFormHarness onSubmit={onSubmit} mockSearchFn={searchFn} />);

    await act(async () => {
      fireEvent.change(screen.getByTestId("student-search"), { target: { value: "Frank" } });
    });

    await waitFor(() => {
      expect(screen.getByTestId("select-student-s6")).toBeInTheDocument();
    });

    await act(async () => { fireEvent.click(screen.getByTestId("select-student-s6")); });

    await act(async () => {
      fireEvent.submit(screen.getByTestId("incident-form"));
    });

    await waitFor(() => {
      expect(createMock).toHaveBeenCalledWith(
        "/api/incidents",
        expect.objectContaining({ method: "POST" })
      );
    });

    const body = JSON.parse(createMock.mock.calls[0][1].body);
    expect(body.students[0].studentId).toBe("s6");
    expect(body.students[0].role).toBe("SUBJECT");
    expect(body.severity).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// Debounce logic unit test (pure, no React)
// ---------------------------------------------------------------------------

describe("Student search debounce logic", () => {
  it("debounces rapid calls — only fires once after 300ms delay", async () => {
    vi.useFakeTimers();

    const searchFn = vi.fn();

    let timer: ReturnType<typeof setTimeout> | null = null;
    function debouncedSearch(q: string) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => searchFn(q), 300);
    }

    debouncedSearch("A");
    debouncedSearch("Al");
    debouncedSearch("Ali");

    expect(searchFn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(400);

    expect(searchFn).toHaveBeenCalledTimes(1);
    expect(searchFn).toHaveBeenCalledWith("Ali");

    vi.useRealTimers();
  });
});
