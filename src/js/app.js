// Logique du site : carte, panier, recherche, navigation, langue.
import { SITE } from "../data/site.js";
import { SB_URL, SB_KEY } from "../config.js";
import { esc, f, norm, t2m, hh, fmt, cn, DJ } from "../utils/format.js";
import { EN, WP, dtr } from "../i18n/translations.js";

var D = SITE.menu;
var IDX = {};
D.forEach(function (s) {
  s.i.forEach(function (x) {
    IDX[x[6]] = x;
  });
});
var FAV = {};
try {
  (JSON.parse(localStorage.getItem("sr_fav")) || []).forEach(function (i) {
    FAV[i] = 1;
  });
} catch (e) {}
var W = SITE.contact.wa;
// Photos et vidéos des plats : une entrée par plat (vide = emplacement réservé)
var PH = {};
D.forEach(function (s) {
  s.i.forEach(function (x) {
    if (x[3]) PH[x[6]] = x[3];
  });
});
var SHOW_EMPTY = true;
function th(x) {
  var m = x[3] || "";
  if (!m) return SHOW_EMPTY ? '<div class="th"><span>Photo</span></div>' : "";
  var v = /^data:video|\.(mp4|webm|mov)(\?|$)/i.test(m);
  return (
    '<div class="th f" data-n="' +
    x[6] +
    '">' +
    (v
      ? '<video src="' + m + '" muted playsinline preload="metadata"></video>'
      : '<img src="' + m + '" alt="' + esc(x[0]) + '" loading="lazy">') +
    "</div>"
  );
}
document.getElementById("nav").innerHTML = D.map(function (s) {
  return '<a href="#' + s.id + '">' + cn(s) + "</a>";
}).join("");
document.getElementById("menu").innerHTML = D.map(function (s, si) {
  return (
    '<section id="' +
    s.id +
    '"><h2>' +
    s.t +
    "</h2><ul>" +
    s.i
      .map(function (x, xi) {
        var u = x[6];
        var t = th(x);
        return (
          '<li data-x="' +
          xi +
          '"' +
          (t ? "" : ' class="nt"') +
          ">" +
          t +
          '<div class="tx"><b>' +
          esc(x[0]) +
          "</b>" +
          (x[2] ? "<small>" + esc(x[2]) + "</small>" : "") +
          '</div><span class="p">' +
          f(x[1]) +
          "</span>" +
          (x[4]
            ? '<span class="sold">Épuisé</span>'
            : '<button class="o" data-k="' +
              u +
              '" aria-label="Ajouter ' +
              esc(x[0]) +
              ' au panier">+</button>') +
          '<button class="fv' +
          (FAV[u] ? " on" : "") +
          '" data-fv="' +
          u +
          '" aria-label="Favori">' +
          (FAV[u] ? "♥" : "♡") +
          "</button></li>"
        );
      })
      .join("") +
    "</ul></section>"
  );
}).join("");
var C = {};
try {
  C = JSON.parse(localStorage.getItem("sr_cart") || "{}") || {};
} catch (e) {
  C = {};
}
var fab = document.getElementById("fab"),
  cart = document.getElementById("cart"),
  ov = document.getElementById("ov"),
  note = document.getElementById("note"),
  send = document.getElementById("send");
function it(k) {
  return IDX[k];
}
function ks() {
  return Object.keys(C).filter(function (k) {
    return C[k] > 0 && it(k) && !it(k).h;
  });
}
function wa() {
  var t = 0,
    l = ks().map(function (k) {
      var x = it(k);
      t += C[k] * x[1];
      return "- " + C[k] + " x " + x[0] + " (" + f(C[k] * x[1]) + ")";
    });
  var m = "Bonjour Speed Repas, je voudrais commander :\n" + l.join("\n") + "\nTotal : " + f(t);
  var nm = document.getElementById("name").value.trim();
  if (nm) m += "\nNom : " + nm;
  m += "\nAdresse de livraison : " + note.value.trim();
  return "https://wa.me/" + W + "?text=" + encodeURIComponent(m);
}

