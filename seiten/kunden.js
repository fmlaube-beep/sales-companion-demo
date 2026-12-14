import { ROLLE, SEITEN, THEMA, api, app, datum, esc, feldFrage, nav, zeigeNav } from "../kern.js?v=202612141609";

export default {
  // Kunden (R4-06): kein zweites CRM. Oben die Suche über alle Kunden, darunter nur, was heute zählt.
  async kunden() {
    zeigeNav("#kunden");
    const tage = (d) => (d ? Math.floor((Date.now() - new Date(d).getTime()) / 86400000) : null);
    const marke = (k) => {
      if (k.achtung?.stufe === "achtung") return `<span class="marke b">Achtung</span>`;
      const t = tage(k.letzter_kontakt);
      // Noch kein Bericht im Companion: keine Marke (der Kunde ist im CRM nicht „neu“)
      if (t === null) return "";
      if (t <= 7) return `<span class="marke b">Aktiv</span>`;
      if (t <= 30) return `<span class="marke d">Offen</span>`;
      return `<span class="marke m">Ruhig</span>`;
    };
    const eintrag = (k, grund) =>
      `<button class="eintrag" data-kunde="${esc(k.id)}"><div><b>${esc(k.name)}</b><small>${esc(k.branche || "")}${k.standorte ? ` · ${k.standorte} Standorte` : ""}${k.letzter_kontakt ? " · zuletzt " + datum(k.letzter_kontakt) : ""}${grund ? `<br><span class="grund">${esc(grund)}</span>` : ""}</small></div>${marke(k)}</button>`;
    const wichtig = await api("/api/kunden?heute=1");
    app.innerHTML = `
      <div class="top"><span class="lab">Kunden</span></div>
      <input class="eingabe suche" id="suche" type="search" enterkeyhint="search" autocomplete="off" placeholder="Name, Region, Ansprechpartner, Kundennr." aria-label="Alle Kunden durchsuchen">
      <div id="treffer" hidden></div>
      <div id="wichtig">
        <span class="lab">Heute wichtig</span>
        ${
          wichtig.length
            ? `<div class="liste">${wichtig.map((k) => eintrag(k, [k.heute_grund, ...(k.achtung?.stufe === "achtung" ? k.achtung.gruende : [])].filter((x, i, a) => x && a.indexOf(x) === i).join(" · "))).join("")}</div>`
            : `<p class="fein">Heute ist nichts fällig und kein Kunde wird leiser. Alle anderen findest du über die Suche.</p>`
        }
      </div>`;
    const binde = (wurzel) =>
      wurzel
        .querySelectorAll("[data-kunde]")
        .forEach((b) => b.addEventListener("click", () => (location.hash = `#kunde/${b.dataset.kunde}`)));
    binde(app);
    const treffer = app.querySelector("#treffer");
    const feld = app.querySelector("#suche");
    let lauf = 0;
    const suche = async () => {
      const q = feld.value.trim();
      const nr = ++lauf;
      app.querySelector("#wichtig").hidden = q.length >= 2;
      treffer.hidden = q.length < 2;
      if (q.length < 2) return;
      const liste = await api(`/api/kunden?q=${encodeURIComponent(q)}`).catch(() => []);
      if (nr !== lauf) return;
      treffer.innerHTML = `
        ${liste.length ? `<div class="liste">${liste.map((k) => eintrag(k)).join("")}</div>` : `<p class="fein">Kein Kunde zu „${esc(q)}“.</p>`}
        <form id="neuer-kunde" class="box"><span class="lab">Nicht dabei? Neuer Kunde</span><input id="kname" class="eingabe" name="name" autocomplete="off" required minlength="2" maxlength="120" value="${esc(q)}"><button class="knopf dunkel">Anlegen und erzählen</button><p class="fein">Ins CRM geht er erst, wenn du deinen ersten Bericht bestätigst.</p></form>`;
      binde(treffer);
      treffer.querySelector("#neuer-kunde").addEventListener("submit", async (e) => {
        e.preventDefault();
        const r = await api("/api/kunden", {
          method: "POST",
          body: JSON.stringify({ name: new FormData(e.target).get("name") }),
        });
        const k = await api("/api/kontakte", { method: "POST", body: JSON.stringify({ kunde_id: r.id }) });
        location.hash = `#diktat/${k.id}`;
      });
    };
    let warte;
    feld.addEventListener("input", () => {
      clearTimeout(warte);
      warte = setTimeout(suche, 180);
    });
  },

  async kunde(id, reiter = "bild") {
    zeigeNav("#kunden");
    const k = await api(`/api/kunden/${id}`);
    const NAME = { FAKT: "Fakt", HYPOTHESE: "Vermutung", OFFEN: "Offen", SIGNAL: "Hinweis" };
    const ROLLE_TXT = {
      entscheider: "entscheidet",
      mitentscheider: "entscheidet mit",
      einfluss: "hat Einfluss",
      nutzer: "nutzt",
      unbekannt: "Rolle offen",
    };
    const beleg = (f) =>
      f.zitat ? `„${esc(f.zitat)}“ · ${datum(f.datum)}` : `Bericht vom ${datum(f.datum)}`;
    const thema = (t) => `
      <div class="thema-block">
        <span class="lab">${esc(THEMA[t.thema] || t.thema)}</span>
        ${t.aktuell.map((f) => `<div class="zeile"><i class="typ-${esc(f.typ)}">${NAME[f.typ] || esc(f.typ)}${f.mal > 1 ? `<br><span class="thema">${f.mal}× gehört</span>` : ""}</i><div><b>${esc(f.text)}</b><small>${beleg(f)}</small></div></div>`).join("")}
        ${t.offen.map((f) => `<div class="zeile offen"><i class="typ-${esc(f.typ)}">${NAME[f.typ] || esc(f.typ)}</i><div><b>${esc(f.text)}</b><small>${beleg(f)}</small></div></div>`).join("")}
        ${t.frueher.length ? `<details><summary class="fein">${t.frueher.length} ältere Angabe${t.frueher.length === 1 ? "" : "n"}</summary>${t.frueher.map((f) => `<p class="fein alt-angabe">${esc(f.text)} · ${datum(f.datum)}</p>`).join("")}</details>` : ""}
      </div>`;
    // Vollständigkeit: die fünf Themen, die ein Kundenbild trägt
    const KERN = ["entscheider", "bedarf", "budget", "zeitplan", "wettbewerb"];
    const da = KERN.filter((x) => k.themen.some((t) => t.thema === x && t.aktuell.length));
    const pz = Math.round((da.length / KERN.length) * 100);
    const fehlt = KERN.filter((x) => !da.includes(x)).map((x) => THEMA[x]);
    const kurz = (x) => {
      const t = k.themen.find((y) => y.thema === x);
      return t?.aktuell[0]?.text || (t?.offen[0] ? "Offen: " + t.offen[0].text : null);
    };
    const U = 2 * Math.PI * 34;
    const bild = `
      <div class="liste">
        ${["entscheider", "bedarf", "budget", "zeitplan", "wettbewerb"].map((x) => `<div class="zeile"><i>${THEMA[x]}</i><div><b>${esc(kurz(x) || "noch offen")}</b></div></div>`).join("")}
      </div>
      <div class="ring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="none" stroke="#d6d2cc" stroke-width="8"/><circle cx="40" cy="40" r="34" fill="none" stroke="var(--bl)" stroke-width="8" stroke-dasharray="${((U * pz) / 100).toFixed(1)} ${U.toFixed(1)}"/></svg>
        <div><em>${pz} %</em><p class="fein">Kundenbild vollständig</p></div></div>
      ${fehlt.length ? `<p class="fein">Fehlt noch: ${esc(fehlt.join(", "))}</p>` : ""}
      ${k.zusagen.length ? `<span class="lab">Offene Zusagen</span><div class="liste">${k.zusagen.map((z) => `<div class="zeile"><i>${z.faellig ? datum(z.faellig) : "ohne Datum"}</i><div><b>${esc(z.was)}</b><button class="klein" data-erledigt="${esc(z.id)}">Erledigt</button></div></div>`).join("")}</div>` : ""}
      <span class="lab">Was wir wissen, mit Beleg</span>
      ${k.themen.map(thema).join("") || `<p class="fein">Noch nichts bestätigt. Nach dem ersten Bericht mit „Passt“ steht hier, was du weißt.</p>`}`;
    const personen = `
      <h2>Wer sitzt am Tisch</h2>
      <div class="liste">${
        k.personen
          .map(
            (p) =>
              `<div class="person"><span class="kreis">${esc(p.label[p.label.length - 2] === " " ? p.label.slice(-1) : p.label.split(" ").pop()[0] || "?")}</span><div><b>${esc(p.label)}</b><small>${esc(p.funktion || ROLLE_TXT[p.rolle] || "")}</small></div><span class="marke ${p.rolle === "unbekannt" || !p.rolle ? "m" : "d"}">${p.rolle === "unbekannt" || !p.rolle ? "Rolle offen" : "Bestätigt"}</span></div>`,
          )
          .join("") || `<p class="fein">Noch niemand bekannt.</p>`
      }</div>`;
    const verlauf = `
      <h2>Letzte Termine</h2>
      <div class="zeitleiste">${
        k.kontakte
          .map(
            (t) =>
              `<div><i>AD</i><span><b>${datum(t.datum)}</b>${esc(t.zusammenfassung || "Bericht")}<br><small class="fein">${esc(t.von)}</small></span></div>`,
          )
          .join("") || `<p class="fein">Noch keine bestätigten Berichte.</p>`
      }</div>`;
    const KANAL = {
      aussendienst: "Außendienst",
      filiale: "Theke",
      key_account: "Key Account",
      innendienst: "Innendienst",
      telesales: "Telefon",
    };
    const standorte = `<div class="liste standorte">${k.standorte
      .map(
        (s) => `<a class="zeile" href="#kunde/${esc(s.id)}"><i>${esc(s.ort)}</i><div>
          ${s.signale.length ? s.signale.map((x) => `<b>${esc(x.text)}</b>`).join("") : `<b>Noch nichts Bestätigtes</b>`}
          <small>${[
            s.offene_zusagen ? `${s.offene_zusagen} offene Zusage${s.offene_zusagen === 1 ? "" : "n"}` : "",
            Object.entries(s.kanaele)
              .map(([kk, n]) => `${KANAL[kk] || kk} ${n}`)
              .join(", "),
            s.letzter_kontakt ? `zuletzt ${datum(s.letzter_kontakt)}` : "",
          ]
            .filter(Boolean)
            .join(" · ")}</small></div></a>`,
      )
      .join("")}</div>
      <p class="fein">Nennt dein Diktat genau einen Standort, landet der Termin dort. Sonst bei der Zentrale.</p>`;
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="${k.zentrale ? `#kunde/${esc(k.zentrale.id)}/standorte` : "#kunden"}" aria-label="Zurück">←</button><span class="lab">${k.zentrale ? `Standort von ${esc(k.zentrale.name)}` : k.standorte.length ? `Key Account · ${k.standorte.length} Standorte` : "Kunde"}</span></div>
      <h1>${esc(k.name)}</h1>
      <p class="fein">${esc([k.branche, k.region].filter(Boolean).join(" · "))}</p>
      <div class="reiter" role="tablist">${[
        ["bild", "Bild"],
        ...(k.standorte.length ? [["standorte", "Standorte"]] : []),
        ["personen", "Personen"],
        ["verlauf", "Verlauf"],
      ]
        .map(
          ([r, t]) => `<button role="tab" aria-selected="${r === reiter}" data-reiter="${r}">${t}</button>`,
        )
        .join("")}</div>
      ${reiter === "personen" ? personen : reiter === "verlauf" ? verlauf : reiter === "standorte" && k.standorte.length ? standorte : bild}
      <div class="zwei"><button class="knopf leer" id="vorbereiten">Vorbereiten</button><button class="knopf blau" id="erzaehlen">Erzählen ●</button></div>`;
    app
      .querySelectorAll("[data-reiter]")
      .forEach((b) => b.addEventListener("click", () => SEITEN.kunde(id, b.dataset.reiter)));
    app.querySelector("#vorbereiten").addEventListener("click", () => (location.hash = `#vorbereiten/${id}`));
    app.querySelector("#erzaehlen").addEventListener("click", async () => {
      const r = await api("/api/kontakte", { method: "POST", body: JSON.stringify({ kunde_id: id }) });
      location.hash = `#diktat/${r.id}`;
    });
    app.querySelectorAll("[data-erledigt]").forEach((b) =>
      b.addEventListener("click", async () => {
        await api(`/api/zusagen/${b.dataset.erledigt}/erledigt`, { method: "POST", body: "{}" });
        SEITEN.kunde(id);
      }),
    );
  },

  async vorbereiten(id) {
    zeigeNav("#kunden");
    const [k, feldAntwort, woche] = await Promise.all([
      api(`/api/kunden/${id}`),
      api("/api/feld").catch(() => ({ feld: null })),
      api("/api/woche").catch(() => ({ tagebuch: [] })),
    ]);
    const v = k.vorbereitung;
    const versuch = woche.tagebuch.find((t) => Date.now() - new Date(t.datum).getTime() < 14 * 86400000);
    const f = feldAntwort.feld;
    const ART = { feld: "Dein Feld", zusage: "Zusage", klaeren: "Offen", signal: "Nachhaken" };
    const feldPunkt = v.punkte.find((p) => p.art === "feld");
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#kunde/${esc(id)}" aria-label="Zurück">←</button><span class="lab">Vor dem Termin</span></div>
      <h1>${esc(k.name)}</h1>
      ${v.einstieg ? `<div class="box kante"><span class="lab">Einstieg</span><p><b>${esc(v.einstieg.text)}</b></p><p class="fein">${esc(v.einstieg.beleg)}</p></div>` : `<div class="box"><span class="lab">Erster Termin</span><p>Noch kein bestätigter Bericht zu diesem Kunden. Hör gut zu, wer was entscheidet.</p></div>`}
      <div class="liste">${v.punkte.map((p) => `<div class="zeile ${p.art === "feld" ? "feld" : ""}"><i class="${p.art === "klaeren" ? "typ-OFFEN" : p.art === "feld" ? "typ-SIGNAL" : ""}">${ART[p.art] || ""}</i><div><b>${esc(p.text)}</b><small>${esc(p.beleg)}</small></div></div>`).join("") || `<p class="fein">Nichts Offenes. Gute Ausgangslage.</p>`}</div>
      ${v.wissen.length ? `<div class="liste">${v.wissen.map((w) => `<div class="zeile"><i class="typ-FAKT">Fakt</i><div><b>${esc(w.text)}</b><small>${esc(w.beleg)}</small></div></div>`).join("")}</div>` : ""}
      ${f ? `<div class="box kante"><span class="lab">Dein Feld heute</span><p class="zitat-gross">${esc(feldFrage(f))}</p></div>` : ""}
      ${versuch ? `<div class="box"><span class="lab">Dein Versuch aus dem Wochenrückblick · nur für dich</span><p><b>${esc(versuch.text)}</b></p></div>` : ""}
      ${f && feldPunkt ? `<button class="knopf leer" id="impuls">Impuls fürs Auto ansehen</button>` : ""}
      ${k.themen.some((t) => ["wettbewerb", "budget"].includes(t.thema)) ? `<button class="knopf leer" id="einwand">Einwand-Hilfe: Preis und Wettbewerb</button>` : ""}
      <button class="knopf dunkel" id="erzaehlen">Nach dem Termin erzählen</button>`;
    app.querySelector("#impuls")?.addEventListener("click", () => (location.hash = `#impuls/${id}`));
    app.querySelector("#einwand")?.addEventListener("click", () => (location.hash = "#wissen/Preis"));
    app.querySelector("#erzaehlen").addEventListener("click", async () => {
      const r = await api("/api/kontakte", { method: "POST", body: JSON.stringify({ kunde_id: id }) });
      location.hash = `#diktat/${r.id}`;
    });
  },

  async impuls(id) {
    nav.hidden = true;
    document.body.classList.add("voll");
    const [k, feldAntwort] = await Promise.all([
      api(`/api/kunden/${id}`),
      api("/api/feld").catch(() => ({ feld: null })),
    ]);
    const f = feldAntwort.feld;
    const offen = k.vorbereitung.punkte.find((p) => p.art === "feld" || p.art === "klaeren");
    app.innerHTML = `
      <div class="voll-seite blau">
        <div class="top"><button class="zurueck" data-zurueck aria-label="Zurück">←</button><span class="lab">Coach · vor dem Termin</span></div>
        <div class="luft"></div>
        <span class="lab">Heute bei ${esc(k.name)}</span>
        <h1>${f && /entscheid/i.test(f.name) ? "Frag früh, wer mit am Tisch sitzt." : esc(f ? f.name : "Hör gut zu.")}</h1>
        ${offen ? `<p>${esc(offen.text)}</p><p class="fein">${esc(offen.beleg)}</p>` : ""}
        ${f && /entscheid/i.test(f.name) ? `<div class="zitat-kasten">„Wer schaut sich das außer Ihnen noch an?“</div>` : ""}
        <div class="luft"></div>
        <div class="chips"><button class="knopf-rahmen" id="probier">Probier ich</button><button class="knopf-rahmen" id="nicht">Passt heute nicht</button></div>
      </div>`;
    const zurueck = () => (location.hash = `#vorbereiten/${id}`);
    app.querySelector("#probier").addEventListener("click", zurueck);
    app.querySelector("#nicht").addEventListener("click", zurueck);
  },

  async wissen(q = "") {
    zeigeNav("#wissen");
    const frage = decodeURIComponent(q);
    const { treffer } = await api(`/api/wissen?q=${encodeURIComponent(frage)}`);
    const ART = {
      einwand: "Einwand",
      produkt: "Produkt",
      playbook: "Playbook",
      referenz: "Referenz",
      preisregel: "Preisregel",
      faq: "Frage",
    };
    const karte = (e) => `
      <div class="wissen">
        <span class="lab">${ART[e.art] || ""}</span>
        <h2>${esc(e.titel)}</h2>
        ${e.antworten
          .map(
            (a) =>
              `<div class="antwort-w"><p>${esc(a.text)}</p><div class="meta"><span class="pill ${a.tauglich === "kunde" ? "ok" : "int"}">${a.tauglich === "kunde" ? "Kundentauglich" : "Nur intern"}</span><span>${esc(a.quelle)} · ${esc(a.gueltig)}</span></div></div>`,
          )
          .join("")}
        ${e.offen ? `<div class="antwort-w offen"><p>${esc(e.offen)}</p></div>` : ""}
      </div>`;
    app.innerHTML = `
      <div class="top"><span class="lab">Wissen</span></div>
      <form id="wform"><input class="eingabe" id="wq" type="search" value="${esc(frage)}" placeholder="z. B. Letztes Mal war der Preis das Thema" aria-label="Wissen fragen"></form>
      <div class="chips">${["Preis", "Lieferanten", "Baumarkt", "Regal", "Entscheider"].map((c) => `<button data-q="${c}">/${c.toLowerCase()}</button>`).join("")}</div>
      ${frage ? "" : `<span class="lab">Häufige Einwände</span>`}
      ${treffer.map(karte).join("") || `<p class="fein">Dazu gibt es noch kein freigegebenes Wissen. Frag in deinem nächsten Diktat oder bei deiner Führungskraft.</p>`}
      <p class="fein">Jede Antwort mit Quelle und Gültigkeit. Beispielinhalte.</p>`;
    app.querySelector("#wform").addEventListener("submit", (e) => {
      e.preventDefault();
      location.hash = `#wissen/${encodeURIComponent(app.querySelector("#wq").value)}`;
    });
    app
      .querySelectorAll("[data-q]")
      .forEach((b) =>
        b.addEventListener("click", () => (location.hash = `#wissen/${encodeURIComponent(b.dataset.q)}`)),
      );
  },

  // Wissen pflegen (A4): Vertriebsleitung und Admin. Entwurf, Freigabe, Ablaufdatum. Ändern setzt die Freigabe zurück.
  async wissenpflege() {
    zeigeNav(ROLLE === "admin" ? "#zustaendigkeit" : "#einstellungen");
    const w = await api("/api/wissen/pflege");
    const ART = {
      einwand: "Einwand",
      produkt: "Produkt",
      playbook: "Playbook",
      referenz: "Referenz",
      preisregel: "Preisregel",
      faq: "Frage",
    };
    const STAND = {
      entwurf: "Entwurf, noch nicht sichtbar",
      frei: "Freigegeben",
      abgelaufen: "Abgelaufen, nicht mehr sichtbar",
    };
    const formular = (e) => `<form class="wpflege"${e ? ` data-id="${esc(e.id)}"` : ""}>
        <label class="lab">Art</label><select class="eingabe" name="art">${w.arten.map((a) => `<option value="${a}"${a === (e?.art ?? "einwand") ? " selected" : ""}>${esc(ART[a] || a)}</option>`).join("")}</select>
        <label class="lab">Titel</label><input class="eingabe" name="titel" required minlength="3" maxlength="120" value="${esc(e?.titel ?? "")}" placeholder="„Wir haben schon einen Lieferanten.“">
        <label class="lab">Antwort</label><textarea class="eingabe" name="text" rows="4" required minlength="10" maxlength="2000">${esc(e?.text ?? "")}</textarea>
        <label class="lab">Quelle</label><input class="eingabe" name="quelle" required minlength="3" maxlength="200" value="${esc(e?.quelle ?? "")}" placeholder="Freigabe durch Marketing">
        <label class="lab"><input type="checkbox" name="kunde"${e?.kundentauglich ? " checked" : ""}> kundentauglich (sonst nur intern)</label>
        <label class="lab">Gültig bis (leer = ohne Ablauf)</label><input class="eingabe" name="bis" type="date" value="${esc(e?.gueltig_bis ?? "")}">
        <button class="knopf dunkel">${e ? "Speichern" : "Als Entwurf anlegen"}</button>${e && e.stand === "entwurf" ? ' <button type="button" class="knopf blau" data-frei>Freigeben</button>' : ""}${e ? ' <button type="button" class="knopf" data-loeschen>Löschen</button>' : ""}
        <p class="fein" aria-live="polite"></p></form>`;
    app.innerHTML = `
      <div class="top"><span class="lab">Wissen pflegen</span></div>
      <h1>Was Verkäufer auf Zuruf finden</h1>
      <p class="fein">Neue Einträge sind Entwürfe. Sichtbar unter „Wissen“ werden sie erst nach der Freigabe und nur bis zum Ablaufdatum. Wer einen freigegebenen Eintrag ändert, muss ihn neu freigeben. Keine Kundennamen in kundentauglichen Antworten.</p>
      <div class="liste">${
        w.eintraege.length
          ? w.eintraege
              .map(
                (
                  e,
                ) => `<div class="zeile"><i>${esc(ART[e.art] || e.art)}</i><div><b>${esc(e.titel)}</b><small>${esc(STAND[e.stand])}${e.stand === "frei" && e.freigegeben_von ? ` · ${esc(e.freigegeben_von)}, ${datum(e.freigegeben_am)}` : ""}${e.gueltig_bis ? ` · bis ${datum(e.gueltig_bis)}` : ""} · ${e.kundentauglich ? "kundentauglich" : "intern"}</small>
                <details><summary>Ändern …</summary>${formular(e)}</details></div></div>`,
              )
              .join("")
          : `<p class="fein">Noch keine eigenen Einträge. Unter „Wissen“ stehen bis dahin die Beispielinhalte.</p>`
      }</div>
      <details class="box"><summary>Neuer Eintrag</summary>${formular(null)}</details>`;
    app.querySelectorAll("form.wpflege").forEach((f) => {
      const info = f.querySelector("p[aria-live]");
      const nochmal = () => setTimeout(() => SEITEN.wissenpflege(), 700);
      f.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const d = new FormData(f);
        try {
          await api("/api/wissen/pflege", {
            method: "POST",
            body: JSON.stringify({
              id: f.dataset.id || null,
              art: d.get("art"),
              titel: d.get("titel"),
              text: d.get("text"),
              quelle: d.get("quelle"),
              kundentauglich: d.get("kunde") === "on",
              gueltig_bis: d.get("bis") || null,
            }),
          });
          info.textContent = "Gespeichert als Entwurf.";
          nochmal();
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      });
      f.querySelector("[data-frei]")?.addEventListener("click", async () => {
        try {
          await api(`/api/wissen/pflege/${f.dataset.id}/freigeben`, { method: "POST" });
          info.textContent = "Freigegeben.";
          nochmal();
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      });
      f.querySelector("[data-loeschen]")?.addEventListener("click", async () => {
        try {
          await api(`/api/wissen/pflege/${f.dataset.id}`, { method: "DELETE" });
          SEITEN.wissenpflege();
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      });
    });
  },
};
