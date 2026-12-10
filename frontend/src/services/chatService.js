import api from "./api";

export async function askLibrary(question, filters = {}) {
  const payload = { question: question.trim() };
  if (filters.department?.trim()) payload.department = filters.department.trim();
  if (filters.semester?.trim()) payload.semester = filters.semester.trim();
  if (filters.resourceType?.trim()) payload.resource_type = filters.resourceType.trim();

  const response = await api.post("/chatbot/query", payload);
  return response.data;
}

export async function getChatHistory(limit = 50) {
  const response = await api.get("/chatbot/history", { params: { limit } });
  return response.data;
}