// ---- Panier ----
function draw() {
  var n = 0,
    t = 0,
    h = ks()
      .map(function (k) {
        var x = it(k),
          q = C[k];
        n += q;
        t += q * x[1];
        return (
          '<div class="r"><div><b>' +
          esc(x[0]) +
          "</b><br><small>" +
          f(x[1]) +
          '</small></div><div class="q"><button data-m="' +
          k +
          '" aria-label="Retirer">−</button><span>' +
          q +
          '</span><button data-a="' +
          k +
          '" aria-label="Ajouter">+</button></div></div>'
        );
      })
      .join("");
  document.getElementById("items").innerHTML = h || emp();
  document.getElementById("total").textContent = f(t);
  document.getElementById("cnt").textContent = n;
  var ok = n > 0 && note.value.trim().length >= 5;
  send.href = wa();
  send.classList.toggle("off", !ok);
  document.getElementById("hint").hidden = ok || n === 0;
  var sl = n > 0 ? sgl() : [],
    sg = document.getElementById("sug");
  sg.hidden = !sl.length;
  sg.innerHTML = sl.length
    ? "<b>Ajoutez aussi ?</b><div>" +
      sl
        .map(function (x) {
          return (
            '<button class="sg" data-k="' +
            x[6] +
            '">+ ' +
            esc(x[0]) +
            " · " +
            f(x[1]) +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    : "";
  try {
    localStorage.setItem("sr_cart", JSON.stringify(C));
  } catch (e) {}
}
function tog(o) {
  cart.classList.toggle("open", o);
  ov.hidden = !o;
}
function add(k, d) {
  C[k] = Math.max(0, (C[k] || 0) + d);
  draw();
}
document.addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.k) {
    add(b.dataset.k, 1);
    fab.classList.remove("bump");
    void fab.offsetWidth;
    fab.classList.add("bump");
  } else if (b.dataset.fv) tf(b.dataset.fv, b);
  else if (b.dataset.re !== undefined) {
    var L2 = null;
    try {
      L2 = JSON.parse(localStorage.getItem("sr_last"));
    } catch (e) {}
    if (L2) {
      C = {};
      Object.keys(L2).forEach(function (i) {
        if (IDX[i] && !IDX[i][4] && !IDX[i].h && L2[i] > 0) C[i] = L2[i];
      });
      draw();
    }
  } else if (b.dataset.a) add(b.dataset.a, 1);
  else if (b.dataset.m) add(b.dataset.m, -1);
  else if (b.id === "fab") tog(true);
  else if (b.id === "cl") tog(false);
  else if (b.id === "clr") {
    C = {};
    draw();
  }
});
ov.onclick = function () {
  tog(false);
};
note.oninput = draw;
document.getElementById("name").oninput = function () {
  send.href = wa();
};
send.onclick = function (e) {
  if (send.classList.contains("off")) e.preventDefault();
  else {
    try {
      localStorage.setItem("sr_last", JSON.stringify(C));
    } catch (x) {}
  }
};
var lb = document.getElementById("lb");
document.addEventListener("click", function (e) {
  var t = e.target.closest && e.target.closest(".th.f");
  if (t) {
    var m = PH[t.dataset.n];
    lb.innerHTML = /^data:video|\.(mp4|webm|mov)(\?|$)/i.test(m)
      ? '<video src="' + m + '" controls autoplay playsinline></video>'
      : '<img src="' + m + '" alt="">';
    lb.hidden = false;
  } else if (e.target === lb) {
    lb.hidden = true;
    lb.innerHTML = "";
  }
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    lb.hidden = true;
    lb.innerHTML = "";
  }
});

// ---- Navigation, menu latéral et horaires ----
var NV = document.getElementById("nav"),
  NA = NV.querySelectorAll("a"),
  SEC = D.map(function (s) {
    return document.getElementById(s.id);
  }),
  lock = 0;
