import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { Loading } from "./States.jsx";

// Wrap a page in <ProtectedRoute> to require login. Logged-out visitors are sent to
// /login and brought back to the page they wanted (including ?dates) after signing in.
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const { error: flashError } = useFlash();
  const location = useLocation();
  const blocked = !loading && !user;

  useEffect(() => {
    if (blocked) flashError("Please log in to continue.");
  }, [blocked, flashError]);

  if (loading) return <Loading label="Checking your session..." />;
  if (blocked) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}
