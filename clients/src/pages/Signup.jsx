import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function Signup() {
  const { signup } = useAuth();
  const flash = useFlash();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const found = {};
    if (form.username.trim().length < 3) found.username = "Username must be at least 3 characters.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = "Please enter a valid email address.";
    if (form.password.length < 6) found.password = "Password must be at least 6 characters.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const data = await signup({ username: form.username.trim(), email: form.email.trim(), password: form.password });
      flash.success(data.message);
      navigate((location.state && location.state.from) || "/", { replace: true });
    } catch (err) {
      flash.error(err.message);
      setSubmitting(false);
    }
  }

  const field = (name, label, type = "text", autoComplete) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} autoComplete={autoComplete} className={`input${errors[name] ? " has-error" : ""}`} value={form[name]} onChange={update} />
      {errors[name] && <div className="error-text" role="alert">{errors[name]}</div>}
    </div>
  );

  return (
    <div className="container page">
      <div className="page-narrow">
        <h1>Create your account</h1>
        <p className="muted">Book places to stay, or list your own.</p>
        <form onSubmit={handleSubmit} noValidate className="card card-pad">
          {field("username", "Username", "text", "username")}
          {field("email", "Email", "email", "email")}
          {field("password", "Password", "password", "new-password")}
          <button className="btn btn-primary btn-block" disabled={submitting}>{submitting ? "Creating account..." : "Sign up"}</button>
        </form>
        <p className="center muted" style={{ marginTop: "1rem" }}>
          Already have an account? <Link to="/login" state={location.state}>Log in</Link>
        </p>
      </div>
    </div>
  );
}