function act(id) {
  Array.prototype.forEach.call(NA, function (a) {
    var on = a.getAttribute("href") === "#" + id;
    a.classList.toggle("on", on);
    if (on)
      NV.scrollTo({
        left: a.offsetLeft - NV.clientWidth / 2 + a.offsetWidth / 2,
        behavior: "smooth",
      });
  });
}
function spy() {
  if (Date.now() < lock) return;
  var y = window.innerHeight * 0.3,
    cur = "";
  SEC.forEach(function (e, i) {
    if (!e.hidden && e.getBoundingClientRect().top <= y) cur = D[i].id;
  });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4)
    cur = D[D.length - 1].id;
  act(cur);
}
NV.addEventListener("click", function (e) {
  var a = e.target.closest("a");
  if (a) {
    lock = Date.now() + 1000;
    act(a.getAttribute("href").slice(1));
  }
});
window.addEventListener("scroll", spy, { passive: true });
spy();
var MN = document.getElementById("mn"),
  MB = document.getElementById("mb");
function mnv(id) {
  ["v0", "v1", "v2", "v3"].forEach(function (v) {
    document.getElementById(v).hidden = v !== id;
  });
  document.getElementById("mtt").textContent = {
    v0: "Menu",
    v1: "À propos",
    v2: "Contacts",
    v3: "Avis des clients",
  }[id];
  MB.hidden = id === "v0";
  MN.scrollTop = 0;
}
function mno(o) {
  MN.classList.toggle("open", o);
  MN.setAttribute("aria-hidden", o ? "false" : "true");
  if (o) mnv("v0");
}
document.getElementById("bg").onclick = function () {
  mno(true);
};
document.getElementById("mc").onclick = function () {
  mno(false);
};
MB.onclick = function () {
  mnv("v0");
};
Array.prototype.forEach.call(MN.querySelectorAll(".mo"), function (b) {
  b.onclick = function () {
    mnv(b.dataset.v);
  };
});

