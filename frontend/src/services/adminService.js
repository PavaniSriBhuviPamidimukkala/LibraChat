import api from "./api";

export async function uploadResource({ file, title, department, semester, type }) {
  const form = new FormData();
  form.append("file", file);
  form.append("title", title);
  form.append("department", department);
  form.append("semester", semester);
  form.append("type", type);

  const response = await api.post("/resources/upload", form);
  return response.data;
}

export async function getResources() {
  const response = await api.get("/resources", { params: { limit: 100 } });
  return response.data;
}

export async function createResource(resource) {
  const response = await api.post("/resources", resource);
  return response.data;
}

export async function updateResource(resourceId, resource) {
  const response = await api.put(`/resources/${resourceId}`, resource);
  return response.data;
}

export async function deleteResource(resourceId) {
  await api.delete(`/resources/${resourceId}`);
}
