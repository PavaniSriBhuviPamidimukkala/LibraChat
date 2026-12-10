import api from "./api";

export async function getCatalog({ title = "", author = "", department = "", semester = "" } = {}) {
  const bookParams = {};
  if (title.trim()) bookParams.title = title.trim();
  if (author.trim()) bookParams.author = author.trim();
  if (department.trim()) bookParams.department = department.trim();
  if (semester.trim()) bookParams.semester = semester.trim();
  const hasBookFilters = Object.keys(bookParams).length > 0;
  bookParams.limit = 100;

  const [booksResponse, resourcesResponse] = await Promise.all([
    hasBookFilters
      ? api.get("/books/search", { params: bookParams })
      : api.get("/books", { params: { limit: 100 } }),
    api.get("/resources", { params: { limit: 100 } }),
  ]);

  const books = booksResponse.data.map((book) => ({ ...book, kind: "Book" }));
  const resources = resourcesResponse.data.map((resource) => ({ ...resource, kind: "Resource" }));

  const filteredResources = resources.filter((resource) => {
    const titleMatches = !title.trim()
      || resource.title?.toLowerCase().includes(title.trim().toLowerCase());
    const departmentMatches = !department.trim()
      || resource.department?.toLowerCase().includes(department.trim().toLowerCase());
    const semesterMatches = !semester.trim()
      || resource.semester?.toLowerCase().includes(semester.trim().toLowerCase());
    return titleMatches && departmentMatches && semesterMatches;
  });

  return [...books, ...filteredResources];
}
