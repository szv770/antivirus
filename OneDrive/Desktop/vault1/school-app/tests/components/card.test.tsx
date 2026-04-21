// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Card, CardHeader, CardTitle, CardBody, CardFooter } from "@/components/ui/card";

describe("Card", () => {
  it("renders children", () => {
    render(<Card>Card content</Card>);
    expect(screen.getByText("Card content")).toBeInTheDocument();
  });

  it("has card base class", () => {
    const { container } = render(<Card>x</Card>);
    expect(container.firstChild).toHaveClass("card");
  });

  it("adds card-hover class when hover=true", () => {
    const { container } = render(<Card hover>x</Card>);
    expect(container.firstChild).toHaveClass("card-hover");
  });

  it("renders CardTitle", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>My Title</CardTitle>
        </CardHeader>
      </Card>
    );
    expect(screen.getByText("My Title")).toBeInTheDocument();
  });

  it("renders CardFooter", () => {
    render(
      <Card>
        <CardBody>body</CardBody>
        <CardFooter>footer</CardFooter>
      </Card>
    );
    expect(screen.getByText("footer")).toBeInTheDocument();
  });
});
