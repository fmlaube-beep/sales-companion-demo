// Kern der Handy-App: Hilfen, Zustand, Navigation, Looks, Diktate ohne Netz (aus app.js herausgelöst, Audit F7).
// Companion · Handy-App (Demo). Ohne Build-Schritt, ohne Abhängigkeiten.
// Bildschirme: Anmelden, Heute, Kunden, Termin wählen, Diktat, Termin.

export const app = document.getElementById("app");
export const nav = document.getElementById("nav");

/** HTML-sicherer Text */
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export async function api(pfad, optionen = {}) {
  const res = await fetch(pfad, {
    credentials: "same-origin",
    ...optionen,
    headers:
      optionen.body && !(optionen.body instanceof Blob)
        ? { "content-type": "application/json", ...optionen.headers }
        : optionen.headers,
  });
  if (res.status === 401) {
    location.hash = "#anmelden";
    throw new Error("Bitte zuerst anmelden.");
  }
  const daten = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(daten.fehler || "Das hat nicht geklappt. Bitte noch einmal versuchen.");
  return daten;
}

export const datum = (d) =>
  d ? new Date(d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }) : "";

export let ROLLE = null; // aus /api/ich, für die Navigation
export let MODULE = []; // eingeschaltete Ausbau-Module des Mandanten (Migration 0011)
export const FUEHRUNG = ["fuehrung", "vertriebsleitung"];
export const SYM = {
  tagebuch: '<rect x="5" y="4" width="14" height="16" rx="1"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  heute: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
  kunden: '<path d="M4 20V8l8-4 8 4v12"/><path d="M9 20v-6h6v6"/>',
  coach:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M12 13v4M8 20h8M16 6h3v2a3 3 0 0 1-3 3M8 6H5v2a3 3 0 0 0 3 3"/>',
  strategie: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  team: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c3 .2 5.5 2 5.5 4.8"/>',
  regeln: '<rect x="5" y="4" width="14" height="16"/><path d="M9 9h6M9 13h6M9 17h4"/>',
  aus: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  theke: '<path d="M3 10h18v3H3zM5 13v7M19 13v7M7 10l2-6h6l2 6"/>',
  liste:
    '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  markt: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  wissen: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
};
export function zeigeNav(aktiv) {
  nav.hidden = false;
  document.body.classList.remove("voll");
  const fk = FUEHRUNG.includes(ROLLE);
  nav.innerHTML = (
    ROLLE === "datenschutz" || ROLLE === "admin"
      ? [
          ...(ROLLE === "admin"
            ? [
                ["#personen", "Personen", "team"],
                ["#zustaendigkeit", "Zuständig", "liste"],
                ["#betrieb", "Betrieb", "markt"],
              ]
            : []),
          ["#datenschutz", "Datenschutz", "regeln"],
          ["#abmelden", "Abmelden", "aus"],
        ]
      : ROLLE === "abteilung"
        ? [
            ["#signale", "Signale", "liste"],
            ["#botschaften", "Botschaften", "markt"],
            ...(MODULE.includes("marktbild") ? [["#launch", "Launch", "markt"]] : []),
            ["#abmelden", "Abmelden", "aus"],
          ]
        : ROLLE === "geschaeftsfuehrung"
          ? [
              ...(MODULE.includes("strategie") ? [["#zentrale", "Zentrale", "strategie"]] : []),
              ["#wirkung", "Wirkung", "markt"],
              ...(MODULE.includes("marktbild") || MODULE.includes("kaskade")
                ? [["#markt", "Marktbild", "markt"]]
                : []),
              ["#abmelden", "Abmelden", "aus"],
            ]
          : ROLLE === "filiale"
            ? [
                ["#theke", "Theke", "theke"],
                ["#ruhig", "Nachfassen", "liste"],
                ["#kunden", "Kunden", "kunden"],
                ["#wissen", "Wissen", "wissen"],
                ["#abmelden", "Abmelden", "aus"],
              ]
            : fk
              ? [
                  ["#team", "Team", "team"],
                  ["#kunden", "Kunden", "kunden"],
                  ...(ROLLE === "vertriebsleitung"
                    ? [
                        ...(MODULE.includes("strategie") ? [["#zentrale", "Zentrale", "strategie"]] : []),
                        ...(MODULE.includes("marktbild") || MODULE.includes("kaskade")
                          ? [["#markt", "Markt", "markt"]]
                          : []),
                        ["#einstellungen", "Regeln", "regeln"],
                      ]
                    : []),
                  ["#abmelden", "Abmelden", "aus"],
                ]
              : [
                  // Wie die Konzept-Wischserie (R6): Heute · Kunden · Fokus · Tagebuch · Wissen; Abmelden über das Kürzel
                  ["#heute", "Heute", "heute"],
                  ["#kunden", "Kunden", "kunden"],
                  ["#feld", "Fokus", "coach"],
                  ["#tagebuch", "Tagebuch", "tagebuch"],
                  ["#wissen", "Wissen", "wissen"],
                ]
  )
    .map(
      ([h, t, sym]) =>
        `<a href="${h}" class="${h === aktiv ? "an" : ""}"${h === aktiv ? ' aria-current="page"' : ""}><span class="sym"><svg viewBox="0 0 24 24" aria-hidden="true">${SYM[sym]}</svg></span>${t}</a>`,
    )
    .join("");
}

