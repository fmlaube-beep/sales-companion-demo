import {
  FEHLERTEXT,
  SEITEN,
  WARTE,
  api,
  app,
  bindeExport,
  datum,
  datumLang,
  esc,
  exportBox,
  fehlerBox,
  feldFrage,
  nav,
  rekorder,
  status,
  testHinweis,
  zeigeNav,
} from "../kern.js?v=202612170841";

export default {
  async termin() {
    zeigeNav("#heute");
    const kunden = await api("/api/kunden");
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-zurueck aria-label="Zurück">←</button><span class="lab">Neuer Bericht</span></div>
      <h1>Bei wem warst du?</h1>
      <div class="liste">${kunden
        .map(
          (k) =>
            `<button class="eintrag" data-kunde="${esc(k.id)}"><div><b>${esc(k.name)}</b><small>${esc(k.branche || "")}</small></div><span class="marke b">Wählen</span></button>`,
        )
        .join("")}</div>
      <p class="fein">Neuer Kunde? Unter „Kunden“ anlegen.</p>`;
    app.querySelectorAll("[data-kunde]").forEach((b) =>
      b.addEventListener("click", async () => {
        const r = await api("/api/kontakte", {
          method: "POST",
          body: JSON.stringify({ kunde_id: b.dataset.kunde }),
        });
        location.hash = `#diktat/${r.id}`;
      }),
    );
  },

  async diktat(id) {
    zeigeNav("#heute");
    const [k, st, beispiele, feldAntwort] = await Promise.all([
      api(`/api/kontakte/${id}`),
      status(),
      api("/api/beispiele"),
      api("/api/feld").catch(() => ({ feld: null })),
    ]);
    const f = feldAntwort.feld;
    const r = rekorder();
    const kannAudio = r.verfuegbar && st.spracherkennung;
    const uhrzeit = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    app.innerHTML = `
      <div id="vorher" style="display:contents">
        <div class="top"><button class="zurueck" data-zurueck aria-label="Zurück">←</button><span class="lab">${esc(k.kunde || "Termin")} · ${uhrzeit}</span></div>
        <h1>Erzähl, als wär ich dabei gewesen.</h1>
        <div class="impulse">
          <div><em>1</em><b>Wer war da, in welcher Rolle?</b></div>
          <div><em>2</em><b>Wie war die Stimmung, wann kippte sie?</b></div>
          <div><em>3</em><b>Was hat dich überrascht?</b></div>
        </div>
        ${
          kannAudio
            ? `<button class="mic" id="mic" aria-label="Aufnahme starten"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="8.5" y="2" width="7" height="13" rx="3.5"/></svg></button><p class="fein zeit">Tippen und sprechen. Pausen sind okay.</p>`
            : `<p class="fein">Spracherkennung ist in dieser Demo noch nicht eingerichtet. Schreib den Bericht oder nimm ein Beispiel.</p>`
        }
        <span class="lab">Beispieldiktat (erfunden)</span>
        <div class="liste">${beispiele.map((b) => `<button class="eintrag" data-beispiel="${esc(b.id)}"><div><b>${esc(b.kunde)}</b><small>${esc(b.titel)}</small></div><span class="marke b">Abspielen</span></button>`).join("")}</div>
        <details ${kannAudio ? "" : "open"}><summary class="lab">Stattdessen tippen</summary>
          <form id="textform" class="box"><textarea name="text" placeholder="War heute bei …" required minlength="20"></textarea><button class="knopf dunkel">Fertig</button></form>
        </details>
        <div id="meldung"></div>
        ${testHinweis(st)}
      </div>
      <div id="laeuft" class="voll-seite dk" hidden>
        <div class="top"><span class="lab" style="color:#6f86ff">● Diktat · nach dem Termin</span><span class="riesig" id="zeit" style="font-size:32px">0:00</span></div>
        <span class="lab">${esc(k.kunde || "Termin")}</span>
        <div class="luft"></div>
        ${f ? `<span class="lab">Denk an dein Feld</span><h2>${esc(feldFrage(f))}</h2>` : `<span class="lab">Erzähl einfach</span><h2>Wer war da, wie war die Stimmung, was kommt als Nächstes?</h2>`}
        <div class="welle an" aria-hidden="true">${Array.from({ length: 22 }, () => "<i></i>").join("")}</div>
        <button class="knopf blau" id="fertig">Fertig</button>
        <div id="meldung2"></div>
      </div>
      <div id="arbeitet" class="voll-seite dk" hidden>
        <div class="luft"></div>
        <span class="lab">Einen Moment</span>
        <h1>Ich schreibe den Bericht.</h1>
        <p class="fein">Jede Aussage bekommt ein wörtliches Zitat. Was du nur vermutest, steht als Vermutung drin.</p>
        <div class="welle an" aria-hidden="true">${Array.from({ length: 22 }, () => "<i></i>").join("")}</div>
        <div class="luft"></div>
      </div>`;
    const zeige = (welche) => {
      for (const t of ["vorher", "laeuft", "arbeitet"]) app.querySelector("#" + t).hidden = t !== welche;
      app.querySelector("#vorher").style.display = welche === "vorher" ? "contents" : "none";
      nav.hidden = welche !== "vorher";
      document.body.classList.toggle("voll", welche !== "vorher");
    };
    const melde = (html) => (app.querySelector("#meldung").innerHTML = html);
    async function senden(body, typ) {
      zeige("arbeitet");
      try {
        await api(`/api/kontakte/${id}/diktat`, {
          method: "POST",
          body,
          headers: typ ? { "content-type": typ } : undefined,
        });
        await WARTE.raus(id).catch(() => {});
        location.hash = `#kontakt/${id}`;
      } catch (err) {
        zeige("vorher");
        // Audit F5: Funkloch. Das Diktat bleibt auf dem Handy, bis es angekommen ist.
        if (err instanceof TypeError) {
          const gemerkt = await WARTE.rein({ id, body, typ, zeit: Date.now() }).then(
            () => true,
            () => false,
          );
          melde(
            `<div class="box kante"><span class="lab">Kein Netz</span><p>${gemerkt ? "Dein Diktat ist auf dem Handy gespeichert. Es geht von selbst raus, sobald du wieder Netz hast, auch wenn du die App schließt." : "Dein Diktat ist noch in dieser Seite. Lass sie offen und sende es, sobald du Netz hast."}</p><button class="knopf blau" id="nochmal">Noch einmal senden</button></div>`,
          );
          app.querySelector("#nochmal").addEventListener("click", () => senden(body, typ));
        } else melde(fehlerBox(err));
      }
    }
    app.querySelector("#textform").addEventListener("submit", (e) => {
      e.preventDefault();
      senden(JSON.stringify({ text: new FormData(e.target).get("text") }));
    });
    app
      .querySelectorAll("[data-beispiel]")
      .forEach((b) =>
        b.addEventListener("click", () => senden(JSON.stringify({ beispiel: b.dataset.beispiel }))),
      );
    const mic = app.querySelector("#mic");
    if (mic) {
      let uhr = null;
      mic.addEventListener("click", async () => {
        try {
          await r.start();
        } catch {
          melde(
            fehlerBox(
              "Kein Zugriff aufs Mikrofon. Bitte in den Einstellungen erlauben oder den Text tippen.",
            ),
          );
          return;
        }
        zeige("laeuft");
        const t0 = Date.now();
        uhr = setInterval(() => {
          const s = Math.floor((Date.now() - t0) / 1000);
          app.querySelector("#zeit").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
        }, 500);
      });
      app.querySelector("#fertig").addEventListener("click", async () => {
        clearInterval(uhr);
        const blob = await r.stop();
        senden(blob, blob.type);
      });
    }
  },

  // Tagebuch (R6, Menüpunkt der Konzept-Wischserie): die eigenen Berichte, nur für dich.
  async tagebuch() {
    zeigeNav("#tagebuch");
    const { berichte } = await api("/api/tagebuch");
    const ZUSTAND = {
      confirmed: "Bestätigt",
      stored: "Bestätigt",
      routed: "Bestätigt",
      synced: "Im CRM",
      questions_open: "Fragen offen",
      extracted: "Bitte prüfen",
      matched: "Bitte prüfen",
    };
    app.innerHTML = `
      <div class="k-kopf"><small>Tagebuch · nur für dich</small><h1>Deine Berichte</h1></div>
      <div class="liste">${
        berichte
          .map(
            (x) =>
              `<button class="eintrag" data-go="#kontakt/${esc(x.id)}"><div><b>${esc(x.kunde || "Ohne Kunde")}</b><small>${esc(datum(x.datum))}${x.zusammenfassung ? ` · ${esc(x.zusammenfassung)}` : ""}</small></div><span class="marke ${x.fragen_offen ? "b" : "m"}">${esc(x.fragen_offen ? `${x.fragen_offen} ${x.fragen_offen === 1 ? "Frage" : "Fragen"}` : ZUSTAND[x.zustand] || "In Arbeit")}</span></button>`,
          )
          .join("") || `<p class="fein">Noch keine Berichte. Nach dem nächsten Termin einfach erzählen.</p>`
      }</div>
      <button class="knopf leer" data-go="#woche">Wochenrückblick</button>`;
  },

  async kontakt(id) {
    zeigeNav("#heute");
    const k = await api(`/api/kontakte/${id}`);
    const b = k.bericht;
    const kopf = `<div class="top"><button class="zurueck" data-go="#heute" aria-label="Zurück">←</button><span class="lab">Bericht · ${esc(k.kunde || "Termin")} · ${datum(k.zeit)}</span></div>`;
    if (!b && k.zustand === "transcribed" && !k.fehlercode) {
      // Audit F5: Bericht entsteht im Hintergrund. Alle 1,5 Sekunden nachsehen, höchstens drei Minuten.
      app.innerHTML = `${kopf}<div class="box"><span class="lab">Einen Moment</span><h2>Dein Bericht entsteht</h2><p class="fein">Dein Diktat ist sicher gespeichert. Du kannst die App auch schließen, der Bericht wartet hier auf dich.</p><div class="punkte" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
      const start = Date.now();
      const warte = async () => {
        if (location.hash !== `#kontakt/${id}`) return;
        const n = await api(`/api/kontakte/${id}`).catch(() => null);
        if (n && (n.bericht || n.zustand !== "transcribed" || n.fehlercode)) return SEITEN.kontakt(id);
        if (Date.now() - start < 180000) setTimeout(warte, 1500);
      };
      setTimeout(warte, 1500);
      return;
    }
    if (!b) {
      app.innerHTML = `${kopf}<h2>Noch kein Bericht</h2>${k.fehlercode ? fehlerBox(FEHLERTEXT[k.fehlercode] || "Beim Verarbeiten ist etwas schiefgegangen.") : ""}<button class="knopf blau" data-go="#diktat/${esc(id)}">Diktat aufnehmen</button>`;
      return;
    }
    // Nach dem Diktat (R6, Konzept-Folien 2, 3, 8, 12): Transkript markiert, Rückfragen, Bericht mit Beleg.
    const NAME = { FAKT: "Fakt", HYPOTHESE: "Vermutung", OFFEN: "Offen", SIGNAL: "Hinweis" };
    const bestaetigt = k.zustand === "confirmed";
    const weg = new Set(k.erkenntnisse.filter((e) => e.status === "verworfen").map((e) => e.id));
    const fragen = k.fragen || [];
    const n = fragen.length;
    const minuten = Math.max(1, Math.round((Date.now() - new Date(k.zeit).getTime()) / 60000));
    // R7-02: Mit echtem Sprachmodell kommen die Rückfragen einige Sekunden nach dem Bericht. Bis dahin nachsehen.
    const wartetAufFragen = k.fertig === false && k.zustand !== "confirmed";
    const titel = wartetAufFragen
      ? "Dein Bericht steht"
      : n === 0
        ? "Heute keine Rückfragen"
        : n === 1
          ? "Nur eine Frage heute"
          : `${n} kurze Fragen`;
    if (wartetAufFragen) {
      const start = Date.now();
      const nachsehen = async () => {
        if (location.hash !== `#kontakt/${id}`) return;
        const neu = await api(`/api/kontakte/${id}`).catch(() => null);
        if (neu && (neu.fertig || (neu.fragen || []).length > n)) return SEITEN.kontakt(id);
        if (Date.now() - start < 90000) setTimeout(nachsehen, 2000);
      };
      setTimeout(nachsehen, 2000);
    }
    const frage = (f, i) => {
      const fokus = f.luecke === "fokus";
      const beantwortet = f.antwort !== null || f.uebersprungen;
      return `
      <div class="k-karte frage" data-f="${esc(f.id)}">
        <div class="t">${f.luecke === "steuerung" ? "Frage der Zentrale" : `Rückfrage ${i + 1} von ${n}`}${fokus ? " · dein Fokus" : ""}</div>
        ${fokus ? `<p>${esc(f.frage)}</p>` : `<div class="k-frage" style="font-size:20px">${esc(f.frage)}</div>`}
        <div class="k-opts">${f.optionen
          .map(
            (o) =>
              `<button data-antwort="${esc(o)}" class="${f.antwort === o ? "an" : ""}" ${beantwortet || bestaetigt ? "disabled" : ""}>${esc(o)}</button>`,
          )
          .join(
            "",
          )}${beantwortet || bestaetigt ? (f.uebersprungen ? `<span class="fein">Übersprungen</span>` : "") : `<button class="klein" data-skip="1">Überspringen</button>`}</div>
        ${!fokus ? `<p class="fein" style="margin-top:8px">${esc(f.grund)}</p>` : `<p class="fein" style="margin-top:8px">${esc(f.grund)}</p>`}
      </div>`;
    };
    const heuteIso = new Date().toISOString().slice(0, 10);
    const zusageOk = (k.zusagen || []).filter((z) => z.faellig && z.faellig >= heuteIso);
    const zeile = (e) => `
      <div class="k-zeile ${weg.has(e.id) ? "durch" : ""}" data-e="${esc(e.id)}">
        <span class="k-tag ${esc(e.typ)}">${NAME[e.typ] || esc(e.typ)}</span>
        <div style="flex:1"><b>${esc(e.text)}</b><small>„${esc(e.zitat)}“</small>
        ${bestaetigt ? "" : `<button class="klein" data-weg="${esc(e.id)}">${weg.has(e.id) ? "Doch behalten" : "Stimmt nicht"}</button>`}</div>
      </div>`;
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#tagebuch" aria-label="Zurück">←</button><span class="lab">${esc(k.kunde || "Termin")} · ${datum(k.zeit)}</span></div>
      <div class="k-kopf"><small>Nach deinem Diktat · vor ${minuten} Min.</small><h1>${bestaetigt ? "Dein Bericht" : titel}</h1></div>
      ${
        k.transkript
          ? `<div class="k-karte"><div class="t">Aus deinem Diktat</div><div class="k-transkript">${markiere(k.transkript, k)}</div>
        <div class="k-legende"><span class="m-a">Wer</span><span class="m-s">Stimmung</span><span class="m-f">Fakt</span><span class="m-h">Vermutung</span><span class="m-w">Wörtlich</span><span class="m-u">Überraschung</span></div></div>`
          : ""
      }
      ${erzaehlKarte(k.bausteine)}
      ${fragen.map(frage).join("")}
      ${wartetAufFragen ? `<div class="k-karte frage warten"><div class="t">Gleich da</div><p>Ich prüfe noch, ob eine kurze Rückfrage hilft.</p><div class="punkte" aria-hidden="true"><i></i><i></i><i></i></div></div>` : ""}
      ${k.einstieg_erkannt ? `<div class="k-ok"><i>✓</i><span>Dein vorgemerkter Einstieg hat stattgefunden. Nur du siehst das.</span></div>` : ""}
      ${zusageOk.map((z) => `<div class="k-ok"><i>✓</i><span>Zusage erkannt: ${esc(z.was)} bis ${esc(datumLang(z.faellig))} steht im Kalender.</span></div>`).join("")}
      <div class="k-karte"><div class="t">${esc(b.zusammenfassung)}</div>
        ${k.erkenntnisse.map(zeile).join("") || `<p class="fein">Keine Erkenntnisse erkannt.</p>`}
        ${(k.zusagen || []).map((z) => `<div class="k-zeile"><span class="k-tag FAKT">Zusage</span><div><b>${esc(z.was)}${z.faellig ? ` · ${esc(datumLang(z.faellig))}` : ""}</b><small>„${esc(z.zitat)}“</small></div></div>`).join("")}
        ${b.verworfen ? `<p class="fein">${b.verworfen} Aussage${b.verworfen === 1 ? "" : "n"} ohne passenden Beleg weggelassen.</p>` : ""}
      </div>
      ${
        bestaetigt
          ? `<button class="knopf dunkel" data-go="#gespeichert/${esc(id)}">Was daraus wird</button>${k.kunde_id ? `<button class="knopf leer" data-go="#kunde/${esc(k.kunde_id)}">Kundenkarte öffnen</button>` : ""}` +
            exportBox(id, k)
          : `<div class="zwei"><button class="knopf leer" id="aendern">Ändern</button><button class="knopf dunkel" id="passt">Passt</button></div>
             <p class="fein">Erst nach „Passt“ geht der Bericht ins Kundengedächtnis.${fragen.some((f) => f.antwort === null && !f.uebersprungen) ? " Offene Rückfragen gelten dann als übersprungen." : ""}</p>`
      }`;
    if (bestaetigt) bindeExport(id);
    app.querySelectorAll("[data-weg]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const eid = btn.dataset.weg;
        if (weg.has(eid)) weg.delete(eid);
        else weg.add(eid);
        btn.textContent = weg.has(eid) ? "Doch behalten" : "Stimmt nicht";
        btn.closest(".k-zeile").classList.toggle("durch", weg.has(eid));
      }),
    );
    const sende = async (el, body) => {
      const box = el.closest("[data-f]");
      box.querySelectorAll("button").forEach((x) => (x.disabled = true));
      try {
        await api(`/api/kontakte/${id}/fragen/${box.dataset.f}`, {
          method: "POST",
          body: JSON.stringify(body),
        });
      } catch (err) {
        box.insertAdjacentHTML("beforeend", fehlerBox(err));
        return;
      }
      SEITEN.kontakt(id);
    };
    app
      .querySelectorAll("[data-antwort]")
      .forEach((btn) => btn.addEventListener("click", () => sende(btn, { antwort: btn.dataset.antwort })));
    app
      .querySelectorAll("[data-skip]")
      .forEach((btn) => btn.addEventListener("click", () => sende(btn, { ueberspringen: true })));
    app.querySelector("#aendern")?.addEventListener("click", () => (location.hash = `#diktat/${id}`));
    app.querySelector("#passt")?.addEventListener("click", async () => {
      await api(`/api/kontakte/${id}/bestaetigen`, {
        method: "POST",
        body: JSON.stringify({ verworfen: [...weg] }),
      });
      location.hash = `#gespeichert/${id}`;
    });
  },
};

