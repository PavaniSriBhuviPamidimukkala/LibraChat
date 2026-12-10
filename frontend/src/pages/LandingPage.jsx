import { Link } from "react-router-dom";
import Logo from "../components/Logo";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { useAuth } from "../context/AuthContext";

const features = [
  {
    title: "Search the catalog",
    description: "Browse books and academic resources by title, author, department, and semester.",
  },
  {
    title: "Ask the AI librarian",
    description: "Get grounded answers from uploaded library materials with source citations.",
  },
  {
    title: "Manage resources",
    description: "Administrators can upload PDFs and make approved library knowledge searchable.",
  },
];

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-libra-surface text-[#17231d]">
      <header className="border-b border-[#dde4da] bg-white/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link to="/" className="no-underline" aria-label="LibraChat home">
            <Logo className="w-24 sm:w-32 md:w-40" />
          </Link>
          {!loading &&
            (user ? (
              <Link to="/chat" className="no-underline">
                <Button type="button">Open LibraChat</Button>
              </Link>
            ) : (
              <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
                <Link to="/login" className="rounded-lg px-3 py-2 font-bold text-libra-green no-underline">
                  Sign in
                </Link>
                <Link to="/register" className="no-underline">
                  <Button type="button">Create account</Button>
                </Link>
              </div>
            ))}
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[1.15fr_0.85fr] md:py-24">
          <div>
            <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-[#6d7c72]">
              College library assistant
            </p>
            <h1 className="max-w-2xl text-5xl font-extrabold leading-tight text-libra-green-dark md:text-6xl">
              Find academic resources faster.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#536158]">
              LibraChat helps students search the college catalog and ask questions grounded in approved library materials.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <Link to="/chat" className="no-underline">
                  <Button type="button">Open the library chat</Button>
                </Link>
              ) : (
                <>
                  <Link to="/register" className="no-underline">
                    <Button type="button">Create student account</Button>
                  </Link>
                  <Link to="/login" className="no-underline">
                    <Button type="button" variant="secondary">Sign in</Button>
                  </Link>
                </>
              )}
            </div>
          </div>

          <Card className="overflow-hidden p-6">
            <div className="rounded-xl bg-libra-green-dark p-5 text-white">
              <p className="text-xs font-bold uppercase tracking-widest text-[#dce8df]">Library question</p>
              <p className="mt-3 text-lg font-semibold">What reference materials are available for my semester?</p>
            </div>
            <div className="mt-4 rounded-xl border border-[#dde4da] bg-white p-5">
              <p className="text-sm leading-7 text-[#536158]">
                LibraChat searches approved resources and provides a cited answer from the available library collection.
              </p>
            </div>
          </Card>
        </section>

        <section className="border-y border-[#dde4da] bg-white">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#6d7c72]">Built for library work</p>
            <h2 className="mt-3 text-3xl font-extrabold text-libra-green-dark">One place for books and academic resources</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {features.map((feature) => (
                <Card key={feature.title} className="p-5">
                  <h3 className="text-lg font-extrabold text-libra-green-dark">{feature.title}</h3>
                  <p className="mt-3 leading-7 text-[#536158]">{feature.description}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-5 py-8 text-sm text-[#6d7c72]">
        LibraChat — college library knowledge assistant
      </footer>
    </div>
  );
}
