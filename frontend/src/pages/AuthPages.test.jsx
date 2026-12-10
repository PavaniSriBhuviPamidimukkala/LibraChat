import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";

const authActions = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => authActions,
}));

function renderAuthPage(path, page) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={page === "login" ? <LoginPage /> : <RegisterPage />} />
        <Route path="/register" element={page === "register" ? <RegisterPage /> : <LoginPage />} />
        <Route path="/chat" element={<p>Chat page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("authentication pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authActions.login.mockResolvedValue(undefined);
    authActions.register.mockResolvedValue(undefined);
  });

  it("submits login credentials and navigates to chat", async () => {
    renderAuthPage("/login", "login");
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "student@example.edu" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "a-secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Chat page")).toBeInTheDocument();
    expect(authActions.login).toHaveBeenCalledWith({
      email: "student@example.edu",
      password: "a-secure-password",
    });
  });

  it("submits registration data before logging in", async () => {
    renderAuthPage("/register", "register");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Library Student" } });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "student@example.edu" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "a-secure-password" },
    });
    fireEvent.change(screen.getByLabelText("Department"), { target: { value: "Science" } });
    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    expect(await screen.findByText("Chat page")).toBeInTheDocument();
    expect(authActions.register).toHaveBeenCalledWith({
      name: "Library Student",
      email: "student@example.edu",
      password: "a-secure-password",
      department: "Science",
    });
    expect(authActions.login).toHaveBeenCalledWith({
      email: "student@example.edu",
      password: "a-secure-password",
    });
  });
});