export const kuerzel = (name) =>
  String(name || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => t[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
export const datumLang = (d) =>
  d
    ? new Date(d).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })
    : "ohne Datum";
export const HINDERNIS = {
  zeitdruck: "Zeitdruck",
  passte_nicht: "Passte nicht",
  vergessen: "Vergessen",
  anderes: "Anderes",
};
export const THEMA = {
  entscheider: "Entscheider",
  bedarf: "Bedarf",
  budget: "Budget",
  zeitplan: "Zeitplan",
  wettbewerb: "Wettbewerb",
  beziehung: "Stimmung",
  reklamation: "Reklamation",
  lieferung: "Lieferung",
  produktwunsch: "Wunsch",
};
/** Anteil der Termine mit Stufe 2 oder 3 (direkt gefragt), in Prozent. */
export const feldProzent = (f) =>
  f.verlauf.length
    ? Math.round((f.verlauf.filter((v) => v.stufe >= 2).length / f.verlauf.length) * 100)
    : null;
export const feldFrage = (f) =>
  /entscheid/i.test(f.name) ? "Wer sitzt am Ende mit am Tisch?" : f.eigene_worte || f.ziel;

// Demo zurücksetzen (nur Demo-Umgebung): unten auf „Heute“ und „Team“
export async function demoResetKnopf() {
  try {
    if (!(await api("/api/status")).demo_reset) return;
  } catch {
    return;
  }
  app.insertAdjacentHTML(
    "beforeend",
    `<p class="fein reset"><button class="klein" id="demo-reset">Demo zurücksetzen</button> Entfernt alle neuen Termine, Vereinbarungen und Tipps. Die Ausgangsdaten bleiben.</p>`,
  );
  app.querySelector("#demo-reset").addEventListener("click", async (e) => {
    e.target.disabled = true;
    const r = await api("/api/demo/zuruecksetzen", { method: "POST", body: "{}" });
    e.target.closest(".reset").innerHTML =
      `Zurückgesetzt: ${r.entfernt.termine} Termine, ${r.entfernt.vereinbarungen} Vereinbarungen entfernt.`;
  });
}