/** Transkript mit Markierungen: wer, Stimmung, Fakt, Vermutung, Wörtliches, Überraschung, Zusage (aus den geprüften Zitaten). */
// Erzähl-Coach (Konzept „Erzählen lernen“): welche der acht Bausteine im Diktat stecken. Nur für die Person selbst,
// keine Note. Fehlt etwas Wichtiges, eine Einladung für das nächste Mal, keine Pflicht.
function erzaehlKarte(b) {
  if (!b || !Array.isArray(b.bausteine)) return "";
  const n = b.anzahl ?? b.bausteine.filter((x) => x.da).length;
  return `
      <div class="k-karte k-erzaehl">
        <div class="t">Erzählen · nur für dich</div>
        <div class="k-erz-kopf"><b>${n}</b><span>von 8 Bausteinen drin</span></div>
        <div class="k-erz-balken" aria-hidden="true">${b.bausteine.map((x) => `<i class="${x.da ? "da" : ""}"></i>`).join("")}</div>
        <div class="k-erz-liste">${b.bausteine.map((x) => `<span class="${x.da ? "da" : ""}">${x.da ? "✓ " : ""}${esc(x.titel)}</span>`).join("")}</div>
        ${b.frage && n < 8 ? `<p class="k-erz-noch"><b>Erzähl noch kurz:</b> ${esc(b.frage.text)}</p><p class="fein">Fürs nächste Diktat. Je besser erzählt wird, desto weniger fragt der Companion nach.</p>` : `<p class="fein">Gut erzählt. Hier muss der Companion kaum nachfragen.</p>`}
      </div>`;
}

