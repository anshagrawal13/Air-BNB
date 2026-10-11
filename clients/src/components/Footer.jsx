import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <div className="brand" style={{ color: "#fff" }}>
            <Compass size={20} aria-hidden="true" /> WanderLust
          </div>
          <p className="small footer-note">Stays across India, from city studios to hill cabins and beach huts.</p>
        </div>
        <nav className="footer-links small" aria-label="Footer">
          <Link to="/">Explore stays</Link>
          <Link to="/listings/create">Host your place</Link>
          <Link to="/bookings">My bookings</Link>
        </nav>
        <div className="small footer-note">&copy; {new Date().getFullYear()} WanderLust</div>
      </div>
    </footer>
  );
}
