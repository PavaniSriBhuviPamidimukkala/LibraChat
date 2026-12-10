import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminPage from "./AdminPage";
import { uploadResource } from "../services/adminService";

vi.mock("../services/adminService", () => ({
  createResource: vi.fn(),
  deleteResource: vi.fn(),
  getResources: vi.fn(),
  updateResource: vi.fn(),
  uploadResource: vi.fn(),
}));

vi.mock("../services/bookService", () => ({
  createBook: vi.fn(),
  deleteBook: vi.fn(),
  getBooks: vi.fn(),
  updateBook: vi.fn(),
}));

describe("AdminPage PDF upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    uploadResource.mockResolvedValue({ title: "Test Guide", type: "guide" });
  });

  it("rejects a non-PDF file before sending a request", () => {
    render(<AdminPage />);
    const file = new File(["not pdf"], "notes.txt", { type: "text/plain" });
    fireEvent.change(screen.getByLabelText(/PDF file/), { target: { files: [file] } });

    expect(screen.getByRole("alert")).toHaveTextContent("Only PDF files are supported.");
    expect(uploadResource).not.toHaveBeenCalled();
  });

  it("uploads a PDF with the entered metadata", async () => {
    render(<AdminPage />);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Test Guide" } });
    fireEvent.change(screen.getByLabelText("Department"), { target: { value: "CS" } });
    fireEvent.change(screen.getByLabelText("Semester"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(/PDF file/), {
      target: { files: [new File(["%PDF-1.4"], "guide.pdf", { type: "application/pdf" })] },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Upload and index" }).closest("form"));

    expect(await screen.findByText("PDF uploaded and indexed.")).toBeInTheDocument();
    await waitFor(() => expect(uploadResource).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Test Guide",
        department: "CS",
        semester: "1",
        type: "guide",
        file: expect.any(File),
      }),
    ));
  });
});
