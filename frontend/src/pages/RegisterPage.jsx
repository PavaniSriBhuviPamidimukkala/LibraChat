import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "", department: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { register, login } = useAuth();
  const navigate = useNavigate();

  function change(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      await login({ email: form.email, password: form.password });
      navigate("/chat", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={submit}>
        <p className="eyebrow">New library member</p>
        <h1>Create account</h1>
        <label>Name<input value={form.name} onChange={(event) => change("name", event.target.value)} required /></label>
        <label>Email<input type="email" value={form.email} onChange={(event) => change("email", event.target.value)} required /></label>
        <label>Password<input type="password" minLength="12" value={form.password} onChange={(event) => change("password", event.target.value)} required /></label>
        <label>Department<input value={form.department} onChange={(event) => change("department", event.target.value)} /></label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Register"}</button>
        <Link to="/login">Already have an account?</Link>
      </form>
    </div>
  );
}
