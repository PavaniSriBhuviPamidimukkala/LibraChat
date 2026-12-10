import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "./AuthContext";

const authService = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  registerStudent: vi.fn(),
}));

vi.mock("../services/authService", () => authService);

function AuthState() {
  const { user, loading, sessionError, login, logout } = useAuth();
  return (
    <div>
      <span>{loading ? "loading" : user?.name || "signed out"}</span>
      {sessionError && <p role="alert">{sessionError}</p>}
      <button onClick={() => login({ email: "student@example.edu", password: "pass" })}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("restores the user profile for a saved token", async () => {
    localStorage.setItem("librachat_token", "saved-token");
    authService.getCurrentUser.mockResolvedValue({ name: "Library Student", role: "student" });

    render(<AuthProvider><AuthState /></AuthProvider>);

    expect(await screen.findByText("Library Student")).toBeInTheDocument();
    expect(authService.getCurrentUser).toHaveBeenCalledOnce();
  });

  it("stores the login token and clears state on logout", async () => {
    authService.login.mockResolvedValue({ access_token: "new-token" });
    authService.getCurrentUser.mockResolvedValue({ name: "Library Student", role: "student" });

    render(<AuthProvider><AuthState /></AuthProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(await screen.findByText("Library Student")).toBeInTheDocument();
    await waitFor(() => expect(localStorage.getItem("librachat_token")).toBe("new-token"));

    fireEvent.click(screen.getByRole("button", { name: "Logout" }));
    expect(screen.getByText("signed out")).toBeInTheDocument();
    expect(localStorage.getItem("librachat_token")).toBeNull();
  });

  it("preserves a saved token and surfaces transient profile lookup failures", async () => {
    localStorage.setItem("librachat_token", "saved-token");
    authService.getCurrentUser.mockRejectedValue(new Error("Network Error"));

    render(<AuthProvider><AuthState /></AuthProvider>);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to verify your saved session.",
    );
    expect(localStorage.getItem("librachat_token")).toBe("saved-token");
  });
});
