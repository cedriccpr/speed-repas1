// Espace administrateur : bannière, promo, vidéos « Découvrir », prix et plats épuisés.
import "./admin.css";
import { SITE } from "../data/site.js";
import { esc } from "../utils/format.js";
import {
  configured,
  login,
  logout,
  restoreSession,
  request,
  send,
  uploadVideo,
  uploadPhoto,
  deleteVideoFile,
} from "./api.js";

const $ = (id) => document.getElementById(id);
const UPSERT = { Prefer: "resolution=merge-duplicates,return=minimal" };

// ---- Messages ----

let toastTimer;
function toast(text, error = false) {
  const el = $("toast");
  el.textContent = text;
  el.className = error ? "toast bad" : "toast";
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 4500);
}

const BASE = Object.fromEntries(SITE.menu.flatMap((cat) => cat.i.map((x) => [x[6], x])));
const names = {}; // noms modifiés par l'administrateur
const dishName = (id) => names[id] || BASE[id]?.[0] || "";

// ---- Bannière et promo ----

async function loadBanner() {
  try {
    const rows = await request("/rest/v1/settings?select=key,value");
    const get = (key) => rows.find((r) => r.key === key)?.value?.text;
    $("banner").value = get("banner") ?? "Bienvenue chez Speed Repas";
    $("promo").value = get("promo") ?? "";
  } catch (e) {
    toast(e.message, true);
  }
}

async function saveBanner() {
  try {
    await send(
      "/rest/v1/settings?on_conflict=key",
      "POST",
      [
        { key: "banner", value: { text: $("banner").value.trim() } },
        { key: "promo", value: { text: $("promo").value.trim() } },
      ],
      UPSERT,
    );
    toast("Enregistré ✓");
  } catch (e) {
    toast(e.message, true);
  }
}

// ---- Vidéos ----

async function loadVideos() {
  try {
    const videos = await request("/rest/v1/videos?select=*&order=id.desc");
    $("videoList").innerHTML = videos.length
      ? videos
          .map(
            (v) => `
          <div class="video">
            <video src="${esc(v.url)}" muted playsinline preload="metadata"></video>
            <div>
              <b>${esc(v.title || "Sans titre")}</b><br />
              <small>${v.dish ? "Plat : " + esc(dishName(v.dish)) : "Aucun plat associé"}</small>
            </div>
            <button class="btn danger" data-id="${v.id}" data-url="${esc(v.url)}">Supprimer</button>
          </div>`,
          )
          .join("")
      : '<p class="hint">Aucune vidéo pour le moment.</p>';
  } catch (e) {
    toast(e.message, true);
  }
}

async function publishVideo() {
  const file = $("videoFile").files[0];
  if (!file) return toast("Choisissez une vidéo.", true);
  if (file.size > 50 * 1024 * 1024) return toast("Vidéo trop lourde (50 Mo maximum).", true);

  const button = $("videoSend");
  button.disabled = true;
  toast("Envoi en cours, patientez…");
  try {
    const url = await uploadVideo(file);
    await send(
      "/rest/v1/videos",
      "POST",
      { url, title: $("videoTitle").value.trim(), dish: $("videoDish").value || null },
      { Prefer: "return=minimal" },
    );
    $("videoFile").value = "";
    $("videoTitle").value = "";
    toast("Vidéo publiée ✓");
    loadVideos();
  } catch (e) {
    toast(e.message, true);
  }
  button.disabled = false;
}

async function removeVideo(event) {
  const button = event.target.closest("[data-id]");
  if (!button || !confirm("Supprimer cette vidéo ?")) return;
  try {
    await request(`/rest/v1/videos?id=eq.${button.dataset.id}`, { method: "DELETE" });
    await deleteVideoFile(button.dataset.url).catch(() => {});
    toast("Vidéo supprimée ✓");
    loadVideos();
  } catch (e) {
    toast(e.message, true);
  }
}

// ---- Plats : nom, prix, photo, épuisé, masqué ----

// Réduit la photo (1000 px, JPEG) pour qu'elle se charge vite sur téléphone.
async function compressPhoto(file, max = 1000) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
}

const picture = (url, alt) =>
  url ? `<img src="${esc(url)}" alt="${esc(alt)}" />` : "<span>Aucune photo</span>";