function oh() {
  var n = new Date(),
    d = n.getUTCDay(),
    m = n.getUTCHours() * 60 + n.getUTCMinutes(),
    H = SITE.hours,
    h = H[d],
    on = false,
    t,
    o = t2m(h.o),
    c = t2m(h.c);
  function nx() {
    for (var i = 1; i <= 7; i++) {
      var k = (d + i) % 7;
      if (!H[k].x)
        return "ouvre " + (i === 1 ? "demain" : DJ[k].toLowerCase()) + " à " + hh(t2m(H[k].o));
    }
    return "ouvre bientôt";
  }
  if (SITE.closed) t = "Fermé · " + (SITE.closedMsg || "fermeture exceptionnelle");
  else if (h.x) t = "Fermé aujourd’hui · " + nx();
  else if (m >= o && m < c) {
    on = true;
    t = "Ouvert · jusqu’à " + hh(c) + (c - m <= 30 ? " (ferme bientôt)" : "");
  } else if (m < o) t = "Fermé · ouvre à " + hh(o);
  else t = "Fermé · " + nx();
  Array.prototype.forEach.call(document.querySelectorAll(".bd"), function (b) {
    b.textContent = t;
    b.className = "bd " + (on ? "on" : "off");
  });
}
function hrsRender() {
  document.getElementById("hrs").innerHTML = [1, 2, 3, 4, 5, 6, 0]
    .map(function (d) {
      var h = SITE.hours[d];
      return (
        '<div data-d="' +
        d +
        '"><span>' +
        DJ[d] +
        "</span><b>" +
        (h.x ? "Fermé" : hh(t2m(h.o)) + " – " + hh(t2m(h.c))) +
        "</b></div>"
      );
    })
    .join("");
  var td = document.querySelector('.hrs [data-d="' + new Date().getUTCDay() + '"]');
  if (td) td.classList.add("td");
}
function fhs() {
  var R = [1, 2, 3, 4, 5, 6, 0],
    S = {},
    best = "",
    mx = 0;
  function key(h) {
    return h.x ? "x" : h.o + "-" + h.c;
  }
  function lab(h) {
    return h.x ? "fermé" : hh(t2m(h.o)) + " – " + hh(t2m(h.c));
  }
  R.forEach(function (d) {
    var k = key(SITE.hours[d]);
    S[k] = (S[k] || 0) + 1;
    if (S[k] > mx) {
      mx = S[k];
      best = k;
    }
  });
  var ref =
    SITE.hours[
      R.filter(function (d) {
        return key(SITE.hours[d]) === best;
      })[0]
    ];
  var o = R.filter(function (d) {
    return key(SITE.hours[d]) !== best;
  }).map(function (d) {
    return DJ[d] + " " + lab(SITE.hours[d]);
  });
  return "Tous les jours " + lab(ref) + (o.length ? " sauf " + o.join(", ") : "");
}
function ctk() {
  var K = SITE.contact;
  Array.prototype.forEach.call(document.querySelectorAll("[data-ct]"), function (a) {
    var k = a.dataset.ct,
      u = "#";
    if (k === "wa")
      u =
        "https://wa.me/" +
        K.wa +
        (a.dataset.msg ? "?text=" + encodeURIComponent(a.dataset.msg) : "");
    else if (k === "tel") u = "tel:+" + K.tel;
    else if (k === "mail") u = "mailto:" + K.mail;
    else u = /^https?:\/\//i.test(K[k] || "") ? K[k] : "#";
    a.href = u;
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-tx]"), function (e) {
    var k = e.dataset.tx;
    e.textContent = k === "wa" || k === "tel" ? fmt(K[k]) : K[k];
  });
}
function abt() {
  var A = SITE.about;
  document.getElementById("abl").textContent = A.lead;
  document.getElementById("abb").innerHTML = A.body
    .split(/\n\s*\n/)
    .map(function (p) {
      return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>";
    })
    .join("");
  document.getElementById("abc").innerHTML = D.map(function (s) {
    return "<span>" + esc(cn(s)) + "</span>";
  }).join("");
  document.getElementById("abg").innerHTML = (A.groups || [])
    .map(function (g) {
      return (
        '<div class="ag"><h4>' +
        esc(g.t) +
        '</h4><div class="agg">' +
        (g.items || [])
          .map(function (x) {
            return '<div class="agi"><i>✓</i><span>' + esc(x) + "</span></div>";
          })
          .join("") +
        "</div></div>"
      );
    })
    .join("");
  document.getElementById("abr").hidden = !A.reserve;
}
function rvw() {
  var R = SITE.reviews || [];
  document.getElementById("rvl").innerHTML = R.length
    ? R.map(function (r) {
        var k = Math.max(1, Math.min(5, +r.r || 5));
        return (
          '<div class="rv"><div class="st">' +
          "★".repeat(k) +
          "<i>" +
          "★".repeat(5 - k) +
          "</i></div><p>“" +
          esc(r.t) +
          "”</p><b>" +
          esc(r.n) +
          "</b></div>"
        );
      }).join("")
    : "<p>Les premiers avis arrivent bientôt.</p>";
}
function tf(id, b) {
  if (FAV[id]) delete FAV[id];
  else FAV[id] = 1;
  try {
    localStorage.setItem("sr_fav", JSON.stringify(Object.keys(FAV)));
  } catch (e) {}
  b.classList.toggle("on", !!FAV[id]);
  b.textContent = FAV[id] ? "♥" : "♡";
  if (cat === "__fav") filt();
}
function sgl() {
  var out = [];
  D.forEach(function (s) {
    s.i.forEach(function (x) {
      if (x[5] && !x[4] && !x.h && !(C[x[6]] > 0)) out.push(x);
    });
  });
  if (!out.length) {
    var hd = false,
      bv = null;
    D.forEach(function (s) {
      if (s.id === "boissons") {
        bv = s;
        s.i.forEach(function (x) {
          if (C[x[6]] > 0) hd = true;
        });
      }
    });
    if (bv && !hd)
      out = bv.i
        .filter(function (x) {
          return !x[4];
        })
        .slice()
        .sort(function (a, b) {
          return a[1] - b[1];
        })
        .slice(0, 4);
  }
  return out.slice(0, 5);
}
function emp() {
  var L = null;
  try {
    L = JSON.parse(localStorage.getItem("sr_last"));
  } catch (e) {}
  var k = L
    ? Object.keys(L).filter(function (i) {
        return L[i] > 0 && IDX[i] && !IDX[i][4] && !IDX[i].h;
      })
    : [];
  var h = '<p class="empty">Votre panier est vide.</p>';
  if (k.length)
    h +=
      '<div class="last"><b>Votre dernière commande</b><p>' +
      k
        .slice(0, 4)
        .map(function (i) {
          return L[i] + " × " + esc(IDX[i][0]);
        })
        .join(", ") +
      (k.length > 4 ? "…" : "") +
      '</p><button class="btn main" data-re>Commander à nouveau</button></div>';
  return h;
}
ctk();
abt();
rvw();
hrsRender();
document.getElementById("fh").textContent = fhs();
oh();
setInterval(oh, 60000);
if (SITE.promo) {
  var pe = document.getElementById("promo");
  pe.textContent = SITE.promo;
  pe.hidden = false;
}

