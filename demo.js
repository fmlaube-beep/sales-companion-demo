// Klick-Demo ohne Server: beantwortet /api/... aus aufgenommenen Antworten (erfundene Daten).
// Neue Berichte entstehen aus Vorlagen und leben nur in diesem Browser (sessionStorage).
(function () {
  "use strict";
  const D = window.DEMO_DATEN;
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
  const kopie = (x) => JSON.parse(JSON.stringify(x));
  const antwort = (status, daten) =>
    new Response(JSON.stringify(daten), { status, headers: { "content-type": "application/json" } });

  // Vorlage je Beispiel bzw. Kunde: ein vorhandener Bericht aus den Demo-Daten
  function vorlage(daten, kundeId, beispiel) {
    const KUNDE = {
      lindner: "Holzbau Lindner",
      bauer: "Bauer Elektrotechnik",
      bauer2: "Bauer Elektrotechnik",
      kraus: "Sanitär Kraus",
      netzsued: "Elektro Netz Süd",
    };
    const wert = (b) => b.erkenntnisse.length + (b.fragen || []).length * 2;
    const berichte = Object.entries(daten)
      .filter(([k, v]) => /^\/api\/kontakte\/[^/]+$/.test(k) && v && v.bericht && (v.erkenntnisse || []).length)
      .map(([, v]) => v)
      .sort((a, b) => wert(b) - wert(a));
    const name = beispiel ? KUNDE[beispiel] : null;
    return (
      (name && berichte.find((b) => b.kunde === name)) ||
      (kundeId && berichte.find((b) => b.kunde_id === kundeId)) ||
      berichte[0] ||
      null
    );
  }

  function neuerBericht(k, daten, beispiel) {
    const v = vorlage(daten, k.kunde_id, beispiel);
    if (!v) return { ...k, zustand: "transcribed", fehlercode: "demo" };
    const b = kopie(v);
    b.id = k.id;
    b.zeit = new Date().toISOString();
    b.zustand = "structured";
    b.eigen = true;
    (b.fragen || []).forEach((f) => {
      f.antwort = null;
      f.uebersprungen = false;
      f.bewertung = null;
    });
    (b.zusagen || []).forEach((z, i) => {
      z.faellig = new Date(Date.now() + (7 + i * 7) * 864e5).toISOString().slice(0, 10);
    });
    (b.erkenntnisse || []).forEach((e) => {
      if (e.status === "verworfen") e.status = "offen";
    });
    return b;
  }

  function finde(daten, pfad) {
    if (pfad in daten) return daten[pfad];
    if (pfad in D.anon) return D.anon[pfad];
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
    if (pfad === "/api/demo-benutzer" || pfad === "/api/zugang" || pfad === "/api/status")
      return antwort(200, D.anon[pfad]);
    if (pfad === "/api/login" && methode === "POST") {
      const b = JSON.parse(body || "{}");
      if (!D.nutzer[b.benutzer]) return antwort(400, { fehler: "Diese Person gibt es in der Demo nicht." });
      setzeNutzer(b.benutzer);
      speichereEigene({});
      return antwort(200, { ok: true });
    }
    if (pfad === "/api/logout") {
      setzeNutzer(null);
      return antwort(200, { ok: true });
    }
    if (!n || !D.nutzer[n]) return antwort(401, { fehler: "Bitte zuerst anmelden." });
    const daten = D.nutzer[n];
    const mine = eigene();
    const m = pfad.match(/^\/api\/kontakte\/([^/?]+)(?:\/(diktat|bestaetigen|fragen)(?:\/([^/?]+))?)?/);

    if (methode === "GET") {
      if (m && !m[2] && mine[m[1]]) return antwort(200, mine[m[1]]);
      const x = finde(daten, pfad);
      if (x !== undefined) return antwort(200, x);
      return antwort(404, { fehler: "Diese Ansicht ist in der Klick-Demo nicht enthalten." });
    }

    // Schreibende Aufrufe: nur im Browser, nichts verlässt das Gerät
    if (pfad === "/api/kontakte" && methode === "POST") {
      const b = JSON.parse(body || "{}");
      const kunde = (daten["/api/kunden"] || []).find((k) => k.id === b.kunde_id);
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
      const basis = mine[m[1]] || kopie(finde(daten, "/api/kontakte/" + m[1]) || { id: m[1] });
      mine[m[1]] = neuerBericht(basis, daten, b.beispiel || null);
      speichereEigene(mine);
      await new Promise((r) => setTimeout(r, 2200));
      return antwort(200, { ok: true });
    }
    if (m && m[2] === "fragen" && mine[m[1]]) {
      const b = JSON.parse(body || "{}");
      const f = (mine[m[1]].fragen || []).find((x) => x.id === m[3]);
      if (f) {
        if (b.antwort !== undefined) f.antwort = b.antwort;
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
    band.textContent = "Klick-Demo · erfundene Daten · nichts wird gespeichert";
    document.body.appendChild(band);
  });
})();
