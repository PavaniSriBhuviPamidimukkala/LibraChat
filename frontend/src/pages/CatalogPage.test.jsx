import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CatalogPage from "./CatalogPage";
import { getCatalog } from "../services/catalogService";

vi.mock("../services/catalogService", () => ({
  getCatalog: vi.fn(),
}));

describe("CatalogPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCatalog.mockResolvedValue([
      { id: "book-1", kind: "Book", title: "Algorithms", author: "A. Author", availability: true },
      { id: "resource-1", kind: "Resource", title: "Course Guide", type: "guide" },
    ]);
  });

  it("shows catalog items and submits filters", async () => {
    render(<CatalogPage />);

    expect(await screen.findByText("Algorithms")).toBeInTheDocument();
    expect(screen.getByText("Course Guide")).toBeInTheDocument();
    getCatalog.mockClear();

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "algorithm" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => expect(getCatalog).toHaveBeenCalledWith(
      expect.objectContaining({ title: "algorithm" }),
    ));
  });

  it("shows an empty state when no catalog results match", async () => {
    getCatalog.mockResolvedValue([]);
    render(<CatalogPage />);
    expect(await screen.findByText("No catalog items found")).toBeInTheDocument();
  });

  it("shows a retry action when loading the catalog fails", async () => {
    getCatalog
      .mockRejectedValueOnce(new Error("Catalog is unavailable."))
      .mockResolvedValueOnce([
        { id: "book-1", kind: "Book", title: "Algorithms", author: "A. Author" },
      ]);
    render(<CatalogPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Catalog is unavailable.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Algorithms")).toBeInTheDocument();
  });
});