// ---- Recherche et filtres ----
var Q = document.getElementById("q"),
  QX = document.getElementById("qx"),
  PM = document.getElementById("pm"),
  SO = document.getElementById("so"),
  RC = document.getElementById("rc"),
  RS = document.getElementById("rs"),
  NO = document.getElementById("none"),
  FC = document.getElementById("fc"),
  cat = "";
FC.innerHTML =
  '<button class="fch on" data-c="">Tout</button><button class="fch" data-c="__fav">♥ Favoris</button>' +
  D.map(function (s) {
    return '<button class="fch" data-c="' + s.id + '">' + cn(s) + "</button>";
  }).join("");
function filt() {
  var q = norm(Q.value.trim()),
    pm = +PM.value,
    so = SO.value,
    n = 0;
  QX.hidden = !Q.value;
  SEC.forEach(function (sec, si) {
    var ul = sec.querySelector("ul"),
      lis = Array.prototype.slice.call(ul.children),
      vis = 0;
    lis.forEach(function (li) {
      var x = D[si].i[li.dataset.x],
        ok =
          !x.h &&
          (!cat || (cat === "__fav" ? !!FAV[x[6]] : cat === D[si].id)) &&
          (!pm || x[1] <= pm) &&
          (!q ||
            norm(
              x[0] +
                " " +
                (x[2] || "") +
                " " +
                cn(D[si]) +
                (LGC === "en"
                  ? " " + dtr(x[0]) + " " + dtr(x[2] || "") + " " + (EN[cn(D[si])] || "")
                  : ""),
            ).indexOf(q) > -1);
      li.hidden = !ok;
      if (ok) {
        vis++;
        n++;
      }
    });
    lis
      .sort(function (a, b) {
        var xa = D[si].i[a.dataset.x],
          xb = D[si].i[b.dataset.x],
          k = a.dataset.x - b.dataset.x;
        return so === "a" ? xa[1] - xb[1] || k : so === "d" ? xb[1] - xa[1] || k : k;
      })
      .forEach(function (l) {
        ul.appendChild(l);
      });
    sec.hidden = !vis;
  });
  var on = !!(q || cat || pm || so);
  RC.textContent = on ? n + (n > 1 ? " plats trouvés" : " plat trouvé") : "";
  RS.hidden = !on;
  NO.hidden = n > 0;
}
function resetF() {
  Q.value = "";
  PM.value = "0";
  SO.value = "";
  cat = "";
  Array.prototype.forEach.call(FC.children, function (c, i) {
    c.classList.toggle("on", i === 0);
  });
  filt();
}
Q.addEventListener("input", filt);
PM.onchange = filt;
SO.onchange = filt;
RS.onclick = resetF;
QX.onclick = function () {
  Q.value = "";
  filt();
  Q.focus();
};
FC.addEventListener("click", function (e) {
  var b = e.target.closest(".fch");
  if (!b) return;
  cat = b.dataset.c;
  Array.prototype.forEach.call(FC.children, function (c) {
    c.classList.toggle("on", c === b);
  });
  filt();
});
NV.addEventListener(
  "click",
  function () {
    if (document.querySelector("#menu section[hidden]")) resetF();
  },
  true,
);
filt();
draw();

