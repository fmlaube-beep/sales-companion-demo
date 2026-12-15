// Klick-Demo ohne Server: beantwortet /api/... aus aufgenommenen Antworten (erfundene Daten).
// Neue Berichte entstehen aus Vorlagen und leben nur in diesem Browser (sessionStorage).
(function () {
  "use strict";
  try {
    if (localStorage.getItem("demo-look-v") !== "rot1") {
      localStorage.removeItem("look");
      localStorage.setItem("demo-look-v", "rot1");
    }
  } catch {}
  const ALLE = window.DEMO_DATEN;
  // Zwei Welten in einer Demo: „k-…“ = Geschichte Krämer, sonst die breite Demo-Welt
  const welt = (n) => {
    if (!ALLE.welten) return ALLE;
    const w = n && n.startsWith("k-") ? ALLE.welten.k : ALLE.welten.a;
    return Object.assign({}, w, { anon: ALLE.anon });
  };
  const echtesFetch = window.fetch.bind(window);
  const LS = "companion-demo-nutzer";
  const SS = "companion-demo-kontakte";

  const nutzer = () => {
    try {
      return localStorage.getItem(LS);
    } catch {
      return null;
    }
  };
  const setzeNutzer = (n) => {
    try {
      n ? localStorage.setItem(LS, n) : localStorage.removeItem(LS);
    } catch {}
  };
  const eigene = () => {
    try {
      return JSON.parse(sessionStorage.getItem(SS) || "{}");
    } catch {
      return {};
    }
  };
  const speichereEigene = (m) => {
    try {
      sessionStorage.setItem(SS, JSON.stringify(m));
    } catch {}
  };
  const eigeneKunden = () => {
    try {
      return JSON.parse(sessionStorage.getItem("companion-demo-kunden") || "[]");
    } catch {
      return [];
    }
  };
  const speichereKunden = (l) => {
    try {
      sessionStorage.setItem("companion-demo-kunden", JSON.stringify(l));
    } catch {}
  };
  const kopie = (x) => JSON.parse(JSON.stringify(x));
  const antwort = (status, daten) =>
    new Response(JSON.stringify(daten), { status, headers: { "content-type": "application/json" } });

  function finde(daten, pfad) {
    if (pfad in daten) return daten[pfad];
    if (pfad in ALLE.anon) return ALLE.anon[pfad];
    const ohne = pfad.split("?")[0];
    if (ohne in daten) return daten[ohne];
    if (ohne === "/api/wissen") {
      const k = Object.keys(daten).find((x) => x.startsWith("/api/wissen?q=") && x !== "/api/wissen?q=");
      return k ? daten[k] : daten["/api/wissen?q="];
    }
    return undefined;
  }

  async function demo(pfad, methode, body) {
    const n = nutzer();
    let D = welt(n);
    const rolleOhneWelt = (x) => (x || "").replace(/^k-/, "");
    if (pfad === "/api/demo-benutzer" || pfad === "/api/zugang" || pfad === "/api/status")
      return antwort(200, D.anon[pfad]);
    if (pfad === "/api/login" && methode === "POST") {
      const b = JSON.parse(body || "{}");
      D = welt(b.benutzer);
      if (!D.nutzer[b.benutzer]) return antwort(400, { fehler: "Diese Person gibt es in der Demo nicht." });
      setzeNutzer(b.benutzer);
      return antwort(200, { ok: true });
    }
    if (pfad === "/api/demo/zuruecksetzen") {
      try {
        sessionStorage.removeItem("kr-phase");
        sessionStorage.removeItem("kr-kontakte");
        sessionStorage.removeItem(SS);
      } catch {}
      return antwort(200, { entfernt: { termine: 3, vereinbarungen: 0 } });
    }
    if (pfad === "/api/logout") {
      setzeNutzer(null);
      return antwort(200, { ok: true });
    }
    if (!n || !D.nutzer[n]) return antwort(401, { fehler: "Bitte zuerst anmelden." });
    // „Klare Regeln, vorher“ einmal je Sitzung zeigen, nicht bei jedem Rollenwechsel
    if (pfad === "/api/ich/einweisung" && methode === "POST") {
      try {
        sessionStorage.setItem("demo-regeln", "1");
      } catch {}
      return antwort(200, { ok: true });
    }
    if (pfad === "/api/ich" && methode === "GET" && D.nutzer[n]["/api/ich"]) {
      let gesehen = false;
      try {
        gesehen = sessionStorage.getItem("demo-regeln") === "1";
      } catch {}
      const ich = kopie(D.nutzer[n]["/api/ich"]);
      if (gesehen) {
        ich.einweisung = true;
        ich.einweisung_noetig = false;
      }
      return antwort(200, ich);
    }
    const daten = D.nutzer[n];
    const mine = eigene();

    // ---------- Krämer-Geschichte: Antworten je Phase (0 Start … 4 nach Besuch 3) ----------
    if (D.phasen) {
      const ph = () => {
        try {
          return Number(sessionStorage.getItem("kr-phase") || "0");
        } catch {
          return 0;
        }
      };
      const setzePh = (x) => {
        try {
          if (x > ph()) sessionStorage.setItem("kr-phase", String(x));
        } catch {}
      };
      const lokal = () => {
        try {
          return JSON.parse(sessionStorage.getItem("kr-kontakte") || "{}");
        } catch {
          return {};
        }
      };
      const speichereLokal = (m) => {
        try {
          sessionStorage.setItem("kr-kontakte", JSON.stringify(m));
        } catch {}
      };
      const erledigt = () => (ph() >= 4 ? 3 : ph() >= 2 ? 2 : ph() >= 1 ? 1 : 0);
      const idZuNr = Object.fromEntries(Object.entries(D.kontakte).map(([nr, v]) => [v.id, Number(nr)]));
      const L = lokal();
      const ausPhase = (rolle, p) => {
        for (let x = ph(); x >= 0; x--) {
          const t = D.phasen["P" + x]?.[rolle]?.[p];
          if (t !== undefined) return t;
        }
        return undefined;
      };
      const km = pfad.match(/^\/api\/kontakte\/([^/?]+)(?:\/(diktat|bestaetigen|fragen)(?:\/([^/?]+))?)?$/);
      if (methode === "GET" && km && !km[2] && (L[km[1]] || idZuNr[km[1]])) {
        const eintrag = L[km[1]];
        if (eintrag && !eintrag.bestaetigt) return antwort(200, eintrag.k);
        const nr = eintrag ? eintrag.nr : idZuNr[km[1]];
        if (erledigt() < nr)
          return antwort(200, {
            id: km[1], art: "Folgetermin", zeit: new Date().toISOString(), zustand: "created", fehlercode: null, bericht: null, eigen: true,
            kunde_id: D.kunde_kraemer, kunde: "Hochbau Krämer GmbH", transkript: null, erkenntnisse: [], zusagen: [], fragen: [], weitergegeben: [], crm: null,
          });
        const t = ausPhase("lukas", "/api/kontakte/" + D.kontakte[nr].id);
        return t ? antwort(200, { ...t, id: km[1] }) : antwort(404, { fehler: "Nicht enthalten." });
      }
      if (methode === "POST" && pfad === "/api/kontakte") {
        const b = JSON.parse(body || "{}");
        if (b.kunde_id === D.kunde_kraemer) {
          const nr = Math.min(3, erledigt() + 1);
          return antwort(200, { id: D.kontakte[nr].id });
        }
      }
      if (methode === "POST" && km && km[2] === "diktat" && idZuNr[km[1]] !== undefined) {
        let b = {};
        try {
          b = JSON.parse(body || "{}");
        } catch {}
        const m = /^kraemer([123])$/.exec(b.beispiel || "");
        if (m) {
          const nr = Number(m[1]);
          L[km[1]] = { nr, bestaetigt: false, k: { ...kopie(D.kontakte[nr].vorher), id: km[1], zeit: new Date().toISOString() } };
          speichereLokal(L);
          await new Promise((r) => setTimeout(r, 1800));
          return antwort(200, { ok: true });
        }
      }
      if (methode === "POST" && km && km[2] === "fragen" && L[km[1]]) {
        const b = JSON.parse(body || "{}");
        const f = (L[km[1]].k.fragen || []).find((x) => x.id === km[3]);
        if (f) {
          if (b.antwort !== undefined) f.antwort = b.antwort;
          if (b.ueberspringen) f.uebersprungen = true;
          if (b.bewertung) f.bewertung = b.bewertung;
        }
        speichereLokal(L);
        return antwort(200, { ok: true });
      }
      if (methode === "POST" && km && km[2] === "bestaetigen" && L[km[1]]) {
        L[km[1]].bestaetigt = true;
        speichereLokal(L);
        setzePh(L[km[1]].nr === 2 ? 2 : L[km[1]].nr === 3 ? 4 : L[km[1]].nr);
        return antwort(200, { ok: true });
      }
      // Spezialist meldet Termine, Geschäftsführung legt das Thema fest: Phase 3
      if (methode === "POST" && (/^\/api\/hinweise\//.test(pfad) || pfad === "/api/themen")) {
        if (ph() === 2) setzePh(3);
        return antwort(200, { ok: true });
      }
      if (methode === "GET") {
        const t = ausPhase(rolleOhneWelt(n), pfad);
        if (t !== undefined) return antwort(200, t);
      }
    }
    const m = pfad.match(/^\/api\/kontakte\/([^/?]+)(?:\/(diktat|bestaetigen|fragen)(?:\/([^/?]+))?)?/);

    if (methode === "GET") {
      if (m && !m[2] && mine[m[1]]) return antwort(200, mine[m[1]]);
      // Kundensuche wie GET /api/kunden?q= (Name, Kundennummer, Branche, Region, Gesprächspartner)
      const sq = pfad.match(/^\/api\/kunden\?q=([^&]*)/);
      if (sq) {
        const q = decodeURIComponent(sq[1]).trim().toLowerCase();
        if (q.length < 2) return antwort(200, []);
        const alle = (daten["/api/kunden"] || []).concat(eigeneKunden());
        const st = D.suchtext || {};
        const t = alle.filter((k) => ((st[k.id] || "") + " " + k.name + " " + (k.branche || "")).toLowerCase().includes(q));
        t.sort((a, b) => Number(b.name.toLowerCase().includes(q)) - Number(a.name.toLowerCase().includes(q)) || a.name.localeCompare(b.name));
        return antwort(200, t.slice(0, 30));
      }
      if (pfad === "/api/kunden") return antwort(200, (daten["/api/kunden"] || []).concat(eigeneKunden()));
      const ek = pfad.match(/^\/api\/kunden\/([^/?]+)$/);
      if (ek) {
        const k = eigeneKunden().find((x) => x.id === ek[1]);
        if (k) return antwort(200, { id: k.id, name: k.name, branche: null, personen: [], themen: [], zusagen: [], kontakte: [], standorte: [], zentrale: null, vorbereitung: { einstieg: null, punkte: [], wissen: [] } });
      }
      const x = finde(daten, pfad);
      if (x !== undefined) return antwort(200, x);
      return antwort(404, { fehler: "Diese Ansicht ist in der Klick-Demo nicht enthalten." });
    }

    // Schreibende Aufrufe: nur im Browser, nichts verlässt das Gerät
    if (pfad === "/api/kunden" && methode === "POST") {
      const b = JSON.parse(body || "{}");
      const k = { id: "demo-k-" + Date.now().toString(36), name: String(b.name || "").trim(), branche: null, letzter_kontakt: null, standorte: 0, achtung: null, heute_grund: null };
      speichereKunden(eigeneKunden().concat([k]));
      return antwort(200, { id: k.id });
    }
    if (pfad === "/api/kontakte" && methode === "POST") {
      const b = JSON.parse(body || "{}");
      const kunde = (daten["/api/kunden"] || []).concat(eigeneKunden()).find((k) => k.id === b.kunde_id);
      const id = "demo-" + Date.now().toString(36);
      mine[id] = {
        id,
        art: "termin",
        zeit: new Date().toISOString(),
        zustand: "created",
        fehlercode: null,
        bericht: null,
        eigen: true,
        kunde_id: b.kunde_id || null,
        kunde: kunde ? kunde.name : null,
        transkript: null,
        erkenntnisse: [],
        zusagen: [],
        fragen: [],
        weitergegeben: [],
        crm: null,
      };
      speichereEigene(mine);
      return antwort(200, { id });
    }
    if (m && m[2] === "diktat") {
      let b = {};
      try {
        b = JSON.parse(body || "{}");
      } catch {}
      const A = window.DEMO_AUSWERTUNG;
      const basis = mine[m[1]] || kopie(finde(daten, "/api/kontakte/" + m[1]) || { id: m[1] });
      const text = b.beispiel ? (D.beispiele_text || {})[b.beispiel] : String(b.text || "");
      if (!text || text.trim().split(/\s+/).length < 4)
        return antwort(400, { fehler: "Erzähl noch ein bisschen mehr, mindestens einen ganzen Satz." });
      const kundeName = b.beispiel ? (D.beispiele_kunde || {})[b.beispiel] : basis.kunde;
      const r = b.beispiel ? A.ausBeispiel(b.beispiel, text, new Date()) : A.freitext(text, kundeName, new Date());
      mine[m[1]] = {
        ...basis,
        ...r,
        id: m[1],
        kunde: kundeName || basis.kunde,
        kunde_id: b.beispiel ? (D.beispiele_kunde_id || {})[b.beispiel] || basis.kunde_id : basis.kunde_id,
        zeit: new Date().toISOString(),
        zustand: "structured",
        fehlercode: null,
        eigen: true,
        crm: null,
      };
      speichereEigene(mine);
      await new Promise((r) => setTimeout(r, 1800));
      return antwort(200, { ok: true });
    }
    if (m && m[2] === "fragen" && mine[m[1]]) {
      const b = JSON.parse(body || "{}");
      const f = (mine[m[1]].fragen || []).find((x) => x.id === m[3]);
      if (f) {
        if (b.antwort !== undefined) {
          f.antwort = b.antwort;
          window.DEMO_AUSWERTUNG.antwortEinarbeiten(mine[m[1]], f, b.antwort, new Date());
        }
        if (b.ueberspringen) f.uebersprungen = true;
        if (b.bewertung) f.bewertung = b.bewertung;
      }
      speichereEigene(mine);
      return antwort(200, { ok: true });
    }
    if (m && m[2] === "bestaetigen" && mine[m[1]]) {
      const b = JSON.parse(body || "{}");
      const k = mine[m[1]];
      k.zustand = "confirmed";
      k.erkenntnisse = (k.erkenntnisse || []).filter((e) => !(b.verworfen || []).includes(e.id));
      (k.fragen || []).forEach((f) => {
        if (f.antwort === null) f.uebersprungen = true;
      });
      speichereEigene(mine);
      return antwort(200, { ok: true });
    }
    return antwort(200, { ok: true, demo: true });
  }

  window.fetch = async function (eingabe, optionen = {}) {
    const url = new URL(typeof eingabe === "string" ? eingabe : eingabe.url, location.href);
    const i = url.pathname.indexOf("/api/");
    if (i === -1) return echtesFetch(eingabe, optionen);
    const pfad = url.pathname.slice(i) + url.search;
    const methode = (optionen.method || "GET").toUpperCase();
    const body = typeof optionen.body === "string" ? optionen.body : null;
    await new Promise((r) => setTimeout(r, 120));
    return demo(pfad, methode, body);
  };

  // Hinweis-Band, damit niemand die Klick-Demo für das echte System hält
  addEventListener("DOMContentLoaded", () => {
    const band = document.createElement("div");
    band.className = "demo-band";
    band.textContent = ALLE.band || "Klick-Demo · erfundene Daten · nichts wird gespeichert";
    document.body.appendChild(band);
  });
})();
