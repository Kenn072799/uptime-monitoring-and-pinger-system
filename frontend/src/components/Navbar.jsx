import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  FiActivity,
  FiGrid,
  FiList,
  FiLogOut,
  FiPlusCircle,
  FiMenu,
  FiX,
  FiUsers,
  FiUserCheck,
} from "react-icons/fi";

const LINKS = [
  { to: "/dashboard", Icon: FiGrid, label: "Dashboard" },
  { to: "/services", Icon: FiList, label: "Services" },
  { to: "/services/new", Icon: FiPlusCircle, label: "Add Service" },
];

const DEV_LINKS = [{ to: "/my-team", Icon: FiUserCheck, label: "My Team" }];
const ADMIN_LINKS = [{ to: "/admin/users", Icon: FiUsers, label: "Users" }];

export default function Navbar() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "Admin";
  const isDeveloper = user?.role === "Developer";
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate("/login");
    setOpen(false);
  }

  function linkClass(to) {
    return `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      pathname === to
        ? "bg-indigo-600 text-white"
        : "text-slate-300 hover:text-white hover:bg-slate-700"
    }`;
  }

  return (
    <nav className="bg-slate-800 border-b border-slate-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
        {/* Logo */}
        <Link
          to="/dashboard"
          className="flex items-center gap-2 text-indigo-400 font-bold text-lg shrink-0"
        >
          <FiActivity size={20} />
          <span>UptimeMonitor</span>
        </Link>

        {user && (
          <>
            {/* Desktop nav */}
            <div className="hidden sm:flex items-center gap-1">
              {LINKS.map(({ to, Icon, label }) => (
                <Link key={to} to={to} className={linkClass(to)}>
                  <Icon size={15} />
                  {label}
                </Link>
              ))}
              {isDeveloper && (
                <>
                  <div className="w-px h-5 bg-slate-700 mx-1" />
                  {DEV_LINKS.map(({ to, Icon, label }) => (
                    <Link key={to} to={to} className={linkClass(to)}>
                      <Icon size={15} />
                      {label}
                    </Link>
                  ))}
                </>
              )}
              {isAdmin && (
                <>
                  <div className="w-px h-5 bg-slate-700 mx-1" />
                  {ADMIN_LINKS.map(({ to, Icon, label }) => (
                    <Link key={to} to={to} className={linkClass(to)}>
                      <Icon size={15} />
                      {label}
                    </Link>
                  ))}
                </>
              )}
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-700 transition-colors ml-1"
              >
                <FiLogOut size={15} />
                Logout
              </button>
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setOpen((o) => !o)}
              className="sm:hidden p-2 text-slate-400 hover:text-white transition-colors"
              aria-label="Toggle menu"
            >
              {open ? <FiX size={20} /> : <FiMenu size={20} />}
            </button>
          </>
        )}
      </div>

      {/* Mobile menu */}
      {user && open && (
        <div className="sm:hidden border-t border-slate-700 px-4 py-3 flex flex-col gap-1">
          {LINKS.map(({ to, Icon, label }) => (
            <Link
              key={to}
              to={to}
              className={linkClass(to)}
              onClick={() => setOpen(false)}
            >
              <Icon size={15} />
              {label}
            </Link>
          ))}
          {isDeveloper && (
            <>
              <div className="h-px bg-slate-700 my-1" />
              {DEV_LINKS.map(({ to, Icon, label }) => (
                <Link
                  key={to}
                  to={to}
                  className={linkClass(to)}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={15} />
                  {label}
                </Link>
              ))}
            </>
          )}
          {isAdmin && (
            <>
              <div className="h-px bg-slate-700 my-1" />
              {ADMIN_LINKS.map(({ to, Icon, label }) => (
                <Link
                  key={to}
                  to={to}
                  className={linkClass(to)}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={15} />
                  {label}
                </Link>
              ))}
            </>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <FiLogOut size={15} />
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}