// Erzähl-Impuls (A04): höchstens einer am Tag, mit Bewertung wie bei den Rückfragen
export function impulsKarte(impuls) {
  if (!impuls) return "";
  return `<div class="box impuls" data-impuls="${esc(impuls.id)}"><span class="lab">Für den nächsten Kunden</span><p><b>${esc(impuls.text)}</b></p>
    ${
      impuls.bewertung
        ? `<p class="fein">Danke, der Tipp war für dich: ${esc(impuls.bewertung)}.</p>`
        : `<div class="bewerten"><span class="fein">Hilft dir das?</span>${["hilfreich", "egal", "nervt"].map((r) => `<button class="klein" data-impuls-bew="${r}">${r[0].toUpperCase() + r.slice(1)}</button>`).join("")}</div>`
    }</div>`;
}
export function bindeImpuls(neu) {
  app.querySelectorAll("[data-impuls-bew]").forEach((b) =>
    b.addEventListener("click", async () => {
      const id = b.closest("[data-impuls]").dataset.impuls;
      await api(`/api/impuls/${id}/bewertung`, {
        method: "POST",
        body: JSON.stringify({ bewertung: b.dataset.impulsBew }),
      });
      neu();
    }),
  );
}

export function fehlerBox(err) {
  return `<div class="fehler" role="alert">${esc(err.message || err)}</div>`;
}

export let STATUS = null;
export let AKZENT_GESETZT = false;
export async function status() {
  if (!STATUS) STATUS = await api("/api/status");
  return STATUS;
}
export const FEHLERTEXT = {
  KEINE_SPRACHERKENNUNG:
    "Spracherkennung ist nicht eingerichtet. Bitte Text tippen oder ein Beispiel wählen.",
  DATENSCHUTZ_ZURUECKGEHALTEN: "Das Diktat konnte nicht sicher geprüft werden und wurde nicht gespeichert.",
  A01_FEHLER: "Der Bericht konnte nicht erstellt werden. Bitte später noch einmal versuchen.",
  ZU_KURZ: "Das Diktat war zu kurz.",
};
export const testHinweis = (st) =>
  st.modus === "test"
    ? `<span class="hinweis-test">Testmodus: einfache Regeln statt Sprachmodell</span>`
    : "";

/** Aufnahme im Browser. Hält den Bildschirm wach, wo möglich (wichtig auf iPhones). */
export function rekorder() {
  let rec = null;
  let teile = [];
  let sperre = null;
  const mime =
    ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) =>
      window.MediaRecorder?.isTypeSupported?.(m),
    ) || "";
  return {
    verfuegbar: Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder),
    async start() {
      const strom = await navigator.mediaDevices.getUserMedia({ audio: true });
      teile = [];
      rec = new MediaRecorder(strom, mime ? { mimeType: mime } : undefined);
      rec.ondataavailable = (e) => e.data.size && teile.push(e.data);
      rec.start(1000);
      try {
        sperre = await navigator.wakeLock?.request("screen");
      } catch {
        sperre = null;
      }
    },
    stop() {
      return new Promise((fertig) => {
        rec.onstop = () => {
          rec.stream.getTracks().forEach((t) => t.stop());
          sperre?.release?.();
          fertig(new Blob(teile, { type: (rec.mimeType || mime || "audio/webm").split(";")[0] }));
        };
        rec.stop();
      });
    },
  };
}

