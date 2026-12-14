import {
  FEHLERTEXT,
  SEITEN,
  THEMA,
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
} from "../kern.js?v=202612141541";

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
    const NAME = { FAKT: "Fakt", HYPOTHESE: "Vermutung", OFFEN: "Offen", SIGNAL: "Hinweis" };
    const bestaetigt = k.zustand === "confirmed";
    const weg = new Set(k.erkenntnisse.filter((e) => e.status === "verworfen").map((e) => e.id));
    const zeile = (e) => `
      <div class="zeile ${weg.has(e.id) ? "durch" : ""}" data-e="${esc(e.id)}">
        <i class="typ-${esc(e.typ)}">${NAME[e.typ] || esc(e.typ)}<br><span class="thema">${esc(THEMA[e.thema] || e.thema)}</span></i>
        <div><b>${esc(e.text)}</b><small>„${esc(e.zitat)}“</small>
        ${bestaetigt ? "" : `<button class="klein" data-weg="${esc(e.id)}">${weg.has(e.id) ? "Doch behalten" : "Stimmt nicht"}</button>`}</div>
      </div>`;
    const fragen = k.fragen || [];
    const frage = (f, i) => {
      const beantwortet = f.antwort !== null || f.uebersprungen;
      return `
      <div class="frage" data-f="${esc(f.id)}">
        <span class="lab">${f.luecke === "steuerung" ? "Frage der Vertriebsleitung" : `${fragen.length === 1 ? "Eine Frage" : `Frage ${i + 1} von ${fragen.length}`} · bringt Klarheit`}</span>
        <b>${esc(f.frage)}</b>
        <small>${esc(f.grund)}</small>
        ${
          beantwortet
            ? `<p class="antwort">${f.uebersprungen ? "Übersprungen" : "Deine Antwort: " + esc(f.antwort)}</p>
               ${
                 bestaetigt || f.bewertung
                   ? f.bewertung
                     ? `<p class="fein">Danke, die Frage war für dich: ${esc(f.bewertung)}.</p>`
                     : ""
                   : `<div class="bewerten"><span class="fein">War die Frage sinnvoll?</span>${["hilfreich", "egal", "nervt"].map((r) => `<button class="klein" data-bew="${r}">${r[0].toUpperCase() + r.slice(1)}</button>`).join("")}</div>`
               }`
            : bestaetigt
              ? `<p class="fein">Nicht beantwortet.</p>`
              : `<div class="chips">${f.optionen.map((o) => `<button data-antwort="${esc(o)}">${esc(o)}</button>`).join("")}</div>
                 <button class="klein" data-skip="1">Überspringen</button>`
        }
      </div>`;
    };
    app.innerHTML = `${kopf}
      <h2 class="bericht-titel">${esc(b.zusammenfassung)}</h2>
      ${fragen.length ? `<div class="fragen">${fragen.map(frage).join("")}</div>` : ""}
      ${
        k.bausteine
          ? `<div class="bausteine-box"><span class="lab">Erzählen lernen</span><h3>${k.bausteine.anzahl} von 8 Bausteinen</h3>
              <div class="bausteine">${k.bausteine.bausteine.map((x) => `<span class="${x.da ? "da" : ""}">${esc(x.titel)}</span>`).join("")}</div>
              ${
                k.bausteine.frage && !bestaetigt
                  ? `<div class="ergaenzen"><span class="lab">Magst du noch ergänzen?</span><b>„${esc(k.bausteine.frage.text)}“</b><div class="chips"><button id="ergaenzen">Erzählen</button><button id="heute-nicht">Heute nicht</button></div></div>`
                  : k.bausteine.frage
                    ? ""
                    : `<p class="fein">Alles drin. Je vollständiger du erzählst, desto weniger fragt die App nach.</p>`
              }</div>`
          : ""
      }
      ${b.verworfen ? `<p class="fein">${b.verworfen} Aussage${b.verworfen === 1 ? "" : "n"} ohne passenden Beleg weggelassen.</p>` : ""}
      ${b.stimmung?.zitat ? `<div class="box blau"><span class="lab">Stimmung · ${esc(b.stimmung.label)}</span><p class="fein">„${esc(b.stimmung.zitat)}“</p></div>` : ""}
      <div class="liste">${k.erkenntnisse.map(zeile).join("") || `<p class="fein">Keine Erkenntnisse erkannt.</p>`}</div>
      ${
        k.zusagen.length
          ? `<div class="liste">${k.zusagen
              .map(
                (z) =>
                  `<div class="zeile"><i>Zusage</i><div><b>${esc(z.was)} · ${esc(datumLang(z.faellig))}</b><small>„${esc(z.zitat)}“</small></div></div>`,
              )
              .join("")}</div>`
          : ""
      }
      ${
        bestaetigt
          ? `<div class="box dunkel"><span class="lab">Bestätigt</span><p>Im Kundengedächtnis von ${esc(k.kunde || "diesem Kunden")}.</p>${k.kunde_id ? `<button class="knopf leer" data-go="#kunde/${esc(k.kunde_id)}">Kundenkarte öffnen</button>` : ""}</div>` +
            exportBox(id, k)
          : `
      <div class="zwei"><button class="knopf leer" id="aendern">Ändern</button><button class="knopf dunkel" id="passt">Passt</button></div>
      <p class="fein">Erst nach „Passt“ geht der Bericht ins Kundengedächtnis.${fragen.some((f) => f.antwort === null && !f.uebersprungen) ? " Offene Rückfragen gelten dann als übersprungen." : ""}</p>`
      }
      ${b.modus === "demo-regeln" ? `<p class="fein">Klick-Demo: Dein Text wurde direkt im Handy mit einfachen Regeln ausgewertet. Im Betrieb liest ein Sprachmodell mit, Zitate und Rückfragen werden dann genauer.</p>` : ""}`;
    if (bestaetigt) bindeExport(id);
    app.querySelectorAll("[data-weg]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const eid = btn.dataset.weg;
        if (weg.has(eid)) weg.delete(eid);
        else weg.add(eid);
        btn.textContent = weg.has(eid) ? "Doch behalten" : "Stimmt nicht";
        btn.closest(".zeile").classList.toggle("durch", weg.has(eid));
      }),
    );
    const sende = async (el, body) => {
      const fid = el.closest("[data-f]").dataset.f;
      el.closest(".frage")
        .querySelectorAll("button")
        .forEach((x) => (x.disabled = true));
      try {
        await api(`/api/kontakte/${id}/fragen/${fid}`, { method: "POST", body: JSON.stringify(body) });
      } catch (err) {
        el.closest(".frage").insertAdjacentHTML("beforeend", fehlerBox(err));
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
    app
      .querySelectorAll("[data-bew]")
      .forEach((btn) => btn.addEventListener("click", () => sende(btn, { bewertung: btn.dataset.bew })));
    app.querySelector("#aendern")?.addEventListener("click", () => (location.hash = `#diktat/${id}`));
    app.querySelector("#ergaenzen")?.addEventListener("click", () => (location.hash = `#diktat/${id}`));
    app
      .querySelector("#heute-nicht")
      ?.addEventListener("click", (e) => e.target.closest(".ergaenzen").remove());
    app.querySelector("#passt")?.addEventListener("click", async () => {
      await api(`/api/kontakte/${id}/bestaetigen`, {
        method: "POST",
        body: JSON.stringify({ verworfen: [...weg] }),
      });
      location.hash = `#gespeichert/${id}`;
    });
  },
};
