import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function Login() {
  const { login } = useAuth();
  const flash = useFlash();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const found = {};
    if (!username.trim()) found.username = "Please enter your username.";
    if (!password) found.password = "Please enter your password.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const data = await login({ username: username.trim(), password });
      flash.success(data.message);
      // ProtectedRoute passes along the page the visitor originally wanted
      navigate((location.state && location.state.from) || "/", { replace: true });
    } catch (err) {
      flash.error(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="container page">
      <div className="page-narrow">
        <h1>Welcome back</h1>
        <p className="muted">Log in to manage your bookings and listings.</p>
        <form onSubmit={handleSubmit} noValidate className="card card-pad">
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" className={`input${errors.username ? " has-error" : ""}`} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
            {errors.username && <div className="error-text" role="alert">{errors.username}</div>}
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" className={`input${errors.password ? " has-error" : ""}`} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {errors.password && <div className="error-text" role="alert">{errors.password}</div>}
          </div>
          <button className="btn btn-primary btn-block" disabled={submitting}>{submitting ? "Logging in..." : "Log in"}</button>
        </form>
        <p className="center muted" style={{ marginTop: "1rem" }}>
          New here? <Link to="/signup" state={location.state}>Create an account</Link>
        </p>
      </div>
    </div>
  );
}
