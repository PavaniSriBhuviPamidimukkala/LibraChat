import { NavLink, Outlet } from "react-router-dom";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";
import Icon from "./ui/Icon";

export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside>
        <NavLink to="/" className="brand">
          <Logo className="w-32 sm:w-44" />
        </NavLink>
        <nav>
          <NavLink to="/dashboard" className="app-sidebar-link">
            <Icon name="dashboard" />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/catalog" className="app-sidebar-link">
            <Icon name="catalog" />
            <span>Catalog</span>
          </NavLink>
          <NavLink to="/chat" className="app-sidebar-link">
            <Icon name="chat" />
            <span>Ask the library</span>
          </NavLink>
          {user?.role === "admin" && (
            <NavLink to="/admin" className="app-sidebar-link">
              <Icon name="admin" />
              <span>Admin</span>
            </NavLink>
          )}
        </nav>
        <button className="logout" type="button" onClick={logout}>
          <Icon name="logout" />
          Sign out
        </button>
      </aside>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
