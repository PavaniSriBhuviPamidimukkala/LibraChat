import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import TextField from "../components/ui/TextField";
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
      <Card className="auth-card">
        <Link to="/" className="mx-auto mb-2 block w-36 sm:w-44" aria-label="LibraChat home">
          <Logo className="w-full" />
        </Link>
        <form className="auth-form" onSubmit={submit}>
          <p className="eyebrow">New library member</p>
          <h1>Create account</h1>
          <TextField
            id="register-name"
            label="Name"
            value={form.name}
            onChange={(event) => change("name", event.target.value)}
            autoComplete="name"
            required
          />
          <TextField
            id="register-email"
            label="Email"
            type="email"
            value={form.email}
            onChange={(event) => change("email", event.target.value)}
            autoComplete="email"
            required
          />
          <TextField
            id="register-password"
            label="Password"
            type="password"
            minLength={12}
            value={form.password}
            onChange={(event) => change("password", event.target.value)}
            autoComplete="new-password"
            required
          />
          <TextField
            id="register-department"
            label="Department"
            value={form.department}
            onChange={(event) => change("department", event.target.value)}
          />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating account…" : "Register"}
          </Button>
          <Link to="/login">Already have an account?</Link>
        </form>
      </Card>
    </div>
  );
}
