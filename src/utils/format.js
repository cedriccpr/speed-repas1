// Fonctions utilitaires : échappement HTML, prix, heures, recherche.

export function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");
}
export function f(n) {
  return n.toLocaleString("fr-FR") + " F";
}
export function norm(t) {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
export function t2m(s) {
  var p = String(s).split(":");
  return (+p[0] || 0) * 60 + (+p[1] || 0);
}
export function hh(v) {
  return Math.floor(v / 60) + "h" + ("0" + (v % 60)).slice(-2);
}
export function fmt(d) {
  d = String(d).replace(/\D/g, "");
  return "+" + d.slice(0, 3) + " " + d.slice(3).replace(/(\d{2})(?=\d)/g, "$1 ");
}
export function cn(s) {
  var c = s.t.replace("Nos ", "");
  return c.charAt(0).toUpperCase() + c.slice(1);
}
export var DJ = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
