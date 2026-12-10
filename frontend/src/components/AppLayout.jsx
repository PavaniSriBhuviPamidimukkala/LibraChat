import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside>
        <NavLink to="/" className="brand">
          Libra<span>Chat</span>
        </NavLink>
        <nav>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/catalog">Catalog</NavLink>
          <NavLink to="/chat">Ask the library</NavLink>
          {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <button className="logout" type="button" onClick={logout}>
          Sign out
        </button>
      </aside>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