// Export statt CRM (A17, R1): Notiz zum Einfügen, Zusagen in den Kalender, CSV für den CRM-Import. Nur nach „Passt“.
export function exportBox(id, k) {
  const mitDatum = (k.zusagen || []).filter((z) => z.faellig && !z.erledigt).length;
  return `<div class="box export"><span class="lab">Ins CRM übernehmen</span>
    <p class="fein">Nur Geprüftes: was du bestätigt hast, mit Zitat.</p>
    <div class="export-knoepfe">
      <button class="knopf leer" data-export-notiz>Notiz kopieren</button>
      ${mitDatum ? `<a class="knopf leer" href="/api/kontakte/${esc(id)}/export/ics" download>In den Kalender</a>` : ""}
      <a class="knopf leer" href="/api/kontakte/${esc(id)}/export/csv" download>CSV fürs CRM</a>
      <a class="knopf leer" href="#druck/${esc(id)}">Als PDF</a>
      <button class="knopf leer breit" data-export-mail>Per Mail an mich</button>
    </div><p class="fein" id="export-info" aria-live="polite"></p></div>`;
}
export function bindeExport(id) {
  const b = app.querySelector("[data-export-notiz]");
  if (!b) return;
  app.querySelector("[data-export-mail]")?.addEventListener("click", async () => {
    try {
      const n = await api(`/api/kontakte/${id}/export/notiz`);
      // Mail an den Verkäufer selbst (A17 Export): öffnet das eigene Mailprogramm, nichts geht an Kunden.
      location.href = `mailto:?subject=${encodeURIComponent(n.betreff)}&body=${encodeURIComponent(n.beschreibung.slice(0, 1800))}`;
    } catch {
      app.querySelector("#export-info").textContent =
        "Mail hat nicht geklappt. Lade die CSV-Datei oder kopiere die Notiz.";
    }
  });
  b.addEventListener("click", async () => {
    const info = app.querySelector("#export-info");
    try {
      const n = await api(`/api/kontakte/${id}/export/notiz`);
      await navigator.clipboard.writeText(`${n.betreff}\n\n${n.beschreibung}`);
      info.textContent = "Kopiert. Im CRM bei der Aktivität einfügen.";
    } catch {
      info.textContent = "Kopieren hat nicht geklappt. Lade die CSV-Datei, die enthält denselben Text.";
    }
  });
}

// Audit F9: keine Inline-Handler (CSP). Ein Klick-Verteiler für Links in Knöpfen.
document.addEventListener("click", (e) => {
  const t =
    e.target instanceof Element ? e.target.closest("[data-go],[data-zurueck],[data-neu-laden]") : null;
  if (!t) return;
  if (t.hasAttribute("data-zurueck")) history.back();
  else if (t.hasAttribute("data-neu-laden")) location.reload();
  else location.hash = t.getAttribute("data-go");
});

