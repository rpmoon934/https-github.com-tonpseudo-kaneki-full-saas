export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001";

export function api(path) {
  if (!path.startsWith("/")) return `${API_URL}/${path}`;
  return `${API_URL}${path}`;
}