async function loadDishes() {
  try {
    const rows = await request("/rest/v1/dish_overrides?select=*");
    const overrides = Object.fromEntries(rows.map((o) => [o.id, o]));
    rows.forEach((o) => o.name && (names[o.id] = o.name));
    $("dishList").innerHTML = SITE.menu
      .map(
        (cat) => `
        <div class="cat">
          <h3>${esc(cat.t)}</h3>
          <div class="card">
            ${cat.i
              .map((x) => {
                const o = overrides[x[6]] || {};
                const photo = o.photo || x[3] || "";
                return `
                <div class="dish${o.hidden ? " is-hidden" : ""}" data-id="${x[6]}" data-photo="${esc(photo)}">
                  <div class="pic">${picture(photo, x[0])}</div>
                  <div class="body">
                    <input class="f-name" type="text" maxlength="60" value="${esc(o.name || x[0])}" aria-label="Nom du plat" />
                    <div class="line">
                      <input class="f-price" type="number" min="0" step="50" value="${o.price != null ? o.price : x[1]}" aria-label="Prix en FCFA" />
                      <span class="unit">FCFA</span>
                      <label><input class="f-sold" type="checkbox" ${(o.id ? o.sold : x[4]) ? "checked" : ""} /> Épuisé</label>
                      <label><input class="f-hidden" type="checkbox" ${o.hidden ? "checked" : ""} /> Masqué</label>
                    </div>
                    <div class="line">
                      <label class="btn ghost small">Photo<input class="f-file" type="file" accept="image/*" hidden /></label>
                      <button class="btn ghost small remove">Retirer la photo</button>
                      <button class="btn small save">Enregistrer</button>
                    </div>
                  </div>
                </div>`;
              })
              .join("")}
          </div>
        </div>`,
      )
      .join("");
  } catch (e) {
    toast(e.message, true);
  }
}

function filterDishes() {
  const q = $("dishSearch").value.trim().toLowerCase();
  document.querySelectorAll("#dishList .cat").forEach((cat) => {
    let any = false;
    cat.querySelectorAll(".dish").forEach((row) => {
      const text = (
        row.querySelector(".f-name").value +
        " " +
        BASE[row.dataset.id][0]
      ).toLowerCase();
      row.hidden = Boolean(q) && !text.includes(q);
      any = any || !row.hidden;
    });
    cat.hidden = !any;
  });
}

function previewPhoto(event) {
  if (!event.target.classList.contains("f-file")) return;
  const row = event.target.closest(".dish");
  const file = event.target.files[0];
  if (file) row.querySelector(".pic").innerHTML = picture(URL.createObjectURL(file), "Aperçu");
}

async function dishAction(event) {
  const row = event.target.closest(".dish");
  if (!row) return;

  if (event.target.closest(".remove")) {
    row.dataset.photo = "";
    row.querySelector(".f-file").value = "";
    row.querySelector(".pic").innerHTML = picture("", "");
    return toast("Photo retirée : appuyez sur Enregistrer.");
  }

  const button = event.target.closest(".save");
  if (!button) return;

  const id = row.dataset.id;
  const price = parseInt(row.querySelector(".f-price").value, 10);
  const name = row.querySelector(".f-name").value.trim() || BASE[id][0];
  if (Number.isNaN(price) || price < 0) return toast("Prix invalide.", true);

  button.disabled = true;
  try {
    let photo = row.dataset.photo || null;
    const file = row.querySelector(".f-file").files[0];
    if (file) {
      toast("Envoi de la photo…");
      photo = await uploadPhoto(await compressPhoto(file));
    }
    await send(
      "/rest/v1/dish_overrides?on_conflict=id",
      "POST",
      [
        {
          id,
          name: name === BASE[id][0] ? null : name,
          price,
          sold: row.querySelector(".f-sold").checked,
          hidden: row.querySelector(".f-hidden").checked,
          photo,
        },
      ],
      UPSERT,
    );
    names[id] = name;
    row.dataset.photo = photo || "";
    row.querySelector(".f-file").value = "";
    row.querySelector(".f-name").value = name;
    row.classList.toggle("is-hidden", row.querySelector(".f-hidden").checked);
    toast("Enregistré ✓");
  } catch (e) {
    toast(e.message, true);
  }
  button.disabled = false;
}

// ---- Démarrage ----

function start() {
  $("login").hidden = true;
  $("app").hidden = false;
  $("logout").hidden = false;
  $("videoDish").innerHTML =
    '<option value="">Aucun plat</option>' +
    SITE.menu
      .map(
        (cat) =>
          `<optgroup label="${esc(cat.t)}">${cat.i
            .map((x) => `<option value="${x[6]}">${esc(x[0])}</option>`)
            .join("")}</optgroup>`,
      )
      .join("");
  loadBanner();
  loadVideos();
  loadDishes();
  // la session dure une heure : on la renouvelle régulièrement
  setInterval(() => restoreSession().catch(() => {}), 45 * 60 * 1000);
}

document.querySelectorAll(".tabs button").forEach((tab) => {
  tab.onclick = () => {
    document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b === tab));
    ["tab-banner", "tab-videos", "tab-dishes"].forEach(
      (id) => ($(id).hidden = id !== tab.dataset.tab),
    );
  };
});

$("saveBanner").onclick = saveBanner;
$("videoSend").onclick = publishVideo;
$("videoList").onclick = removeVideo;
$("dishList").onclick = dishAction;
$("dishList").onchange = previewPhoto;
$("dishSearch").oninput = filterDishes;
$("logout").onclick = () => {
  logout();
  location.reload();
};
$("loginForm").onsubmit = async (event) => {
  event.preventDefault();
  try {
    await login($("email").value.trim(), $("password").value);
    start();
  } catch (e) {
    toast(e.message, true);
  }
};

if (!configured) {
  $("noConfig").hidden = false;
} else {
  restoreSession()
    .then(start)
    .catch(() => {});
}
