export function getClientToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("kaneki_client_token") || "";
}

export function setClientToken(token) {
  if (typeof window === "undefined") return;
  localStorage.setItem("kaneki_client_token", token);
}

export function clearClientToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("kaneki_client_token");
}

export async function clientApi(path, options = {}) {
  const token = getClientToken();
  const res = await fetch("http://localhost:3001/api/client" + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? "Bearer " + token : "",
      ...(options.headers || {})
    }
  });

  return res.json();
}
