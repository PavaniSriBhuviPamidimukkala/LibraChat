import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import LoadingState from "../components/ui/LoadingState";
import { useAuth } from "../context/AuthContext";
import { getDashboardData } from "../services/dashboardService";

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    async function loadDashboard() {
      try {
        const dashboardData = await getDashboardData();
        if (active) setData(dashboardData);
      } catch (err) {
        if (active) setError(err.message || "Unable to load dashboard data.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [reload]);

  return (
    <section className="mx-auto max-w-6xl">
      <header className="mb-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#6d7c72]">
          {user?.role === "admin" ? "Administrator dashboard" : "Student dashboard"}
        </p>
        <h1 className="mt-2 text-4xl font-extrabold text-libra-green-dark">
          Welcome, {user?.name || "library member"}
        </h1>
        {user?.department && (
          <p className="mt-2 text-[#536158]">{user.department}</p>
        )}
      </header>

      {error && <ErrorState message={error} onRetry={() => setReload((value) => value + 1)} />}

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6d7c72]">Books</p>
          <p className="mt-2 text-3xl font-extrabold text-libra-green-dark">
            {loading ? "…" : error ? "—" : data.books.length}
          </p>
          <Link to="/catalog" className="mt-4 inline-block no-underline">
            <Button type="button" variant="secondary">Browse catalog</Button>
          </Link>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6d7c72]">Resources</p>
          <p className="mt-2 text-3xl font-extrabold text-libra-green-dark">
            {loading ? "…" : error ? "—" : data.resources.length}
          </p>
          <Link to="/chat" className="mt-4 inline-block no-underline">
            <Button type="button" variant="secondary">Ask the library</Button>
          </Link>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6d7c72]">Chat history</p>
          <p className="mt-2 text-3xl font-extrabold text-libra-green-dark">
            {loading ? "…" : error ? "—" : data.history.length}
          </p>
          {user?.role === "admin" ? (
            <Link to="/admin" className="mt-4 inline-block no-underline">
              <Button type="button" variant="secondary">Manage resources</Button>
            </Link>
          ) : (
            <Link to="/chat" className="mt-4 inline-block no-underline">
              <Button type="button" variant="secondary">Continue chatting</Button>
            </Link>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.8fr]">
        <Card className="p-5">
          <h2 className="text-xl font-extrabold text-libra-green-dark">Recent questions</h2>
          {loading ? (
            <LoadingState label="Loading recent questions…" />
          ) : error ? null : data.history.length === 0 ? (
            <EmptyState
              title="No chat history yet"
              description="Your recent library questions will appear here."
              className="mt-4"
              inline
            />
          ) : (
            <div className="mt-4 grid gap-3">
              {data.history.map((entry) => (
                <article key={entry.id} className="rounded-lg border border-[#dde4da] p-3">
                  <p className="font-bold text-libra-green-dark">{entry.question}</p>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#536158]">{entry.answer}</p>
                </article>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-xl font-extrabold text-libra-green-dark">Profile</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="font-bold text-[#6d7c72]">Email</dt>
              <dd className="mt-1 break-all text-[#17231d]">{user?.email || "Unavailable"}</dd>
            </div>
            <div>
              <dt className="font-bold text-[#6d7c72]">Role</dt>
              <dd className="mt-1 capitalize text-[#17231d]">{user?.role || "Unavailable"}</dd>
            </div>
            <div>
              <dt className="font-bold text-[#6d7c72]">Department</dt>
              <dd className="mt-1 text-[#17231d]">{user?.department || "Not specified"}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </section>
  );
}
