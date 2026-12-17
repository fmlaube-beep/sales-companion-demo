import { ROLLE, api, app, datum, esc, fehlerBox, setzeModule, zeigeNav } from "../kern.js?v=202612170841";

export default {
  async einstellungen() {
    zeigeNav("#einstellungen");
    const [s, o] = await Promise.all([
      api("/api/einstellungen/sichtbarkeit"),
      api("/api/einstellungen/optionen"),
    ]);
    const MOD_TXT = {
      theke: ["Theke", "Wortchips in der Niederlassung, Hinweise an Außendienst und Spezialist"],
      marktbild: ["Marktbild", "Themen aus dem Markt ohne Personen, ab Mindestgröße"],
      crm: [
        "CRM-Anschluss",
        "Bestätigte Termine gehen als Aktivität und Aufgaben ins CRM (Dynamics 365), sobald die IT den Zugang eingerichtet hat",
      ],
      kaskade: ["Kaskade", "Kommen die Botschaften beim Kunden an?"],
      strategie: [
        "Strategiefrage",
        "Die Vertriebsleitung stellt eine Frage, der Companion fragt in passenden Terminen nach",
      ],
      standorte: ["Standorte", "Großkunden mit Filialen, Diktat landet am genannten Standort"],
    };
    const MODI = [
      [
        "offen",
        "Offen",
        "Führungskraft sieht Werte je Person ihres Teams, Vertriebsleitung über alle Teams. Standard, wie bei CRM-Auswertungen.",
      ],
      ["team", "Nur Teamwerte", "Werte nur je Team ab 5 Personen und 10 Terminen. Keine Ranglisten."],
      [
        "freigabe",
        "Nur mit Freigabe",
        "Notfallplan bei Betriebsrat: Werte je Person nur, wenn die Person sie ihrer Führungskraft freigibt.",
      ],
    ];
    app.innerHTML = `
      <div class="top"><span class="lab">Regeln · Sichtbarkeit</span></div>
      <h1>Wer sieht was?</h1>
      <div class="liste">${MODI.map(([m, t, d]) => `<label class="zeile wahl"><i><input type="radio" name="modus" value="${m}" ${s.modus === m ? "checked" : ""}></i><div><b>${t}</b><small>${d}</small></div></label>`).join("")}</div>
      <label class="zeile wahl"><i><input type="checkbox" id="r-akt" ${s.rangliste_aktivitaet ? "checked" : ""}></i><div><b>Rangliste Aktivität</b><small>Berichte je Person für Führungskraft und Vertriebsleitung, nur im Modus „Offen“.</small></div></label>
      <label class="zeile wahl"><i><input type="checkbox" id="r-selbst" ${o.verkaeufer_platz ? "checked" : ""}></i><div><b>Verkäufer sehen ihren eigenen Platz</b><small>Standard aus. Ehrliche Diktate sind wichtiger als ein Wettbewerb.</small></div></label>
      <label class="zeile wahl"><i><input type="checkbox" id="bv" ${s.betriebsvereinbarung ? "checked" : ""}></i><div><b>Betriebsvereinbarung liegt vor</b><small>Voraussetzung für Ranglisten auf Feldwerten.</small></div></label>
      <label class="zeile wahl"><i><input type="checkbox" id="r-feld" ${s.rangliste_feld ? "checked" : ""}></i><div><b>Rangliste Feldwerte</b><small>Nur mit Betriebsvereinbarung. Kann nach der EU-KI-Verordnung als Hochrisiko-Anwendung gelten, vorher rechtlich prüfen.</small></div></label>
      ${ROLLE === "vertriebsleitung" ? `<h2 style="margin-top:28px">Wissen</h2><p class="fein">Einwand-Hilfe, Produktwissen und Playbooks, die Verkäufer auf Zuruf finden. Mit Freigabe und Ablaufdatum.</p><a class="knopf" href="#wissenpflege">Wissen pflegen</a>` : ""}
      ${ROLLE === "vertriebsleitung" ? `<h2 style="margin-top:28px">Botschaften des Quartals</h2><p class="fein">Was im Termin beim Kunden ankommen soll. Der Companion fragt nach dem Termin, ob es vorkam.</p><a class="knopf" href="#botschaften">Botschaften pflegen</a>` : ""}
      ${ROLLE === "vertriebsleitung" ? `<h2 style="margin-top:28px">Entwicklungsfelder</h2><p class="fein">Katalog der Felder mit Stufen und Erkennungsregeln. Ändern legt eine neue Version an.</p><a class="knopf" href="#felder">Felder-Katalog</a>` : ""}
      <h2 style="margin-top:28px">Module</h2>
      <p class="fein">Der Kern läuft immer. Diese Bereiche schalten Sie je nach Unternehmen dazu.</p>
      <div class="liste">${o.alle_module.map((m) => `<label class="zeile wahl"><i><input type="checkbox" name="modul" value="${m}" ${o.module.includes(m) ? "checked" : ""}></i><div><b>${esc(MOD_TXT[m]?.[0] || m)}</b><small>${esc(MOD_TXT[m]?.[1] || "")}</small></div></label>`).join("")}</div>
      <button class="knopf blau" id="speichern">Speichern</button>
      <p class="fein">Jede Änderung steht im Prüfprotokoll. Jede Einsicht in Werte einer Person sieht diese Person selbst.</p>
      <div id="ok"></div>`;
    app.querySelector("#speichern").addEventListener("click", async () => {
      const body = {
        modus: app.querySelector("input[name=modus]:checked").value,
        rangliste_aktivitaet: app.querySelector("#r-akt").checked,
        rangliste_feld: app.querySelector("#r-feld").checked,
        betriebsvereinbarung: app.querySelector("#bv").checked,
      };
      try {
        const r = await api("/api/einstellungen/sichtbarkeit", {
          method: "POST",
          body: JSON.stringify(body),
        });
        const op = await api("/api/einstellungen/optionen", {
          method: "POST",
          body: JSON.stringify({
            verkaeufer_platz: app.querySelector("#r-selbst").checked,
            module: [...app.querySelectorAll("input[name=modul]:checked")].map((x) => x.value),
          }),
        });
        setzeModule(op.module);
        app.querySelector("#ok").innerHTML =
          `<div class="box"><span class="lab">Gespeichert</span><p>Modus: ${esc(r.modus)}${r.rangliste_aktivitaet ? ", Rangliste Aktivität an" : ""}${r.rangliste_feld ? ", Rangliste Feldwerte an" : ""}. Module: ${esc(op.module.map((m) => MOD_TXT[m]?.[0] || m).join(", ") || "keine")}.</p></div>`;
      } catch (err) {
        app.querySelector("#ok").innerHTML = fehlerBox(err);
      }
    });
  },

  // Datenschutz (Audit F4): Personen löschen mit Grund und Namensbestätigung. Kundendaten bleiben beim Unternehmen.
  // Wirkungsbericht (Migration 0013): Wirkt der Companion im Team? Je Woche, ohne Personen.
  async wirkung(wochen = "12") {
    zeigeNav(ROLLE === "geschaeftsfuehrung" ? "#wirkung" : "#team");
    const w = await api(`/api/wirkung?wochen=${encodeURIComponent(wochen)}`);
    const zurueck =
      ROLLE === "geschaeftsfuehrung"
        ? ""
        : `<button class="zurueck" data-go="#team" aria-label="Zurück">←</button>`;
    if (w.zu_klein) {
      app.innerHTML = `<div class="top">${zurueck}<span class="lab">Wirkung · ohne Personen</span></div><h1>Wirkt der Companion?</h1><div class="box"><p>Den Wirkungsbericht gibt es ab fünf Personen im Blick, damit niemand einzeln erkennbar ist.</p></div>`;
      return;
    }
    const TXT = {
      nutzung: [
        "Nutzung",
        "Anteil der Personen, die in der Woche mindestens einen Bericht bestätigt haben",
        "%",
      ],
      gehalt: ["Gehalt je Bericht", "bestätigte Erkenntnisse je Bericht", ""],
      antwortquote: ["Rückfragen beantwortet", "Anteil der Rückfragen mit Antwort", "%"],
      puenktlich: ["Zusagen pünktlich", "fällige Zusagen, die bis zum Datum erledigt waren", "%"],
    };
    const zahl = (x, e) =>
      x === null || x === undefined ? "–" : `${String(x).replace(".", ",")}${e ? " " + e : ""}`;
    const kachel = (v) => {
      const [t, , e] = TXT[v.wert];
      const pfeil =
        v.anfang === null || v.jetzt === null
          ? ""
          : v.jetzt > v.anfang
            ? "↑"
            : v.jetzt < v.anfang
              ? "↓"
              : "→";
      return `<div><span class="lab">${t}</span><em>${zahl(v.jetzt, e)}</em><span class="fein">${pfeil} am Anfang ${zahl(v.anfang, e)}</span></div>`;
    };
    // kleines Säulendiagramm je Kennzahl, eine Säule je Woche
    const reihe = (f) => {
      const [t, erkl, e] = TXT[f];
      const werte = w.wochen.map((x) => x[f]);
      const max = f === "gehalt" ? Math.max(1, ...werte.filter((x) => x !== null)) : 100;
      const B = 300,
        H = 70,
        n = werte.length,
        sw = B / n;
      const saeulen = werte
        .map((v, i) =>
          v === null
            ? `<rect x="${i * sw + 2}" y="${H - 2}" width="${sw - 4}" height="2" class="leer"/>`
            : `<rect x="${i * sw + 2}" y="${H - (v / max) * H}" width="${sw - 4}" height="${(v / max) * H}"><title>${datum(w.wochen[i].woche)}: ${zahl(v, e)}</title></rect>`,
        )
        .join("");
      return `<div class="box wirkreihe"><span class="lab">${t}</span><p class="fein">${erkl}</p><svg viewBox="0 0 ${B} ${H + 16}" role="img" aria-label="${t} je Woche">${saeulen}<text x="0" y="${H + 13}">${datum(w.wochen[0].woche)}</text><text x="${B}" y="${H + 13}" text-anchor="end">${datum(w.wochen[n - 1].woche)}</text></svg></div>`;
    };
    const berichte = w.wochen.reduce((a, x) => a + x.berichte, 0);
    const vereinb = w.wochen.reduce((a, x) => a + x.vereinbarungen, 0);
    app.innerHTML = `
      <div class="top">${zurueck}<span class="lab">Wirkung · ${w.personen} Personen · ohne Einzelwerte</span></div>
      <h1>Wirkt der Companion?</h1>
      <div class="chips">${["8", "12", "26"].map((x) => `<button data-w="${x}" class="${String(w.wochen.length) === x ? "an" : ""}">${x} Wochen</button>`).join("")}</div>
      <div class="kacheln wirk">${w.vergleich.map(kachel).join("")}</div>
      <p class="fein">Anfang = die ersten vier Wochen mit Berichten, jetzt = die letzten vier. ${berichte} bestätigte Berichte, ${vereinb} 1:1-Vereinbarungen im Zeitraum.</p>
      ${["nutzung", "gehalt", "antwortquote", "puenktlich"].map(reihe).join("")}
      <div class="box kante"><p><b>Gezählt, nicht geschätzt.</b> Alle Werte kommen aus bestätigten Berichten, Rückfragen und Zusagen. Keine Werte je Person, keine Inhalte. Jede Abfrage steht im Prüfprotokoll.</p></div>`;
    app
      .querySelectorAll("[data-w]")
      .forEach((b) => b.addEventListener("click", () => (location.hash = `#wirkung/${b.dataset.w}`)));
  },
};
