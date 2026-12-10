import api from "./api";

export async function getDashboardData() {
  const [booksResponse, resourcesResponse, historyResponse] = await Promise.all([
    api.get("/books", { params: { limit: 100 } }),
    api.get("/resources", { params: { limit: 100 } }),
    api.get("/chatbot/history", { params: { limit: 5 } }),
  ]);

  return {
    books: booksResponse.data,
    resources: resourcesResponse.data,
    history: historyResponse.data,
  };
}
