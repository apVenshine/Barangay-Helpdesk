// All fetch calls live here (one api.js for the whole app).
// Online: the Vercel API URL. Locally: falls back to your laptop's Express.
const API = (import.meta.env.VITE_API_URL || "http://localhost:3000") + "/api";

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.status = status; // 0 = could not reach the server
    this.errors = errors; // list of messages from the server (400 responses)
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(API + path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Please check your connection and try again.", 0);
  }
  if (response.status === 204) return null;

  let data = null;
  try {
    data = await response.json();
  } catch {
    // the response had no JSON body
  }
  if (!response.ok) {
    throw new ApiError(
      (data && data.error) || "Something went wrong. Please try again.",
      response.status,
      (data && data.errors) || []
    );
  }
  return data;
}

export function getComplaints({ q = "", status = "", categoryId = "" } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (categoryId) params.set("category_id", categoryId);
  const query = params.toString();
  return request("/complaints" + (query ? "?" + query : ""));
}

export const getComplaint = (id) => request(`/complaints/${encodeURIComponent(id)}`);
export const createComplaint = (data) =>
  request("/complaints", { method: "POST", body: JSON.stringify(data) });
export const updateComplaint = (id, data) =>
  request(`/complaints/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(data) });
export const deleteComplaint = (id) =>
  request(`/complaints/${encodeURIComponent(id)}`, { method: "DELETE" });

// Lookups for dropdowns (read only)
export const getResidents = () => request("/residents");
export const getCategories = () => request("/categories");
export const getStaff = () => request("/staff");
export const getStatuses = () => request("/statuses");