// Wählbarer Look: Wahl auf diesem Gerät, sonst Standard des Servers (DEMO_LOOK), sonst Konzept-Look.
export const LOOKS = [
  ["konzept", "Konzept", "#1238ff"],
  ["warm", "Warm", "#b4532a"],
  ["nacht", "Nacht", "#ff5a1f"],
  ["rot", "Rot", "#cc0000"],
];
export function setzeLook(l) {
  if (!LOOKS.some(([k]) => k === l)) l = "konzept";
  if (l === "konzept") delete document.documentElement.dataset.look;
  else document.documentElement.dataset.look = l;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      l === "nacht" ? "#0B0B0B" : l === "warm" ? "#F3EEE6" : l === "rot" ? "#FFFFFF" : "#ECE9E4",
    );
}
export function gewaehlterLook() {
  try {
    return localStorage.getItem("look");
  } catch {
    return null;
  }
}
setzeLook(gewaehlterLook() || "konzept");
// Audit F5: Diktate ohne Netz bleiben auf dem Handy (IndexedDB), bis sie angekommen sind. Nur auf diesem Gerät,
// gelöscht, sobald der Server sie angenommen hat. Gesendet wird beim Start der App und sobald wieder Netz da ist.
export const WARTE = {
  db: null,
  async offen() {
    if (this.db) return this.db;
    this.db = await new Promise((ok, nein) => {
      const r = indexedDB.open("companion", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("diktate", { keyPath: "id" });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => nein(r.error);
    });
    return this.db;
  },
  async tx(modus, f) {
    const db = await this.offen();
    return new Promise((ok, nein) => {
      const t = db.transaction("diktate", modus);
      const req = f(t.objectStore("diktate"));
      t.oncomplete = () => ok(req?.result);
      t.onerror = () => nein(t.error);
    });
  },
  rein(e) {
    return this.tx("readwrite", (st) => st.put(e));
  },
  raus(id) {
    return this.tx("readwrite", (st) => st.delete(id));
  },
  alle() {
    return this.tx("readonly", (st) => st.getAll()).then((x) => x || []);
  },
};
export let SENDE_LAEUFT = false;
export async function sendeWartende() {
  if (SENDE_LAEUFT || !("indexedDB" in window)) return 0;
  SENDE_LAEUFT = true;
  let n = 0;
  try {
    for (const e of await WARTE.alle()) {
      try {
        await api(`/api/kontakte/${e.id}/diktat`, {
          method: "POST",
          body: e.body,
          headers: e.typ ? { "content-type": e.typ } : undefined,
        });
        await WARTE.raus(e.id);
        n++;
      } catch (err) {
        if (err instanceof TypeError) break; // noch kein Netz
        await WARTE.raus(e.id); // Server hat abgelehnt (z. B. schon verarbeitet): nicht endlos wiederholen
      }
    }
  } catch {
    /* IndexedDB nicht verfügbar */
  } finally {
    SENDE_LAEUFT = false;
  }
  if (n) {
    const box = document.querySelector("#wartend");
    if (box)
      box.innerHTML = `<div class="box"><p>${n === 1 ? "Ein Diktat" : `${n} Diktate`} ohne Netz ist jetzt angekommen. Der Bericht entsteht.</p></div>`;
  }
  return n;
}
window.addEventListener("online", () => {
  zeigeNetz();
  sendeWartende();
});
// Hinweis ohne Netz: Lesen geht mit dem, was schon geladen ist; Diktate werden auf dem Handy gesammelt.
export function zeigeNetz() {
  let b = document.getElementById("offline");
  if (navigator.onLine) {
    b?.remove();
    return;
  }
  if (!b) {
    b = document.createElement("div");
    b.id = "offline";
    b.setAttribute("role", "status");
    b.textContent = "Kein Netz. Diktate bleiben auf dem Handy und gehen später raus.";
    document.body.prepend(b);
  }
}
window.addEventListener("offline", zeigeNetz);
zeigeNetz();

/** Seiten der App, gefüllt in app.js. Seiten rufen sich darüber gegenseitig auf (zum Beispiel neu laden). */
export const SEITEN = {};
export function setzeRolle(r) {
  ROLLE = r;
}
export function setzeModule(m) {
  MODULE = m || [];
}
export function akzentGesetzt() {
  AKZENT_GESETZT = true;
}

// Hinweise aufs Handy (Web Push). Zeigt einen Schalter, wenn der Betrieb einen Schlüssel eingerichtet hat und der Browser Push kann.
// Auf dem iPhone nur in der installierten App (Zum Home-Bildschirm), ab iOS 16.4.
export async function pushSchalter(box) {
  if (!box || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window))
    return;
  const p = await api("/api/push").catch(() => null);
  if (!p?.schluessel) return;
  const an = p.geraete > 0 && Notification.permission === "granted";
  box.innerHTML = `<div class="box"><span class="lab">Hinweise aufs Handy</span><p>${an ? "Sind an. Auf dem Sperrbildschirm steht nur, dass es etwas Neues gibt, nie ein Kunde." : "Rückfragen und Hinweise kommen als Mitteilung, auch wenn die App zu ist. Auf dem Sperrbildschirm steht nie ein Kunde."}</p><button class="knopf ${an ? "" : "dunkel"}" id="push-knopf">${an ? "Ausschalten" : "Einschalten"}</button></div>`;
  box.querySelector("#push-knopf").addEventListener("click", async () => {
    const reg = await navigator.serviceWorker.ready;
    if (an) {
      const s = await reg.pushManager.getSubscription();
      await s?.unsubscribe();
      await api("/api/push", { method: "DELETE" }).catch(() => {});
    } else {
      if ((await Notification.requestPermission()) !== "granted") return;
      const roh = Uint8Array.from(atob(p.schluessel.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
        c.charCodeAt(0),
      );
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: roh });
      await api("/api/push", { method: "POST", body: JSON.stringify({ endpoint: s.endpoint }) });
    }
    pushSchalter(box);
  });
}
