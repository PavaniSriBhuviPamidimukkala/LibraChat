import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChatPage from "./ChatPage";
import { askLibrary, getChatHistory } from "../services/chatService";

vi.mock("../services/chatService", () => ({
  askLibrary: vi.fn(),
  getChatHistory: vi.fn(),
}));

describe("ChatPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getChatHistory.mockResolvedValue([]);
    askLibrary.mockResolvedValue({
      answer: "The guide covers library research.",
      sources: [{ title: "Research Guide", type: "guide", chunk: "Library research basics." }],
    });
  });

  it("sends a question and displays the cited answer", async () => {
    render(<ChatPage />);
    await screen.findByText("Start a library question");

    fireEvent.change(screen.getByLabelText("Your question"), {
      target: { value: "What does the guide cover?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText("The guide covers library research.")).toBeInTheDocument();
    expect(screen.getByText("Research Guide · guide")).toBeInTheDocument();
    await waitFor(() => expect(askLibrary).toHaveBeenCalledWith(
      "What does the guide cover?",
      expect.objectContaining({ department: "", semester: "", resourceType: "" }),
    ));
  });
});
