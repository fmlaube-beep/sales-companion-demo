import {
  HINDERNIS,
  SEITEN,
  api,
  app,
  bindeExport,
  bindeImpuls,
  datum,
  datumLang,
  esc,
  exportBox,
  fehlerBox,
  feldProzent,
  impulsKarte,
  nav,
  zeigeNav,
} from "../kern.js?v=202612170841";

export default {
  async feld() {
    zeigeNav("#feld");
    const [{ feld: f }, ez] = await Promise.all([api("/api/feld"), api("/api/erzaehlen").catch(() => null)]);
    const lernfeld0 = ez
      ? `<div class="box lernfeld0"><span class="lab">Lernfeld 0 · Erzählen lernen</span>
          <h3>${ez.eingelernt ? "Erzählen sitzt" : `${ez.gut} von ${ez.diktate.length || 0} Diktaten mit 6 von 8 Bausteinen`}</h3>
          <div class="saeulen klein">${Array.from({ length: 5 }, (_, i) => ez.diktate[i])
            .map((d) =>
              d
                ? `<i class="${d.anzahl >= 6 ? "jetzt" : ""}" style="height:${Math.round((d.anzahl / 8) * 100)}%" title="${esc(d.kunde || "")}: ${d.anzahl} von 8"></i>`
                : `<i style="height:4%"></i>`,
            )
            .join("")}</div>
          <p class="fein">${ez.eingelernt ? "Abgeschlossen: 6 von 8 Bausteinen in 4 von 5 Diktaten. Ab jetzt zählt dein Entwicklungsfeld." : `Ziel: 6 von 8 Bausteinen in 4 von 5 Diktaten.${ez.fehlt_oft.length ? ` Fehlt bei dir oft: ${esc(ez.fehlt_oft.join(" und "))}.` : ""}`}</p></div>`
      : "";
    if (!f) {
      app.innerHTML = `<div class="top"><span class="lab">Mein Feld</span></div><h1>Noch kein Feld</h1>
        <p>In diesem Quartal ist für dich noch kein Entwicklungsfeld vereinbart. Das legst du mit deiner Führungskraft im 1:1 fest.</p>${lernfeld0}`;
      return;
    }
    const pz = feldProzent(f);
    const anzahl = [0, 1, 2, 3].map((st) => f.verlauf.filter((v) => v.stufe === st).length);
    const stufeJetzt = f.jetzt === null ? null : Math.round(f.jetzt);
    const SK = ["kein Thema", "vermutet", "gefragt", "früh geklärt"];
    const saeulen = f.verlauf
      .slice(-12)
      .map(
        (v, i, a) =>
          `<i class="${i === a.length - 1 ? "jetzt" : ""}" style="height:${12 + v.stufe * 29}%" title="${datum(v.datum)}: Stufe ${v.stufe}"></i>`,
      )
      .join("");
    app.innerHTML = `
      <div class="top"><span class="lab">Saison ${esc(f.quartal.split("-")[1])} · Woche ${f.woche} von 13</span></div>
      <span class="lab">Dein Fokus</span>
      <h1>${esc(f.name)}</h1>
      ${f.eigene_worte ? `<p class="zitat-gross">„${esc(f.eigene_worte)}“</p>` : ""}
      <div class="stufen4">${[0, 1, 2, 3].map((st) => `<div class="${st === stufeJetzt ? "an" : ""}"><em>${st}</em><span>${SK[st]}</span><span>${anzahl[st]}× bisher</span></div>`).join("")}</div>
      <div class="prozent"><em>${pz === null ? "–" : pz + "%"}</em><span>Stufe ${stufeJetzt ?? "–"}<br>Ziel 70 %</span></div>
      <div class="balken"><i style="width:${pz ?? 0}%"></i><b style="left:70%"></b></div>
      <p class="fein">Anteil deiner Termine mit Verkaufsanlass, in denen du direkt gefragt hast. Quelle: ${f.verlauf.length}× erzählt. Das siehst nur du, bis du etwas freigibst.</p>
      ${f.verlauf.length ? `<span class="lab">Verlauf je Termin</span><div class="saeulen" role="img" aria-label="Stufe je Termin, zuletzt Stufe ${f.verlauf[f.verlauf.length - 1].stufe}">${saeulen}</div>` : ""}
      <p class="fein">${esc(f.ziel)}</p>
      ${lernfeld0}
      <button class="knopf dunkel" data-go="#woche">Wochenrückblick mit dem Coach</button>
      <button class="knopf leer" data-go="#quartalsbrief">Quartalsbrief ansehen</button>
      <button class="knopf leer" data-go="#geschafft">${f.woche >= 12 || (feldProzent(f) ?? 0) >= 70 ? "Abschluss ansehen" : "So sieht der Abschluss aus"}</button>
      ${f.vereinbarungen
        .map(
          (
            v,
          ) => `<div class="box vereinbarung" data-v="${esc(v.id)}"><span class="lab">Vereinbarung aus dem 1:1 · ${esc(v.von)}</span>
            <p><b>${esc(v.text)}</b></p>
            <p class="fein">${v.faellig ? "Bis " + datum(v.faellig) + " · " : ""}${v.messgroesse ? "Woran ihr es merkt: " + esc(v.messgroesse) : ""}</p>
            ${v.tagebuch ? `<details><summary class="fein">Tagebuch</summary><p class="fein">${esc(v.tagebuch)}</p></details>` : ""}
            ${v.bestaetigt ? `<button class="klein" data-v-akt="erledigt">Erledigt</button>` : `<button class="knopf blau" data-v-akt="bestaetigen">Passt so</button><p class="fein">Gilt erst mit deinem Ja. Passt etwas nicht, sprich es im nächsten 1:1 an.</p>`}
          </div>`,
        )
        .join("")}
      <p class="lab">Die Stufen</p>
      <div class="liste">${f.stufen.map((s) => `<div class="zeile"><i>Stufe ${s.stufe}</i><div><b>${esc(s.beschreibung)}</b>${s.erkennungsregel ? `<small>${esc(s.erkennungsregel)}</small>` : ""}</div></div>`).join("")}</div>
      <p class="lab">Letzte Belege</p>
      <div class="liste">${f.belege.map((o) => `<div class="zeile"><i>Stufe ${o.stufe}<br><span class="thema">${datum(o.datum)}</span></i><div><b>${esc(o.kunde || "Termin")}</b><small>${o.beleg ? `„${esc(o.beleg)}“` : "Entscheider kam nicht vor."}</small></div></div>`).join("") || `<p class="fein">Noch keine Beobachtung.</p>`}</div>
      <p class="lab">Für das nächste 1:1</p>
      ${
        f.freigabe
          ? `<div class="box"><p>Freigegeben für ${esc(f.freigabe.fuer)} bis ${datum(f.freigabe.bis)}${f.freigabe.mit_selbst ? ", mit Selbsteinschätzung" : ""}. Sie sieht deine Belege bis heute und einen Coaching-Brief.</p><button class="klein" id="frei-weg">Zurückziehen</button></div>`
          : `<p class="fein">Deine Führungskraft sieht deine Belege nur, wenn du sie freigibst. Die Freigabe gilt sieben Tage und lässt sich jederzeit zurückziehen.</p>
             <label class="zeile wahl"><i><input type="checkbox" id="frei-selbst"></i><div><b>Selbsteinschätzung mitgeben</b></div></label>
             <button class="knopf leer" id="frei">Für das 1:1 freigeben</button>`
      }
      <p class="fein"><a href="#einsichten">Wer hat meine Werte gesehen?</a></p>
      <p class="lab">Wie siehst du dich diese Woche? (1–10)</p>
      ${
        f.termine_diese_woche
          ? `<div class="chips skala">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((w) => `<button data-selbst="${w}" class="${f.selbst_diese_woche === w ? "an" : ""}">${w}</button>`).join("")}</div>`
          : `<p class="fein">Geht nach deinem ersten Termin dieser Woche.</p>`
      }`;
    app.querySelector("#frei")?.addEventListener("click", async () => {
      try {
        await api("/api/feld/freigabe", {
          method: "POST",
          body: JSON.stringify({ mit_selbst: app.querySelector("#frei-selbst").checked }),
        });
      } catch (err) {
        app.querySelector("#frei").insertAdjacentHTML("afterend", fehlerBox(err));
        return;
      }
      SEITEN.feld();
    });
    app.querySelector("#frei-weg")?.addEventListener("click", async () => {
      await api("/api/feld/freigabe/zurueckziehen", { method: "POST", body: "{}" });
      SEITEN.feld();
    });
    app.querySelectorAll("[data-v-akt]").forEach((b) =>
      b.addEventListener("click", async () => {
        await api(`/api/vereinbarungen/${b.closest("[data-v]").dataset.v}/${b.dataset.vAkt}`, {
          method: "POST",
          body: "{}",
        });
        SEITEN.feld();
      }),
    );
    app.querySelectorAll("[data-selbst]").forEach((b) =>
      b.addEventListener("click", async () => {
        await api("/api/feld/selbst", {
          method: "POST",
          body: JSON.stringify({ wert: Number(b.dataset.selbst) }),
        });
        SEITEN.feld();
      }),
    );
  },

  async geschafft() {
    nav.hidden = true;
    document.body.classList.add("voll");
    const { feld: f } = await api("/api/feld");
    if (!f) {
      location.hash = "#feld";
      return;
    }
    const gut = f.verlauf.filter((v) => v.stufe >= 2).length;
    const n = f.verlauf.length;
    const erste = f.verlauf.slice(0, 3);
    const startPz = erste.length
      ? Math.round((erste.filter((v) => v.stufe >= 2).length / erste.length) * 100)
      : 0;
    const jetztPz = feldProzent(f) ?? 0;
    const fertig = f.woche >= 12 || jetztPz >= 70;
    app.innerHTML = `
      <div class="voll-seite foto geschafft">
        <div class="top"><button class="zurueck" data-go="#feld" aria-label="Zurück">←</button><span class="lab">Saison ${esc(f.quartal.split("-")[1])}${fertig ? "" : " · Vorschau"}</span></div>
        <div class="luft"></div>
        <span class="lab">${fertig ? "Feld abgeschlossen" : "So sieht dein Abschluss aus"}</span>
        <h1>${fertig ? "Geschafft" : "Auf dem Weg"}</h1>
        <div class="wert-gross"><em>${gut}/${n}</em><span>Termine mit<br>${/entscheid/i.test(f.name) ? "geklärtem Tisch" : esc(f.name)}</span></div>
        <p>Von ${startPz} % auf ${jetztPz} % in ${f.woche} Wochen. Das bleibt in deinem Verlauf, auch wenn das nächste Feld beginnt.</p>
        <div class="zwei"><button class="knopf leer hell" data-go="#feld">Zum Verlauf</button><button class="knopf blau" id="naechstes">Nächstes Feld</button></div>
        <p class="fein" id="naechstes-info"></p>
      </div>`;
    app.querySelector("#naechstes").addEventListener("click", () => {
      app.querySelector("#naechstes-info").textContent =
        "Das nächste Feld wählst du gemeinsam mit deiner Führungskraft im 1:1. Vorschläge kommen aus deinen eigenen Berichten.";
    });
  },

  // Bericht zum Drucken oder als PDF speichern: derselbe geprüfte Text wie die CRM-Notiz, ohne Navigation.
  async druck(id) {
    const n = await api(`/api/kontakte/${id}/export/notiz`);
    const teile = [];
    let liste = null;
    for (const z of n.beschreibung.split("\n")) {
      if (!z.trim()) {
        liste = null;
        continue;
      }
      if (z.startsWith("- ")) {
        if (!liste) teile.push((liste = []));
        liste.push(`<li>${esc(z.slice(2))}</li>`);
      } else if (/^[^:]+:$/.test(z)) {
        liste = null;
        teile.push(`<h3>${esc(z.slice(0, -1))}</h3>`);
      } else {
        liste = null;
        teile.push(`<p>${esc(z)}</p>`);
      }
    }
    app.innerHTML = `
      <div class="druck-leiste"><button class="zurueck" data-zurueck aria-label="Zurück">←</button><button class="knopf dunkel" id="drucken">Drucken oder als PDF sichern</button></div>
      <article class="druck">
        <span class="lab">Bericht · Vertriebs-Companion</span>
        <h1>${esc(n.betreff)}</h1>
        ${teile.map((t) => (Array.isArray(t) ? `<ul>${t.join("")}</ul>` : t)).join("")}
        <p class="fein">Nur bestätigte Inhalte. Zitate wörtlich aus dem Diktat.</p>
      </article>`;
    app.querySelector("#drucken").addEventListener("click", () => window.print());
  },

  async gespeichert(id) {
    zeigeNav("#heute");
    const [k, { impuls }] = await Promise.all([api(`/api/kontakte/${id}`), api("/api/impuls")]);
    // „Was daraus wird“ (R6, Konzept-Folien 4 und 9): jede Stelle bekommt nur, was sie braucht.
    const weg = (k.erkenntnisse || []).filter((e) => e.status !== "verworfen");
    const gedaechtnis = weg
      .filter((e) => e.typ !== "OFFEN")
      .map((e) => (e.typ === "HYPOTHESE" ? `Vermutung: ${e.text}` : e.text));
    const offenePunkte = [
      ...weg.filter((e) => e.typ === "OFFEN").map((e) => e.text),
      ...(k.fragen || [])
        .filter((f) => ["Kam nicht vor", "Weiß ich nicht", "Weiß ich noch nicht"].includes(f.antwort))
        .map((f) => f.frage),
    ];
    const privat = [
      ...(k.einstieg_erkannt ? ["Dein vorgemerkter Einstieg hat stattgefunden"] : []),
      ...(k.einstieg_vorgemerkt ? [`Einstieg vorgemerkt: „${k.einstieg_vorgemerkt}“`] : []),
      ...(k.feld && k.feld.stufe >= 2 && k.feld.beleg
        ? [`Fokus-Beleg: „${k.feld.beleg}“. Du entscheidest, ob du ihn fürs 1:1 freigibst.`]
        : []),
    ];
    const crm = [
      "Besuchsbericht",
      ...(k.zusagen || []).map((z) => `${z.was}${z.faellig ? ` · ${datumLang(z.faellig)}` : ""}`),
    ];
    const zentrale = [
      ...(k.zentrale_beantwortet ? ["Antwort zur Frage der Zentrale, nur gesammelt ausgewertet"] : []),
      ...weg
        .filter((e) => ["wettbewerb"].includes(e.thema) && e.typ !== "HYPOTHESE")
        .slice(0, 1)
        .map((e) => `Signal „${e.text}“`),
    ];
    const ziele = [
      ["Kundengedächtnis", gedaechtnis.join(" · ")],
      ["Offene Punkte", offenePunkte.join(" · ")],
      ["Nur für dich", privat.join(" · ")],
      ["CRM", crm.join(" · ")],
      ...(k.weitergegeben || []).map((a) => [a, "Kunde und geprüfter Satz, ohne deinen Namen"]),
      ["Zentrale, ohne Namen", zentrale.join(" · ")],
    ].filter(([, t]) => t);
    app.innerHTML = `
      <div class="k-kopf"><small>${esc(k.kunde || "Bericht")} · du hast bestätigt</small><h1>Was daraus wird</h1></div>
      ${ziele.map(([n, t], i) => `<div class="k-ziel"><b>${i + 1} · ${esc(n)}</b>${esc(t)}</div>`).join("")}
      <div class="k-ok"><i>✓</i><span>Im Gedächtnis von ${esc(k.kunde || "diesem Kunden")}. Ins Kundengedächtnis geht nur, was du bestätigt hast.</span></div>
      ${exportBox(id, k)}
      ${
        k.feld
          ? `<div class="box feld-box kante"><span class="lab">+1 Beleg für dein Feld · ${esc(k.feld.feld)}</span>
              <div class="stufen-mini">${[0, 1, 2, 3].map((s) => `<i class="${s <= k.feld.stufe ? "an" : ""}"></i>`).join("")}<b>Stufe ${k.feld.stufe}</b></div>
              ${k.feld.beleg ? `<p class="fein">„${esc(k.feld.beleg)}“</p>` : ""}
              <a href="#feld">Verlauf ansehen</a></div>`
          : ""
      }
      ${
        k.feld && k.feld.stufe <= 1
          ? `<div class="reflexion" id="reflexion"><span class="lab">Coach · ${esc(k.kunde || "")}</span><h2>${/entscheid/i.test(k.feld.feld) ? "Was hat dich gehindert, nach dem Tisch zu fragen?" : "Was hat dich gehindert?"}</h2>
              ${
                k.feld.hindernis
                  ? `<p class="fein">Notiert: ${esc(HINDERNIS[k.feld.hindernis] || k.feld.hindernis)}. Das siehst nur du.</p>`
                  : `<div class="chips">${Object.entries(HINDERNIS)
                      .map(([g, t]) => `<button data-grund="${g}">${t}</button>`)
                      .join(
                        "",
                      )}</div><p class="fein">Eine Frage, kein Vorwurf. Die Antwort siehst nur du.</p>`
              }</div>`
          : ""
      }
      ${impulsKarte(impuls)}
      ${k.kunde_id ? `<button class="knopf blau" data-go="#kunde/${esc(k.kunde_id)}">Kundenkarte ansehen</button>` : ""}
      <button class="knopf dunkel" data-go="#heute">Zurück zu Heute</button>`;
    bindeImpuls(() => SEITEN.gespeichert(id));
    bindeExport(id);
    app.querySelectorAll("[data-grund]").forEach((b) =>
      b.addEventListener("click", async () => {
        const box = app.querySelector("#reflexion");
        try {
          const r = await api(`/api/kontakte/${id}/reflexion`, {
            method: "POST",
            body: JSON.stringify({ grund: b.dataset.grund }),
          });
          box.innerHTML = `<span class="lab">Coach</span><h2>${esc(HINDERNIS[b.dataset.grund])}</h2><div class="coach"><span class="lab">Daraus macht der Coach</span><p>${esc(r.coach)}</p></div>`;
        } catch (err) {
          box.insertAdjacentHTML("beforeend", fehlerBox(err));
        }
      }),
    );
  },

  // Quartalsbrief (C3): Ergebnis, Verhalten, Wirkung, Selbstbild, Einordnung. Ohne pid für die Person selbst,
  // mit pid für die Führungskraft (nur mit Freigabe der Person).
  async quartalsbrief(pid) {
    zeigeNav(pid ? "#team" : "#feld");
    const d = await api(pid ? `/api/quartalsbrief/${encodeURIComponent(pid)}` : "/api/quartalsbrief");
    const zurueck = `<button class="zurueck" data-go="${pid ? `#brief/${esc(pid)}` : "#feld"}" aria-label="Zurück">←</button>`;
    if (!d.brief) {
      app.innerHTML = `<div class="top">${zurueck}<span class="lab">Quartalsbrief</span></div><h1>${pid ? esc(d.fuer) : "Dein Quartal"}</h1>
        <div class="box"><p>${pid && d.freigabe === false ? `Den Quartalsbrief siehst du mit einer Freigabe von ${esc(String(d.fuer).split(" ")[0])}. Die gibt es unter „Mein Feld“ mit einem Tipp, sieben Tage lang.` : "Für dieses Quartal ist noch kein Entwicklungsfeld gewählt."}</p></div>`;
      return;
    }
    const b = d.brief;
    const pz = (x) => (x === null || x === undefined ? "–" : `${x} %`);
    const zahl = (x) => (x === null || x === undefined ? "–" : String(x).replace(".", ","));
    const QUAD = {
      standard: "Läuft und wirkt",
      ueben: "Wirkt, selten angesprochen",
      ansatz: "Angesprochen, wenig Wirkung",
      neu: "Selten, Wirkung offen",
    };
    const feld4 = ["ueben", "standard", "neu", "ansatz"]
      .map(
        (q) =>
          `<div class="q4${b.einordnung.quadrant === q ? " an" : ""}"><small>${esc(QUAD[q])}</small></div>`,
      )
      .join("");
    app.innerHTML = `
      <div class="top">${zurueck}<span class="lab">Quartalsbrief · ${pid ? "nur für euch beide" : "siehst zuerst du"}</span></div>
      <h1>${pid ? esc(d.fuer) : "Dein Quartal"}</h1>
      <p class="fein">Feld ${esc(b.feld)} · ${b.termine} passende Termine</p>
      <div class="liste brief">
        <div class="zeile"><i>Quartalsziel</i><div><b>${esc(b.ziel)}</b><small>Stufe von ${zahl(b.ergebnis.start)} auf ${zahl(b.ergebnis.jetzt)}, Ziel ${zahl(b.ergebnis.ziel)}</small></div></div>
        <div class="zeile"><i>Verhalten</i><div><b>Angesprochen in ${pz(b.verhalten.angesprochen)} der Termine</b><small>erste Hälfte ${pz(b.verhalten.angesprochen_anfang)}, zweite Hälfte ${pz(b.verhalten.angesprochen_ende)}</small></div></div>
        <div class="zeile"><i>Wirkung</i><div><b>Wenn angesprochen: Zusage in ${pz(b.wirkung.mit_ansprache)}</b><small>aus ${b.wirkung.basis_mit} ${b.wirkung.basis_mit === 1 ? "Termin" : "Terminen"} · ohne Ansprache ${pz(b.wirkung.ohne_ansprache)} aus ${b.wirkung.basis_ohne}</small></div></div>
        <div class="zeile"><i>Selbstbild</i><div><b>${b.selbstbild.anfang === null ? "noch keine Einschätzung" : `von ${b.selbstbild.anfang} auf ${b.selbstbild.ende ?? b.selbstbild.anfang} von 10`}</b><small>eigene Einschätzung</small></div></div>
        ${b.aus_terminen.map((t) => `<div class="zeile"><i>${datum(t.datum)}</i><div><b>„${esc(t.beleg)}“</b><small>Stufe ${t.stufe}</small></div></div>`).join("")}
      </div>
      <span class="lab">Einordnung</span>
      <div class="vier-felder" role="img" aria-label="Einordnung: ${esc(b.einordnung.titel)}"><span class="achse y">Wirkung</span>${feld4}<span class="achse x">Wie oft angesprochen</span></div>
      <div class="box"><span class="lab">${esc(b.einordnung.titel)}</span><p>${esc(b.einordnung.erklaerung)}</p><p><b>Vorschlag:</b> ${esc(b.vorschlag)}</p></div>
      <div class="box kante warn"><p><b>${esc(b.warnung)}</b></p></div>
      <span class="lab">Das Sprint-Gespräch · 45 Minuten</span>
      <div class="sprint">
        <div><b>1 · Rückblick</b><small>15 Minuten</small><p>Erst das Selbstbild, dann die Belege. Was hat gewirkt, was nicht? Gemeinsam besprochen, nicht vorgelesen.</p></div>
        <div><b>2 · Auswahl</b><small>15 Minuten</small><p>Aus dem Feld-Katalog, mit dem, was im eigenen Team gerade wirkt, und den Signalen aus den Diktaten.</p></div>
        <div><b>3 · Nächster Sprint</b><small>15 Minuten</small><p>Höchstens zwei Quartalsziele werden Felder. Ziel und erster Schritt stehen sofort im Companion.</p></div>
      </div>
      <p class="fein">Die Person entscheidet, die Führungskraft fragt. Der Brief liefert Fakten, die Bewertung bleibt im Gespräch. Nicht für Beurteilung, Ranking oder Gehaltsgespräch.</p>`;
  },
};
