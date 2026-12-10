import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "./App";
import { useAuth } from "./context/AuthContext";

vi.mock("./context/AuthContext", () => ({
  AuthProvider: ({ children }) => children,
  useAuth: vi.fn(),
}));

describe("AppRoutes browser history", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/");
    useAuth.mockReturnValue({
      user: null,
      loading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    });
  });

  it("supports browser back and forward navigation between public pages", async () => {
    render(<AppRoutes />);

    fireEvent.click(screen.getAllByRole("link", { name: "Sign in" })[0]);
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();

    window.history.back();
    expect(
      await screen.findByRole("heading", { name: "Find academic resources faster." }),
    ).toBeInTheDocument();

    window.history.forward();
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    });
  });
});
