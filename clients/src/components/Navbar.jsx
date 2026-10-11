import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Compass, Menu, X, User, Home, CalendarCheck, Briefcase, LogOut, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const flash = useFlash();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false); // the hamburger menu on small screens
  const [menuOpen, setMenuOpen] = useState(false); // the account dropdown
  const menuRef = useRef(null);

  // Close menus whenever the page changes.
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  // Close the dropdown when clicking anywhere else, or pressing Escape.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onClick = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  async function handleLogout() {
    try {
      const data = await logout();
      flash.success(data.message);
      navigate("/");
    } catch (err) {
      flash.error(err.message);
    }
  }

  const linkClass = ({ isActive }) => `nav-link${isActive ? " active" : ""}`;

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" aria-label="WanderLust home">
          <Compass size={26} aria-hidden="true" /> WanderLust
        </Link>

        <button
          type="button"
          className="btn btn-ghost nav-toggle"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((o) => !o)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav className={`nav-links${mobileOpen ? " open" : ""}`} aria-label="Main">
          <NavLink to="/" end className={linkClass}>
            Explore
          </NavLink>
          <NavLink to="/listings/create" className={linkClass}>
            Host your place
          </NavLink>

          {!user && (
            <>
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <Link to="/signup" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          )}

          {user && (
            <div className="menu-wrap" ref={menuRef}>
              <button
                type="button"
                className="menu-button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
              >
                <span className="avatar" aria-hidden="true">
                  {user.username.charAt(0)}
                </span>
                <span className="small" style={{ fontWeight: 600 }}>{user.username}</span>
              </button>
              {/* On phones the menu is always visible inside the hamburger panel */}
              {(menuOpen || mobileOpen) && (
                <div className="menu" role="menu">
                  <div className="menu-head">
                    <strong>{user.username}</strong>
                    <div className="small muted">{user.email}</div>
                  </div>
                  <Link to="/profile" role="menuitem"><User size={17} /> Profile</Link>
                  <Link to="/bookings" role="menuitem"><CalendarCheck size={17} /> My bookings</Link>
                  <Link to="/my-listings" role="menuitem"><Home size={17} /> My listings</Link>
                  <Link to="/host/bookings" role="menuitem"><Briefcase size={17} /> Bookings I host</Link>
                  <Link to="/listings/create" role="menuitem"><Plus size={17} /> Add a listing</Link>
                  <button type="button" role="menuitem" onClick={handleLogout}>
                    <LogOut size={17} /> Log out
                  </button>
                </div>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
