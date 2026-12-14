import { SEITEN, api, app, esc, fehlerBox, zeigeNav } from "../kern.js?v=202612142251";

export default {
  async theke(kid = "") {
    zeigeNav("#theke");
    const kunden = await api("/api/kunden");
    if (!kid) {
      app.innerHTML = `
        <div class="top"><span class="lab">Theke · ${new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span></div>
        <h1>Wer steht am Tresen?</h1>
        <input class="eingabe suche" id="suche" type="search" placeholder="Kunde suchen" aria-label="Kunde suchen">
        <div class="liste" id="kliste">${kunden.map((k) => `<button class="eintrag" data-k="${esc(k.id)}" data-name="${esc(k.name.toLowerCase())}"><div><b>${esc(k.name)}</b><small>${esc(k.branche || "")}</small></div><span class="marke b">Öffnen</span></button>`).join("")}</div>
        <p class="fein">Kein Headset, kein Diktat: Kunde öffnen, Impuls lesen, nach dem Gespräch zwei Chips antippen.</p>`;
      app.querySelector("#suche").addEventListener("input", (e) => {
        const q = e.target.value.trim().toLowerCase();
        app
          .querySelectorAll("#kliste [data-name]")
          .forEach((b) => (b.hidden = q && !b.dataset.name.includes(q)));
      });
      app
        .querySelectorAll("[data-k]")
        .forEach((b) => b.addEventListener("click", () => (location.hash = `#theke/${b.dataset.k}`)));
      return;
    }
    const k = await api(`/api/kunden/${kid}`);
    const fakt = (t) => k.themen.find((x) => x.thema === t)?.aktuell[0]?.text;
    const impuls = fakt("bedarf")
      ? `Laut letztem Besuch: ${fakt("bedarf")}. Kurz fragen, was gerade auf der Baustelle ansteht.`
      : fakt("wettbewerb")
        ? `Ein Wettbewerber war Thema. Kurz fragen, wie zufrieden er mit uns ist.`
        : "Kurz fragen, was nächste Woche ansteht, und anbieten, es zurückzulegen. Neu bei uns? Dann „Neukunde“ antippen: Ziel ist der zweite Kauf in 60 Tagen.";
    const CH = ["Interessant", "Nachfassen", "Produktfeld", "Spezialist", "Neukunde", "Wettbewerb"];
    const UNTER = {
      Spezialist: ["Maschinen", "Arbeitskleidung", "Flachdach", "Arbeitssicherheit"],
      Nachfassen: ["Heute, ruhige Stunde", "Morgen", "Diese Woche"],
      Wettbewerb: ["Preis", "Lieferzeit", "Sortiment"],
    };
    const wahl = new Map();
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#theke" aria-label="Zurück">←</button><span class="lab">Theke · Kunde</span></div>
      <h1>${esc(k.name)}</h1>
      <div class="box blau impuls-theke"><span class="lab">Impuls</span><p><b>${esc(impuls)}</b></p></div>
      <span class="lab">Quick-Protokoll · antippen</span>
      <div class="chips" id="chips">${CH.map((c) => `<button data-chip="${c}" aria-pressed="false">${c}</button>`).join("")}</div>
      <div id="unter"></div>
      <button class="knopf dunkel" id="vermerken" disabled>Vermerken</button>
      <div id="wohin"></div>`;
    const zeichne = () => {
      app.querySelectorAll("[data-chip]").forEach((b) => {
        b.setAttribute("aria-pressed", String(wahl.has(b.dataset.chip)));
        b.classList.toggle("an", wahl.has(b.dataset.chip));
      });
      app.querySelector("#unter").innerHTML = [...wahl.keys()]
        .filter((c) => UNTER[c])
        .map(
          (c) =>
            `<div class="unterwahl"><span class="lab">${c}</span><div class="chips">${UNTER[c].map((o) => `<button data-u="${c}" data-o="${esc(o)}" class="${wahl.get(c) === o ? "an" : ""}">${esc(o)}</button>`).join("")}</div></div>`,
        )
        .join("");
      app.querySelectorAll("[data-u]").forEach((b) =>
        b.addEventListener("click", () => {
          wahl.set(b.dataset.u, wahl.get(b.dataset.u) === b.dataset.o ? "" : b.dataset.o);
          zeichne();
        }),
      );
      app.querySelector("#vermerken").disabled = wahl.size === 0;
    };
    app.querySelectorAll("[data-chip]").forEach((b) =>
      b.addEventListener("click", () => {
        if (wahl.has(b.dataset.chip)) wahl.delete(b.dataset.chip);
        else wahl.set(b.dataset.chip, "");
        zeichne();
      }),
    );
    app.querySelector("#vermerken").addEventListener("click", async (e) => {
      e.target.disabled = true;
      const chips = [...wahl.entries()].map(([c, u]) => (u ? `${c}:${u}` : c));
      try {
        const r = await api("/api/theke", { method: "POST", body: JSON.stringify({ kunde_id: kid, chips }) });
        const hat = (c) => r.chips.find((x) => x.startsWith(c));
        const ziele = [
          [
            "CRM",
            "Kontakthistorie",
            `Eintrag bei ${k.name} mit Datum und den Chips. Keine Maske, kein Tippen.`,
            true,
          ],
          ["Niederlassung", "Nachfass-Liste", "Die App meldet sich, wenn es ruhig ist.", hat("Nachfassen")],
          [
            "Spezialvertrieb",
            "Lead",
            "Mit Kunde und Anlass. Die Rückmeldung kommt an die Theke zurück.",
            hat("Spezialist"),
          ],
          [
            "Außendienst",
            "Terminvorbereitung",
            "Erscheint beim nächsten Besuch als Hinweis.",
            hat("Interessant") || hat("Wettbewerb"),
          ],
          [
            "Quartalsziel",
            "Zähler der Niederlassung",
            "Zählt für das Ziel der Niederlassung.",
            hat("Produktfeld") || hat("Neukunde"),
          ],
        ];
        app.querySelector("#wohin").innerHTML =
          `<span class="lab">Vermerkt · ${r.verteilt} Hinweis${r.verteilt === 1 ? "" : "e"} verteilt</span><div class="wohin">${ziele
            .map(
              ([a, b, c, an]) =>
                `<div class="${an ? "an" : ""}"><small>${a}</small><b>${b}</b><p>${c}</p></div>`,
            )
            .join("")}</div><button class="knopf blau" data-go="#theke">Nächster Kunde</button>`;
        app.querySelector("#chips").remove();
        app.querySelector("#unter").remove();
        e.target.remove();
      } catch (err) {
        e.target.disabled = false;
        app.querySelector("#wohin").innerHTML = fehlerBox(err);
      }
    });
  },

  async ruhig() {
    zeigeNav("#ruhig");
    const { liste, ergebnisse } = await api("/api/theke/nachfassen");
    const offen = liste.filter((x) => !x.ergebnis);
    app.innerHTML = `
      <div class="top"><span class="lab">Ruhige Stunde · ${new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span></div>
      <h1>${offen.length ? `${offen.length} Kontakt${offen.length === 1 ? "" : "e"} warten` : "Alles nachgefasst"}</h1>
      ${offen.length ? `<div class="box blau"><span class="lab">Impuls · Nachfassen</span><p><b>Gerade ist es ruhig. ${offen.some((x) => x.wichtig) ? `Fang mit ${esc(offen.find((x) => x.wichtig).kunde)} an, das ist wichtig.` : "Das Wichtigste steht oben."}</b></p></div>` : ""}
      <div class="nachfass">${
        liste
          .map(
            (
              x,
              i,
            ) => `<div class="nf ${x.wichtig ? "wichtig" : ""} ${x.ergebnis ? "fertig" : ""}" data-id="${esc(x.kontakt_id)}">
            <div class="nf-kopf"><em>${i + 1}</em><b>${esc(x.kunde)}</b>${x.wichtig ? `<span class="marke b">Wichtig</span>` : ""}<small>${esc(x.zeit)}</small></div>
            <p class="fein">${esc(x.grund)}</p>
            <p class="nf-satz">${esc(x.einstieg)}</p>
            ${(x.rueckmeldungen || []).map((r) => `<p class="nf-rm"><b>Rückmeldung ${esc(r.von)}:</b> ${esc(r.text)}</p>`).join("")}
            ${x.ergebnis ? `<p class="nf-ok"><b>Im CRM vermerkt:</b> ${esc(x.ergebnis)}${x.ergebnis === "An Außendienst" ? " · erscheint in der Terminvorbereitung" : ""}</p>` : `<div class="chips">${ergebnisse.map((e) => `<button data-erg="${esc(e)}">${esc(e)}</button>`).join("")}</div>`}
          </div>`,
          )
          .join("") ||
        `<p class="fein">Noch nichts gemerkt. An der Theke „Nachfassen“ antippen, dann steht der Kontakt hier.</p>`
      }</div>`;
    app.querySelectorAll("[data-erg]").forEach((b) =>
      b.addEventListener("click", async () => {
        const id = b.closest("[data-id]").dataset.id;
        try {
          await api(`/api/theke/${id}/ergebnis`, {
            method: "POST",
            body: JSON.stringify({ ergebnis: b.dataset.erg }),
          });
          SEITEN.ruhig();
        } catch (err) {
          b.closest(".nf").insertAdjacentHTML("beforeend", fehlerBox(err));
        }
      }),
    );
  },
};