function markiere(text, k) {
  const b = k.bericht || {};
  const spannen = [];
  const finde = (zitat, cls) => {
    if (!zitat || zitat.length < 4) return;
    let i = text.indexOf(zitat);
    if (i < 0) i = text.toLowerCase().indexOf(zitat.toLowerCase());
    if (i >= 0) spannen.push([i, i + zitat.length, cls]);
  };
  (b.gespraechspartner || []).forEach((p) => finde(p.zitat, "m-a"));
  if (b.stimmung?.zitat) finde(b.stimmung.zitat, "m-s");
  for (const m of text.matchAll(/[‚„"»]([^‚‘„“"»«]{6,})[‘“"«]/g))
    spannen.push([m.index, m.index + m[0].length, "m-w"]);
  (k.erkenntnisse || []).forEach((e) =>
    finde(e.zitat, { FAKT: "m-f", HYPOTHESE: "m-h", SIGNAL: "m-u" }[e.typ] || ""),
  );
  (k.zusagen || []).forEach((z) => finde(z.zitat, "m-z"));
  spannen.sort((x, y) => x[0] - y[0] || y[1] - x[1]);
  let html = "";
  let pos = 0;
  for (const [von, bis, cls] of spannen) {
    if (von < pos || !cls) continue;
    html += esc(text.slice(pos, von)) + `<mark class="${cls}">${esc(text.slice(von, bis))}</mark>`;
    pos = bis;
  }
  return html + esc(text.slice(pos));
}
