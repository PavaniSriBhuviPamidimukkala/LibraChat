import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProtectedRoute from "./ProtectedRoute";
import { useAuth } from "../context/AuthContext";

vi.mock("../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

function renderProtected(path = "/private", adminOnly = false) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/chat" element={<p>Chat page</p>} />
        <Route element={<ProtectedRoute adminOnly={adminOnly} />}>
          <Route path="/private" element={<p>Protected content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function LoginPage() {
  const location = useLocation();
  return <p>Login page: {location.state?.from?.pathname}</p>;
}

describe("ProtectedRoute", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects signed-out users to login", async () => {
    useAuth.mockReturnValue({ user: null, loading: false });
    renderProtected();
    expect(await screen.findByText("Login page: /private")).toBeInTheDocument();
  });

  it("prevents students from opening admin-only routes", async () => {
    useAuth.mockReturnValue({ user: { role: "student" }, loading: false });
    renderProtected("/private", true);
    expect(await screen.findByText("Chat page")).toBeInTheDocument();
  });

  it("allows administrators to open protected routes", () => {
    useAuth.mockReturnValue({ user: { role: "admin" }, loading: false });
    renderProtected("/private", true);
    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });
});
