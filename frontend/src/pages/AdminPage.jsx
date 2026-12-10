import { useEffect, useState } from "react";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";
import LoadingState from "../components/ui/LoadingState";
import TextField from "../components/ui/TextField";
import {
  createResource,
  deleteResource,
  getResources,
  updateResource,
  uploadResource,
} from "../services/adminService";
import {
  createBook,
  deleteBook,
  getBooks,
  updateBook,
} from "../services/bookService";

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const initialForm = {
  title: "",
  department: "",
  semester: "",
  type: "guide",
};

const initialMetadataForm = {
  title: "",
  type: "guide",
  department: "",
  semester: "",
  content: "",
  file_url: "",
};

const initialBookForm = {
  title: "",
  author: "",
  isbn: "",
  department: "",
  semester: "",
  description: "",
  availability: true,
};

export default function AdminPage() {
  const [form, setForm] = useState(initialForm);
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploaded, setUploaded] = useState(null);
  const [activeTab, setActiveTab] = useState("upload");
  const [resources, setResources] = useState([]);
  const [loadingResources, setLoadingResources] = useState(false);
  const [resourcesError, setResourcesError] = useState("");
  const [resourceReload, setResourceReload] = useState(0);
  const [metadataForm, setMetadataForm] = useState(initialMetadataForm);
  const [editingId, setEditingId] = useState(null);
  const [books, setBooks] = useState([]);
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [booksError, setBooksError] = useState("");
  const [bookReload, setBookReload] = useState(0);
  const [bookForm, setBookForm] = useState(initialBookForm);
  const [editingBookId, setEditingBookId] = useState(null);

  useEffect(() => {
    if (activeTab !== "manage") return;

    let active = true;
    setResourcesError("");
    async function loadResources() {
      setLoadingResources(true);
      try {
        const items = await getResources();
        if (active) setResources(items);
      } catch (err) {
        if (active) setResourcesError(err.message || "Unable to load resources.");
      } finally {
        if (active) setLoadingResources(false);
      }
    }

    loadResources();
    return () => {
      active = false;
    };
  }, [activeTab, resourceReload]);

  useEffect(() => {
    if (activeTab !== "books") return;

    let active = true;
    setBooksError("");
    async function loadBooks() {
      setLoadingBooks(true);
      try {
        const items = await getBooks();
        if (active) setBooks(items);
      } catch (err) {
        if (active) setBooksError(err.message || "Unable to load books.");
      } finally {
        if (active) setLoadingBooks(false);
      }
    }

    loadBooks();
    return () => {
      active = false;
    };
  }, [activeTab, bookReload]);

  function change(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function changeMetadata(key, value) {
    setMetadataForm((current) => ({ ...current, [key]: value }));
  }

  function startEdit(resource) {
    setEditingId(resource.id);
    setMetadataForm({
      title: resource.title,
      type: resource.type,
      department: resource.department || "",
      semester: resource.semester || "",
      content: resource.content || "",
      file_url: resource.file_url || "",
    });
  }

  async function saveMetadata(event) {
    event.preventDefault();
    setError("");
    setStatus("");
    setSubmitting(true);

    const payload = {
      title: metadataForm.title,
      type: metadataForm.type,
      department: metadataForm.department || null,
      semester: metadataForm.semester || null,
      content: metadataForm.content || null,
      file_url: metadataForm.file_url || null,
    };

    try {
      const saved = editingId
        ? await updateResource(editingId, payload)
        : await createResource(payload);
      setResources((current) =>
        editingId
          ? current.map((resource) => (resource.id === editingId ? saved : resource))
          : [saved, ...current],
      );
      setStatus(editingId ? "Resource updated." : "Resource created.");
      setEditingId(null);
      setMetadataForm(initialMetadataForm);
    } catch (err) {
      setError(err.message || "Unable to save resource.");
    } finally {
      setSubmitting(false);
    }
  }

  async function removeResource(resource) {
    if (!window.confirm(`Delete "${resource.title}"?`)) return;

    setError("");
    setStatus("");
    try {
      await deleteResource(resource.id);
      setResources((current) => current.filter((item) => item.id !== resource.id));
      if (editingId === resource.id) {
        setEditingId(null);
        setMetadataForm(initialMetadataForm);
      }
      setStatus("Resource deleted.");
    } catch (err) {
      setError(err.message || "Unable to delete resource.");
    }
  }

  function changeBook(key, value) {
    setBookForm((current) => ({ ...current, [key]: value }));
  }

  function startEditBook(book) {
    setEditingBookId(book.id);
    setBookForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn || "",
      department: book.department || "",
      semester: book.semester || "",
      description: book.description || "",
      availability: book.availability,
    });
  }

  async function saveBook(event) {
    event.preventDefault();
    setError("");
    setStatus("");
    setSubmitting(true);

    const payload = {
      title: bookForm.title,
      author: bookForm.author,
      isbn: bookForm.isbn || null,
      department: bookForm.department || null,
      semester: bookForm.semester || null,
      description: bookForm.description || null,
      availability: bookForm.availability,
    };

    try {
      const saved = editingBookId
        ? await updateBook(editingBookId, payload)
        : await createBook(payload);
      setBooks((current) =>
        editingBookId
          ? current.map((book) => (book.id === editingBookId ? saved : book))
          : [saved, ...current],
      );
      setStatus(editingBookId ? "Book updated." : "Book created.");
      setEditingBookId(null);
      setBookForm(initialBookForm);
    } catch (err) {
      setError(err.message || "Unable to save book.");
    } finally {
      setSubmitting(false);
    }
  }

  async function removeBook(book) {
    if (!window.confirm(`Delete "${book.title}"?`)) return;

    setError("");
    setStatus("");
    try {
      await deleteBook(book.id);
      setBooks((current) => current.filter((item) => item.id !== book.id));
      if (editingBookId === book.id) {
        setEditingBookId(null);
        setBookForm(initialBookForm);
      }
      setStatus("Book deleted.");
    } catch (err) {
      setError(err.message || "Unable to delete book.");
    }
  }

  function selectFile(event) {
    const selected = event.target.files?.[0] || null;
    setError("");
    setStatus("");
    setUploaded(null);

    if (!selected) {
      setFile(null);
      return;
    }
    if (selected.type !== "application/pdf") {
      setFile(null);
      setError("Only PDF files are supported.");
      event.target.value = "";
      return;
    }
    if (selected.size > MAX_PDF_BYTES) {
      setFile(null);
      setError("PDF exceeds the 10 MB upload limit.");
      event.target.value = "";
      return;
    }
    setFile(selected);
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setStatus("");
    setUploaded(null);

    if (!file) {
      setError("Choose a PDF file.");
      return;
    }

    setSubmitting(true);
    try {
      const resource = await uploadResource({ file, ...form });
      setUploaded(resource);
      setStatus("PDF uploaded and indexed.");
      setForm(initialForm);
      setFile(null);
      event.target.reset();
    } catch (err) {
      setError(err.message || "Unable to upload this resource.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl">
      <header className="mb-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#6d7c72]">
          Administration
        </p>
        <h1 className="mt-2 text-4xl font-extrabold text-libra-green-dark">Upload resource</h1>
        <p className="mt-3 text-[#536158]">
          Upload a text-based PDF to extract, embed, and index it for library chat retrieval.
        </p>
      </header>

      <Card className="p-6">
        <div className="admin-tabs mb-5 flex flex-wrap gap-2">
          <Button
            type="button"
            variant={activeTab === "upload" ? "primary" : "secondary"}
            onClick={() => {
              setActiveTab("upload");
              setError("");
              setStatus("");
            }}
          >
            PDF upload
          </Button>
          <Button
            type="button"
            variant={activeTab === "manage" ? "primary" : "secondary"}
            onClick={() => {
              setActiveTab("manage");
              setError("");
              setStatus("");
            }}
          >
            Manage resources
          </Button>
          <Button
            type="button"
            variant={activeTab === "books" ? "primary" : "secondary"}
            onClick={() => {
              setActiveTab("books");
              setError("");
              setStatus("");
            }}
          >
            Manage books
          </Button>
        </div>

        {activeTab === "upload" ? (
        <form onSubmit={submit} className="grid gap-4">
          <TextField
            id="resource-title"
            label="Title"
            value={form.title}
            onChange={(event) => change("title", event.target.value)}
            maxLength={500}
            required
          />
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              id="resource-department"
              label="Department"
              value={form.department}
              onChange={(event) => change("department", event.target.value)}
              maxLength={255}
              required
            />
            <TextField
              id="resource-semester"
              label="Semester"
              value={form.semester}
              onChange={(event) => change("semester", event.target.value)}
              maxLength={50}
              required
            />
          </div>

          <label className="grid gap-2 text-sm font-bold text-[#536158]" htmlFor="resource-type">
            Resource type
            <select
              id="resource-type"
              value={form.type}
              onChange={(event) => change("type", event.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#ccd5ca] bg-white px-3 py-2 text-[#17231d]"
            >
              <option value="book">Book</option>
              <option value="syllabus">Syllabus</option>
              <option value="reference">Reference</option>
              <option value="guideline">Guideline</option>
              <option value="guide">Guide</option>
            </select>
          </label>

          <label className="grid gap-2 text-sm font-bold text-[#536158]" htmlFor="resource-file">
            PDF file
            <input
              id="resource-file"
              type="file"
              accept="application/pdf"
              onChange={selectFile}
              required
              className="w-full rounded-lg border border-[#ccd5ca] bg-white px-3 py-2 text-[#536158]"
            />
            <span className="text-xs font-normal text-[#6d7c72]">
              Text-based PDF only. Maximum size: 10 MB.
            </span>
          </label>

          {error && <Alert>{error}</Alert>}
          {status && <Alert tone="success">{status}</Alert>}

          {uploaded && (
            <div className="rounded-lg border border-[#bdd2c4] bg-[#edf6ef] p-3 text-sm text-[#315c48]">
              Indexed: <strong>{uploaded.title}</strong> ({uploaded.type})
            </div>
          )}

          <div>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Uploading and indexing…" : "Upload and index"}
            </Button>
          </div>
        </form>
        ) : activeTab === "manage" ? (
          <div className="grid gap-5">
            <form onSubmit={saveMetadata} className="grid gap-4 rounded-xl border border-[#dde4da] p-4">
              <h2 className="text-lg font-extrabold text-libra-green-dark">
                {editingId ? "Edit resource" : "Create resource"}
              </h2>
              <TextField
                id="metadata-title"
                label="Title"
                value={metadataForm.title}
                onChange={(event) => changeMetadata("title", event.target.value)}
                maxLength={500}
                required
              />
              <div className="grid gap-4 md:grid-cols-3">
                <label className="grid gap-2 text-sm font-bold text-[#536158]" htmlFor="metadata-type">
                  Type
                  <select
                    id="metadata-type"
                    value={metadataForm.type}
                    onChange={(event) => changeMetadata("type", event.target.value)}
                    className="min-h-11 rounded-lg border border-[#ccd5ca] bg-white px-3 py-2"
                  >
                    <option value="book">Book</option>
                    <option value="syllabus">Syllabus</option>
                    <option value="reference">Reference</option>
                    <option value="guideline">Guideline</option>
                    <option value="guide">Guide</option>
                  </select>
                </label>
                <TextField
                  id="metadata-department"
                  label="Department"
                  value={metadataForm.department}
                  onChange={(event) => changeMetadata("department", event.target.value)}
                  maxLength={255}
                />
                <TextField
                  id="metadata-semester"
                  label="Semester"
                  value={metadataForm.semester}
                  onChange={(event) => changeMetadata("semester", event.target.value)}
                  maxLength={50}
                />
              </div>
              <TextField
                id="metadata-file-url"
                label="File URL"
                type="url"
                value={metadataForm.file_url}
                onChange={(event) => changeMetadata("file_url", event.target.value)}
                maxLength={2048}
              />
              {editingId && metadataForm.content && (
                <p className="text-sm text-[#6d7c72]">
                  Extracted document text is preserved. To change indexed text, upload and index a replacement document.
                </p>
              )}
              <div className="flex gap-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving…" : editingId ? "Save changes" : "Create resource"}
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setEditingId(null);
                      setMetadataForm(initialMetadataForm);
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>

            {error && <Alert>{error}</Alert>}
            {status && <Alert tone="success">{status}</Alert>}

            {resourcesError ? (
              <ErrorState
                message={resourcesError}
                onRetry={() => setResourceReload((value) => value + 1)}
              />
            ) : loadingResources ? (
              <LoadingState label="Loading resources…" />
            ) : resources.length === 0 ? (
              <EmptyState
                title="No resources yet"
                description="Create a resource or upload a PDF to add library content."
              />
            ) : (
              <div className="grid gap-3">
                {resources.map((resource) => (
                  <article key={resource.id} className="rounded-xl border border-[#dde4da] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-extrabold text-libra-green-dark">{resource.title}</h3>
                        <p className="mt-1 text-sm text-[#536158]">
                          {resource.type} · {resource.department || "General"} · {resource.semester || "All semesters"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button type="button" variant="secondary" onClick={() => startEdit(resource)}>
                          Edit
                        </Button>
                        <Button type="button" variant="secondary" onClick={() => removeResource(resource)}>
                          Delete
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-5">
            <form onSubmit={saveBook} className="grid gap-4 rounded-xl border border-[#dde4da] p-4">
              <h2 className="text-lg font-extrabold text-libra-green-dark">
                {editingBookId ? "Edit book" : "Create book"}
              </h2>
              <TextField
                id="book-title"
                label="Title"
                value={bookForm.title}
                onChange={(event) => changeBook("title", event.target.value)}
                maxLength={500}
                required
              />
              <TextField
                id="book-author"
                label="Author"
                value={bookForm.author}
                onChange={(event) => changeBook("author", event.target.value)}
                maxLength={255}
                required
              />
              <div className="grid gap-4 md:grid-cols-2">
                <TextField
                  id="book-isbn"
                  label="ISBN"
                  value={bookForm.isbn}
                  onChange={(event) => changeBook("isbn", event.target.value)}
                  maxLength={20}
                />
                <label className="grid gap-2 text-sm font-bold text-[#536158]" htmlFor="book-availability">
                  Availability
                  <select
                    id="book-availability"
                    value={bookForm.availability ? "available" : "unavailable"}
                    onChange={(event) => changeBook("availability", event.target.value === "available")}
                    className="min-h-11 rounded-lg border border-[#ccd5ca] bg-white px-3 py-2"
                  >
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </label>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <TextField
                  id="book-department"
                  label="Department"
                  value={bookForm.department}
                  onChange={(event) => changeBook("department", event.target.value)}
                  maxLength={255}
                />
                <TextField
                  id="book-semester"
                  label="Semester"
                  value={bookForm.semester}
                  onChange={(event) => changeBook("semester", event.target.value)}
                  maxLength={50}
                />
              </div>
              <label className="grid gap-2 text-sm font-bold text-[#536158]" htmlFor="book-description">
                Description
                <textarea
                  id="book-description"
                  value={bookForm.description}
                  onChange={(event) => changeBook("description", event.target.value)}
                  rows={4}
                  className="rounded-lg border border-[#ccd5ca] bg-white px-3 py-2 text-[#17231d]"
                />
              </label>
              <div className="flex gap-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving…" : editingBookId ? "Save changes" : "Create book"}
                </Button>
                {editingBookId && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setEditingBookId(null);
                      setBookForm(initialBookForm);
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>

            {error && <Alert>{error}</Alert>}
            {status && <Alert tone="success">{status}</Alert>}

            {booksError ? (
              <ErrorState
                message={booksError}
                onRetry={() => setBookReload((value) => value + 1)}
              />
            ) : loadingBooks ? (
              <LoadingState label="Loading books…" />
            ) : books.length === 0 ? (
              <EmptyState
                title="No books yet"
                description="Create a book to add it to the library catalog."
              />
            ) : (
              <div className="grid gap-3">
                {books.map((book) => (
                  <article key={book.id} className="rounded-xl border border-[#dde4da] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-extrabold text-libra-green-dark">{book.title}</h3>
                        <p className="mt-1 text-sm text-[#536158]">
                          {book.author} · {book.department || "General"} · {book.semester || "All semesters"}
                        </p>
                        {book.isbn && <p className="mt-1 text-xs text-[#6d7c72]">ISBN {book.isbn}</p>}
                      </div>
                      <div className="flex gap-2">
                        <Button type="button" variant="secondary" onClick={() => startEditBook(book)}>
                          Edit
                        </Button>
                        <Button type="button" variant="secondary" onClick={() => removeBook(book)}>
                          Delete
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>
    </section>
  );
}