// ---- Barre du bas, Découvrir et Compte ----
var DW = document.getElementById("dw"),
  AC = document.getElementById("ac"),
  AN = document.getElementById("an"),
  AA = document.getElementById("aa"),
  MUT = true,
  TB = Array.prototype.slice.call(document.querySelectorAll(".tb[data-t]")),
  DV = SITE.discover || [];
DW.innerHTML = DV.length
  ? DV.map(function (v) {
      var x = IDX[v.k];
      if (x && x.h) x = null;
      return (
        '<div class="dv"><video src="' +
        esc(v.v) +
        '" loop muted playsinline preload="metadata"></video><button class="dvm" aria-label="Son">🔇</button><div class="dvi"><b>' +
        esc(v.t || "") +
        "</b>" +
        (x
          ? "<span>" +
            esc(x[0]) +
            " · " +
            f(x[1]) +
            "</span>" +
            (x[4]
              ? "<em>Épuisé</em>"
              : '<button class="dvb" data-k="' + x[6] + '">+ Ajouter au panier</button>')
          : "") +
        "</div></div>"
      );
    }).join("")
  : '<div class="dve"><p>Les vidéos de Speed Repas arrivent bientôt.</p></div>';
var IO =
  window.IntersectionObserver &&
  new IntersectionObserver(
    function (es) {
      es.forEach(function (e) {
        var v = e.target.querySelector("video");
        if (!v) return;
        if (e.isIntersecting && !DW.hidden) {
          v.muted = MUT;
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else v.pause();
      });
    },
    { root: DW, threshold: 0.65 },
  );
if (IO)
  Array.prototype.forEach.call(DW.querySelectorAll(".dv"), function (d) {
    IO.observe(d);
  });
DW.addEventListener("click", function (e) {
  var m = e.target.closest(".dvm");
  if (m) {
    MUT = !MUT;
    Array.prototype.forEach.call(DW.querySelectorAll("video"), function (v) {
      v.muted = MUT;
    });
    Array.prototype.forEach.call(DW.querySelectorAll(".dvm"), function (b) {
      b.textContent = MUT ? "🔇" : "🔊";
    });
    return;
  }
  var v = e.target.closest("video");
  if (v) {
    if (v.paused) v.play();
    else v.pause();
  }
});
function acr() {
  var L = null;
  try {
    L = JSON.parse(localStorage.getItem("sr_last"));
  } catch (e) {}
  var k = L
      ? Object.keys(L).filter(function (i) {
          return L[i] > 0 && IDX[i] && !IDX[i][4] && !IDX[i].h;
        })
      : [],
    fv = Object.keys(FAV).filter(function (i) {
      return IDX[i] && !IDX[i].h;
    });
  document.getElementById("al").innerHTML =
    '<div class="lab" style="margin-top:22px">Ma dernière commande</div>' +
    (k.length
      ? '<div class="rv"><p>' +
        k
          .map(function (i) {
            return L[i] + " × " + esc(IDX[i][0]);
          })
          .join(", ") +
        '</p><button class="btn main" data-re>Commander à nouveau</button></div>'
      : "<p>Aucune commande pour l’instant.</p>") +
    '<div class="lab">Mes favoris</div>' +
    (fv.length
      ? '<div class="chips">' +
        fv
          .map(function (i) {
            return "<span>" + esc(IDX[i][0]) + "</span>";
          })
          .join("") +
        "</div>"
      : "<p>Touchez le cœur ♡ à côté d’un plat pour l’ajouter ici.</p>");
}
document.getElementById("al").addEventListener("click", function (e) {
  if (e.target.closest("[data-re]")) tog(true);
});
try {
  var AS = JSON.parse(localStorage.getItem("sr_acc") || "null");
  if (AS) {
    AN.value = AS.n || "";
    AA.value = AS.a || "";
    document.getElementById("name").value = AS.n || "";
    note.value = AS.a || "";
    draw();
  }
} catch (e) {}
document.getElementById("as").onclick = function () {
  try {
    localStorage.setItem("sr_acc", JSON.stringify({ n: AN.value.trim(), a: AA.value.trim() }));
  } catch (e) {}
  document.getElementById("name").value = AN.value.trim();
  note.value = AA.value.trim();
  draw();
  var b = this;
  b.textContent = "Enregistré ✓";
  setTimeout(function () {
    b.textContent = "Enregistrer";
  }, 1500);
};
function tab(t) {
  DW.hidden = t !== "disc";
  AC.hidden = t !== "acc";
  TB.forEach(function (b) {
    b.classList.toggle("on", b.dataset.t === t);
  });
  if (t === "acc") acr();
  if (t !== "disc")
    Array.prototype.forEach.call(DW.querySelectorAll("video"), function (v) {
      v.pause();
    });
}
TB.forEach(function (b) {
  b.onclick = function () {
    var t = b.dataset.t;
    if (t === "home" && DW.hidden && AC.hidden) window.scrollTo({ top: 0, behavior: "smooth" });
    tab(t);
  };
});

// ---- Langue (FR / EN) ----
var LGC = "fr";
try {
  LGC = localStorage.getItem("sr_lang") === "en" ? "en" : "fr";
} catch (e) {}
var lbusy = false;
function tn(n) {
  var p = n.parentElement;
  if (!p || p.closest("script,style,.lgm,.lgb")) return;
  if (n.__t !== undefined && n.nodeValue === n.__t) return;
  var o = n.nodeValue;
  n.__f = o;
  n.__t = undefined;
  if (LGC !== "en") return;
  var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(o),
    k = m[2],
    r = EN[k],
    q;
  if (!k) return;
  if (r === undefined) {
    if ((q = /^(\d+) plats? trouvés?$/.exec(k)))
      r = q[1] + (q[1] > 1 ? " dishes" : " dish") + " found";
    else if ((q = /^Jusqu’à (.+)$/.exec(k))) r = "Up to " + q[1];
    else if (p.closest(".bd,#fh,.hrs"))
      r = WP.reduce(function (a, w) {
        return a.split(w[0]).join(w[1]);
      }, k);
    else if (p.closest(".tx,.r,.sg,.dvi,#al,.last")) r = dtr(k);
    else return;
  }
  n.__t = m[1] + r + m[3];
  n.nodeValue = n.__t;
}
function twalk(root) {
  if (root.nodeType === 3) {
    tn(root);
    return;
  }
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
    n;
  while ((n = w.nextNode())) tn(n);
}
function tat() {
  ["placeholder", "aria-label"].forEach(function (a) {
    Array.prototype.forEach.call(document.querySelectorAll("[" + a + "]"), function (e) {
      var k = "_f" + a;
      if (e[k] === undefined) e[k] = e.getAttribute(a);
      var o = e[k];
      e.setAttribute(a, LGC === "en" && EN[o] ? EN[o] : o);
    });
  });
}
function setLang(l) {
  LGC = l;
  lbusy = true;
  document.documentElement.lang = l;
  filt();
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
    n;
  while ((n = w.nextNode())) {
    if (n.__t !== undefined && n.nodeValue === n.__t) {
      n.nodeValue = n.__f;
      n.__t = undefined;
    }
    tn(n);
  }
  tat();
  document.getElementById("lgb").textContent = l.toUpperCase();
  Array.prototype.forEach.call(document.querySelectorAll(".lgm button"), function (b) {
    b.classList.toggle("on", b.dataset.l === l);
  });
  try {
    localStorage.setItem("sr_lang", l);
  } catch (e) {}
  lbusy = false;
}
new MutationObserver(function (ms) {
  if (lbusy || LGC !== "en") return;
  lbusy = true;
  ms.forEach(function (m) {
    if (m.type === "characterData") tn(m.target);
    else Array.prototype.forEach.call(m.addedNodes, twalk);
  });
  lbusy = false;
}).observe(document.body, { childList: true, subtree: true, characterData: true });

// ---- Bannière défilante ----
var BT = SITE.banner === undefined ? "Bienvenue chez Speed Repas" : String(SITE.banner),
  BN = document.getElementById("bn");
if (BT.trim()) {
  var BS = document.getElementById("bns");
  BS.textContent = BT;
  BS.style.animationDuration = Math.max(8, (30 + BT.length) * 0.17) + "s";
} else BN.hidden = true;

// ---- Synchronisation Supabase ----
function sb(p) {
  return fetch(SB_URL + "/rest/v1/" + p, {
    headers: { apikey: SB_KEY },
  })
    .then(function (r) {
      return r.ok ? r.json() : [];
    })
    .catch(function () {
      return [];
    });
}
function rdv() {
  DW.innerHTML = DV.length
    ? DV.map(function (v) {
        var x = IDX[v.k];
        if (x && x.h) x = null;
        return (
          '<div class="dv"><video src="' +
          esc(v.v) +
          '" loop muted playsinline preload="metadata"></video><button class="dvm" aria-label="Son">🔇</button><div class="dvi"><b>' +
          esc(v.t || "") +
          "</b>" +
          (x
            ? "<span>" +
              esc(x[0]) +
              " · " +
              f(x[1]) +
              "</span>" +
              (x[4]
                ? "<em>Épuisé</em>"
                : '<button class="dvb" data-k="' + x[6] + '">+ Ajouter au panier</button>')
            : "") +
          "</div></div>"
        );
      }).join("")
    : '<div class="dve"><p>Les vidéos de Speed Repas arrivent bientôt.</p></div>';
  if (IO)
    Array.prototype.forEach.call(DW.querySelectorAll(".dv"), function (d) {
      IO.observe(d);
    });
}
function ovr(O) {
  O.forEach(function (o) {
    var x = IDX[o.id];
    if (!x) return;
    if (o.price != null) x[1] = o.price;
    if (o.name) x[0] = o.name;
    if (o.photo) {
      x[3] = o.photo;
      PH[x[6]] = o.photo;
    }
    x[4] = o.sold ? 1 : 0;
    x.h = !!o.hidden;
  });
  SEC.forEach(function (sec, si) {
    Array.prototype.forEach.call(sec.querySelectorAll("li"), function (li) {
      var x = D[si].i[li.dataset.x],
        p = li.querySelector(".p"),
        b = li.querySelector(".o"),
        s = li.querySelector(".sold"),
        nm = li.querySelector(".tx b"),
        pic = li.querySelector(".th");
      if (p) p.textContent = f(x[1]);
      if (nm) nm.textContent = x[0];
      if (pic && x[3]) {
        var tmp = document.createElement("div");
        tmp.innerHTML = th(x);
        pic.replaceWith(tmp.firstChild);
      }
      if (x[4] && b) {
        var e = document.createElement("span");
        e.className = "sold";
        e.textContent = "Épuisé";
        b.replaceWith(e);
      } else if (!x[4] && s) {
        var n = document.createElement("button");
        n.className = "o";
        n.dataset.k = x[6];
        n.setAttribute("aria-label", "Ajouter " + x[0] + " au panier");
        n.textContent = "+";
        s.replaceWith(n);
      }
    });
  });
  draw();
  filt();
  rdv();
}
if (SB_URL.indexOf("http") === 0) {
  sb("settings?select=key,value").then(function (R) {
    R.forEach(function (r) {
      var t = ((r.value && r.value.text) || "").trim();
      if (r.key === "banner") {
        if (t) {
          document.getElementById("bns").textContent = t;
          document.getElementById("bns").style.animationDuration =
            Math.max(8, (30 + t.length) * 0.17) + "s";
          BN.hidden = false;
        } else BN.hidden = true;
      }
      if (r.key === "promo") {
        var pe = document.getElementById("promo");
        pe.textContent = t;
        pe.hidden = !t;
      }
    });
  });
  sb("videos?select=url,title,dish&order=id.desc").then(function (V) {
    DV = V.map(function (v) {
      return { v: v.url, t: v.title, k: v.dish };
    });
    rdv();
  });
  sb("dish_overrides?select=*").then(ovr);
}
var LM = document.getElementById("lgm");
document.getElementById("lgb").onclick = function (e) {
  e.stopPropagation();
  LM.hidden = !LM.hidden;
};
LM.onclick = function (e) {
  var b = e.target.closest("button");
  if (b) {
    setLang(b.dataset.l);
    LM.hidden = true;
  }
};
document.addEventListener("click", function () {
  LM.hidden = true;
});
setLang(LGC);
