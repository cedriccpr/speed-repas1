// Accès à Supabase : connexion de l'administrateur, base de données, stockage des vidéos.
import { SB_URL, SB_KEY } from "../config.js";

const SESSION_KEY = "sr_admin_refresh";
let token = null;

export const configured = SB_URL.startsWith("http") && SB_KEY !== "";

function headers(extra = {}) {
  const h = { apikey: SB_KEY, ...extra };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export async function request(path, options = {}) {
  const res = await fetch(SB_URL + path, { ...options, headers: headers(options.headers) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

export function send(path, method, body, extra = {}) {
  return request(path, {
    method,
    headers: { "Content-Type": "application/json", ...extra },
    body: JSON.stringify(body),
  });
}

async function grant(type, body) {
  const res = await fetch(`${SB_URL}/auth/v1/token?grant_type=${type}`, {
    method: "POST",
    headers: { apikey: SB_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.msg || "Connexion refusée");
  }
  token = data.access_token;
  localStorage.setItem(SESSION_KEY, data.refresh_token);
}

export const login = (email, password) => grant("password", { email, password });

export function restoreSession() {
  const saved = localStorage.getItem(SESSION_KEY);
  if (!saved) return Promise.reject(new Error("Aucune session"));
  return grant("refresh_token", { refresh_token: saved });
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
  token = null;
}

// ---- Vidéos de l'onglet Découvrir ----

async function upload(bucket, body, ext, type) {
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const res = await fetch(`${SB_URL}/storage/v1/object/${bucket}/${name}`, {
    method: "POST",
    headers: headers({ "Content-Type": type }),
    body,
  });
  if (!res.ok) throw new Error(await res.text());
  return `${SB_URL}/storage/v1/object/public/${bucket}/${name}`;
}

export function uploadVideo(file) {
  const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
  return upload("videos", file, ext, file.type || "video/mp4");
}

export function uploadPhoto(blob) {
  return upload("photos", blob, "jpg", "image/jpeg");
}

export function deleteVideoFile(url) {
  const name = url.split("/videos/").pop();
  return request(`/storage/v1/object/videos/${name}`, { method: "DELETE" });
}
