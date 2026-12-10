import api from "./api";

export async function getBooks() {
  const response = await api.get("/books", { params: { limit: 100 } });
  return response.data;
}

export async function createBook(book) {
  const response = await api.post("/books", book);
  return response.data;
}

export async function updateBook(bookId, book) {
  const response = await api.put(`/books/${bookId}`, book);
  return response.data;
}

export async function deleteBook(bookId) {
  await api.delete(`/books/${bookId}`);
}
