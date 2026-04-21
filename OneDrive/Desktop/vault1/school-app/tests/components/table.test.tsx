// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Table, TableHead, TableBody, TableRow, TableHeader, TableCell } from "@/components/ui/table";

describe("Table", () => {
  function SimpleTable() {
    return (
      <Table>
        <TableHead>
          <TableRow>
            <TableHeader>Name</TableHeader>
            <TableHeader>Grade</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>Alice</TableCell>
            <TableCell>A</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
  }

  it("renders headers", () => {
    render(<SimpleTable />);
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Grade")).toBeInTheDocument();
  });

  it("renders cell data", () => {
    render(<SimpleTable />);
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("renders a table element", () => {
    const { container } = render(<SimpleTable />);
    expect(container.querySelector("table")).toBeInTheDocument();
  });

  it("applies tbl class to table", () => {
    const { container } = render(<SimpleTable />);
    expect(container.querySelector("table")).toHaveClass("tbl");
  });
});
