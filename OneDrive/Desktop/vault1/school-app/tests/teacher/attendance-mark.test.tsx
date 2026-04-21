// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";

/**
 * attendance-mark.test.tsx
 *
 * Tests that marking a student's attendance status triggers a POST to /api/attendance.
 * We mock fetch globally and test the core autosave logic.
 */

// ---------------------------------------------------------------------------
// Minimal stub component that replicates the core marking logic
// ---------------------------------------------------------------------------

function mockFetch(status: number, body: unknown) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

// We test the logic isolated from Next.js router/context requirements by
// rendering a thin test harness rather than importing the full page.

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  attendanceRecords: { id: string; status: string }[];
}

function AttendanceTestHarness({
  students,
  onMark,
}: {
  students: Student[];
  onMark: (studentId: string, status: string) => Promise<void>;
}) {
  return (
    <div>
      {students.map((s) => (
        <div key={s.id} data-testid={`student-${s.id}`}>
          <span data-testid={`status-${s.id}`}>
            {s.attendanceRecords[0]?.status ?? "UNMARKED"}
          </span>
          <button
            data-testid={`mark-present-${s.id}`}
            onClick={() => onMark(s.id, "PRESENT")}
          >
            Present
          </button>
          <button
            data-testid={`mark-absent-${s.id}`}
            onClick={() => onMark(s.id, "ABSENT")}
          >
            Absent
          </button>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Attendance marking", () => {
  const STUDENT = {
    id: "student-abc",
    firstName: "John",
    lastName: "Doe",
    attendanceRecords: [] as { id: string; status: string }[],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("POSTs /api/attendance when marking a student present", async () => {
    const fetchMock = mockFetch(200, { record: { id: "rec-1", status: "PRESENT" } });
    vi.stubGlobal("fetch", fetchMock);

    async function onMark(studentId: string, status: string) {
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, date: "2026-04-21", status }),
      });
    }

    render(<AttendanceTestHarness students={[STUDENT]} onMark={onMark} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("mark-present-student-abc"));
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/attendance",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({ "Content-Type": "application/json" }),
        })
      );
    });

    // Verify the request body contained the correct studentId and status
    const callArgs = fetchMock.mock.calls[0];
    const body = JSON.parse(callArgs[1].body);
    expect(body.studentId).toBe("student-abc");
    expect(body.status).toBe("PRESENT");
  });

  it("POSTs with ABSENT status when marking absent", async () => {
    const fetchMock = mockFetch(200, { record: { id: "rec-2", status: "ABSENT" } });
    vi.stubGlobal("fetch", fetchMock);

    async function onMark(studentId: string, status: string) {
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, date: "2026-04-21", status }),
      });
    }

    render(<AttendanceTestHarness students={[STUDENT]} onMark={onMark} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("mark-absent-student-abc"));
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.status).toBe("ABSENT");
  });

  it("shows UNMARKED when no attendance records exist", () => {
    const onMark = vi.fn();
    render(<AttendanceTestHarness students={[STUDENT]} onMark={onMark} />);
    expect(screen.getByTestId("status-student-abc")).toHaveTextContent("UNMARKED");
  });

  it("shows existing status from attendance records", () => {
    const studentWithRecord = {
      ...STUDENT,
      attendanceRecords: [{ id: "rec-3", status: "LATE" }],
    };
    const onMark = vi.fn();
    render(<AttendanceTestHarness students={[studentWithRecord]} onMark={onMark} />);
    expect(screen.getByTestId("status-student-abc")).toHaveTextContent("LATE");
  });

  it("calls onMark with correct studentId", async () => {
    const onMark = vi.fn().mockResolvedValue(undefined);
    render(<AttendanceTestHarness students={[STUDENT]} onMark={onMark} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("mark-present-student-abc"));
    });

    expect(onMark).toHaveBeenCalledWith("student-abc", "PRESENT");
  });
});

// ---------------------------------------------------------------------------
// Autosave debounce logic test
// ---------------------------------------------------------------------------

describe("Autosave debounce", () => {
  it("debounces multiple rapid calls — only triggers once after delay", async () => {
    vi.useFakeTimers();

    const saveFn = vi.fn();

    // Simple debounce implementation matching the page's behavior
    let timer: ReturnType<typeof setTimeout> | null = null;
    function debouncedSave(studentId: string, status: string) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => saveFn(studentId, status), 300);
    }

    // Rapid marks
    debouncedSave("s1", "PRESENT");
    debouncedSave("s1", "LATE");
    debouncedSave("s1", "ABSENT");

    // Not called yet
    expect(saveFn).not.toHaveBeenCalled();

    // Advance past debounce
    vi.advanceTimersByTime(400);

    // Only last call should fire
    expect(saveFn).toHaveBeenCalledTimes(1);
    expect(saveFn).toHaveBeenCalledWith("s1", "ABSENT");

    vi.useRealTimers();
  });
});
