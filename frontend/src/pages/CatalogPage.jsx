import { useEffect, useState } from "react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import LoadingState from "../components/ui/LoadingState";
import TextField from "../components/ui/TextField";
import { getCatalog } from "../services/catalogService";

const initialFilters = {
  title: "",
  author: "",
  department: "",
  semester: "",
  kind: "All",
};

const PAGE_SIZE = 12;

export default function CatalogPage() {
  const [filters, setFilters] = useState(initialFilters);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  async function loadCatalog(nextFilters = filters) {
    setLoading(true);
    setError("");
    try {
      const catalog = await getCatalog(nextFilters);
      const filtered = nextFilters.kind === "All"
        ? catalog
        : catalog.filter((item) => item.kind === nextFilters.kind);
      setItems(filtered);
      setPage(1);
    } catch (err) {
      setError(err.message || "Unable to load the library catalog.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCatalog(initialFilters);
  }, []);

  function changeFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function search(event) {
    event.preventDefault();
    loadCatalog(filters);
  }

  function clearFilters() {
    setFilters(initialFilters);
    loadCatalog(initialFilters);
  }

  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const visibleItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <section className="mx-auto max-w-6xl">
      <header className="mb-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#6d7c72]">
          Library collection
        </p>
        <h1 className="mt-2 text-4xl font-extrabold text-libra-green-dark">Catalog</h1>
      </header>

      <Card className="mb-6 p-5">
        <form onSubmit={search} className="grid gap-4 md:grid-cols-2 lg:grid-cols-[2fr_1.5fr_1.5fr_1fr_1fr_auto]">
          <TextField
            id="catalog-title"
            label="Title"
            value={filters.title}
            onChange={(event) => changeFilter("title", event.target.value)}
            placeholder="Search titles"
          />
          <TextField
            id="catalog-author"
            label="Author"
            value={filters.author}
            onChange={(event) => changeFilter("author", event.target.value)}
            placeholder="Search authors"
          />
          <TextField
            id="catalog-department"
            label="Department"
            value={filters.department}
            onChange={(event) => changeFilter("department", event.target.value)}
            placeholder="e.g. Computer Science"
          />
          <TextField
            id="catalog-semester"
            label="Semester"
            value={filters.semester}
            onChange={(event) => changeFilter("semester", event.target.value)}
            placeholder="e.g. 1"
          />
          <label className="grid gap-2 text-sm font-bold text-[#536158]" htmlFor="catalog-kind">
            Type
            <select
              id="catalog-kind"
              value={filters.kind}
              onChange={(event) => changeFilter("kind", event.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#ccd5ca] bg-white px-3 py-2 text-[#17231d]"
            >
              <option>All</option>
              <option>Book</option>
              <option>Resource</option>
            </select>
          </label>
          <div className="flex items-end gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Searching…" : "Search"}
            </Button>
            <Button type="button" variant="secondary" onClick={clearFilters}>
              Clear
            </Button>
          </div>
        </form>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={() => loadCatalog(filters)} />
      ) : loading ? (
        <LoadingState label="Loading library materials…" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No catalog items found"
          description="Try clearing or changing the search filters."
        />
      ) : (
        <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <Card key={`${item.kind}-${item.id}`} className="p-5">
              <span className="inline-block rounded-full bg-[#edf3ed] px-2.5 py-1 text-xs font-extrabold text-[#315c48]">
                {item.kind}
              </span>
              <h2 className="mt-3 text-lg font-extrabold text-libra-green-dark">{item.title}</h2>
              {item.kind === "Book" ? (
                <p className="mt-2 text-sm text-[#536158]">{item.author || "Author unavailable"}</p>
              ) : (
                <p className="mt-2 text-sm text-[#536158]">{item.type || "Resource"}</p>
              )}
              {item.isbn && <p className="mt-2 text-xs text-[#6d7c72]">ISBN {item.isbn}</p>}
              {item.description && <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#536158]">{item.description}</p>}
              <p className="mt-4 text-xs text-[#6d7c72]">
                {item.department || "General"} · {item.semester || "All semesters"}
              </p>
              {item.kind === "Book" && (
                <p className={`mt-3 text-xs font-bold ${item.availability ? "text-[#315c48]" : "text-[#9c2f2f]"}`}>
                  {item.availability ? "Available" : "Currently unavailable"}
                </p>
              )}
            </Card>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-[#6d7c72]">
            Showing {((page - 1) * PAGE_SIZE) + 1}-{Math.min(page * PAGE_SIZE, items.length)} of {items.length}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
              disabled={page === pageCount}
            >
              Next
            </Button>
          </div>
        </div>
        </>
      )}
    </section>
  );
}
