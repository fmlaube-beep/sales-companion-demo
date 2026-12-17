import { MODULE, ROLLE, SEITEN, api, app, datum, esc, zeigeNav } from "../kern.js?v=202612170841";

export default {
  // Zentrale (R6, Konzept-Folien 5, 6, 10): Signal aus dem Feld, Frage der Geschäftsführung, Weiche, Antworten, Thema des Quartals.
  async zentrale() {
    zeigeNav("#zentrale");
    const z = await api("/api/zentrale");
    const pz = (n, g) => (g ? Math.round((n / g) * 100) : 0);
    const thema = z.themen[0];
    const karte = (f) => {
      const ges = f.bezugsweg.antworten.reduce((a, x) => a + x.anzahl, 0);
      const gr = f.gruende ? f.gruende.antworten.reduce((a, x) => a + x.anzahl, 0) : 0;
      const FARBE = ["var(--bl)", "#8a8079", "var(--dunkel)", "#bdbdbd"];
      const gesetzt = z.themen.find((t) => t.frage === f.id);
      return `
      ${
        f.signal
          ? `<div class="k-karte"><div class="t">Neues Signal · seit ${esc(f.signal.seit)}</div><h2>${esc(f.signal.titel)}</h2>
              ${f.signal.zu_wenig ? `<p class="fein">Noch zu wenige Gespräche für eine Aussage.</p>` : `<div class="k-karte rot" style="margin:10px 0 0"><div class="wert"><em style="font-size:48px">${f.signal.jetzt}</em></div><p>Erwähnungen in Diktaten seit ${esc(f.signal.seit)}. Vorher ${f.signal.vorher}.</p></div>`}
              ${f.sap ? `<p style="margin-top:10px"><b>Dazu SAP:</b> ${esc(f.sap)}</p>` : ""}</div>`
          : ""
      }
      <div class="k-karte dunkel"><div class="t">Frage der Geschäftsführung · ${f.bis && f.bis < new Date().toISOString().slice(0, 10) ? "abgeschlossen" : "bis"} ${esc(datum(f.bis))}</div><p><b>${esc(f.frage)}</b></p></div>
      ${f.kundenfrage ? `<div class="k-ziel"><b>So fragt man den Kunden</b>„${esc(f.kundenfrage)}“</div>` : ""}
      ${f.nachfass ? `<div class="k-ziel leise"><b>Falls es passt</b>„${esc(f.nachfass)}“</div>` : ""}
      ${f.felder.length ? `<div class="k-ziel leise"><b>Antwortfelder</b>${esc(f.felder.join(" · "))}</div>` : ""}
      ${f.stichprobe ? `<div class="k-ziel leise"><b>Stichprobe</b>bis ${f.stichprobe.je_region} Antworten je Region, ${f.stichprobe.tage} Tage</div>` : ""}
      ${
        f.weiche
          ? `<details class="k-karte"><summary class="t" style="cursor:pointer">Weiche · wo die Frage gelandet ist (${f.weiche.kunden.length})</summary>
              <p class="fein">Grenzen: eine Frage je Termin, drei je Woche und Verkäufer, derselbe Kunde frühestens nach 90 Tagen.</p>
              ${
                f.weiche.kunden
                  .slice(0, 8)
                  .map(
                    (k) => `<div class="k-zeile" style="display:block"><b>${esc(k.kunde)}</b>
                    <small>✓ ${esc(k.branche || "–")} (SAP)${k.umsatz ? ` · ✓ ${esc(k.umsatz)}, Schwelle ${esc(k.schwelle || "–")} (SAP)` : ""}${k.begriff_seit ? ` · ✓ im Kundengedächtnis seit ${esc(datum(k.begriff_seit))}` : ""} · ✓ Kundenkarte am ${esc(datum(k.karte_am))} · ✓ 90 Tage keine Frage · ✓ ${k.fragen_woche} von 3 Fragen diese Woche</small></div>`,
                  )
                  .join("") || `<p class="fein">Noch bei keinem Kunden.</p>`
              }</details>`
          : ""
      }
      ${
        f.bezugsweg.sichtbar && ges
          ? `<div class="k-karte"><div class="t">${f.bezugsweg.termine} Antworten · ohne Namen</div>
              <div style="display:flex;height:34px;margin:6px 0 4px">${f.bezugsweg.antworten.map((a, i) => `<span style="width:${pz(a.anzahl, ges)}%;background:${FARBE[i % 4]};color:#fff;font:700 12px/34px Barlow,Arial;text-align:center;overflow:hidden;white-space:nowrap">${pz(a.anzahl, ges) >= 18 ? `${esc(a.antwort)} ${pz(a.anzahl, ges)} %` : ""}</span>`).join("")}</div>
              <div class="legende-bunt">${f.bezugsweg.antworten.map((a, i) => `<span><i style="background:${FARBE[i % 4]}"></i>${esc(a.antwort)} ${pz(a.anzahl, ges)} %</span>`).join("")}</div>
              ${
                f.gruende?.sichtbar
                  ? `<div class="t" style="margin-top:14px">Warum</div>${f.gruende.antworten
                      .map(
                        (a) =>
                          `<div class="k-zeile"><div style="flex:1">${esc(a.antwort)}</div><div style="width:90px;background:var(--line);height:10px;align-self:center"><i style="display:block;height:10px;width:${pz(a.anzahl, gr)}%;background:var(--bl)"></i></div><b style="width:44px;text-align:right">${pz(a.anzahl, gr)} %</b></div>`,
                      )
                      .join("")}`
                  : ""
              }</div>`
          : `<p class="fein">Antworten erscheinen ab der Mindestgröße, ohne Namen.</p>`
      }
      ${
        gesetzt
          ? `<div class="k-karte dunkel"><div class="t">Entscheidung</div><p>„${esc(gesetzt.titel)}“ als Thema des Quartals${f.reichweite ? ` · ${f.reichweite} Kundenkarten` : ""}. ${esc(gesetzt.massnahme)}.</p></div>`
          : f.thema_vorschlag && ROLLE !== "verkaeufer"
            ? `<form class="k-karte" data-thema="${esc(f.id)}"><div class="t">Entscheidung</div>
                <label class="lab">Thema des Quartals</label><input class="eingabe" name="titel" value="${esc(f.thema_vorschlag.titel)}" maxlength="80">
                <label class="lab">Maßnahme</label><input class="eingabe" name="massnahme" value="${esc(f.thema_vorschlag.massnahme)}" maxlength="200">
                <p class="fein">Kommt auf die Kundenkarte bei Kunden, deren Kundengedächtnis passt${f.reichweite ? ` (heute ${f.reichweite})` : ""}. Ein Impuls je Kunde und Quartal.</p>
                <button class="knopf blau">Als Thema des Quartals festlegen</button></form>`
            : ""
      }`;
    };
    app.innerHTML = `
      <div class="k-kopf"><small>Zentrale · ohne Personenbezug</small><h1>Was aus dem Feld kommt</h1></div>
      ${thema ? `<div class="k-karte rot"><div class="t">Thema des Quartals</div><p><b>${esc(thema.titel)}</b>. ${esc(thema.massnahme)}.</p></div>` : ""}
      ${z.fragen.map(karte).join("") || `<p class="fein">Noch keine Frage der Zentrale.</p>`}
      ${ROLLE === "vertriebsleitung" ? `<button class="knopf leer" data-go="#strategie">Neue Frage an den Vertrieb</button>` : ""}`;
    app.querySelectorAll("[data-thema]").forEach((f) =>
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const d = new FormData(f);
        const frage = z.fragen.find((x) => x.id === f.dataset.thema);
        await api("/api/themen", {
          method: "POST",
          body: JSON.stringify({
            titel: d.get("titel"),
            massnahme: d.get("massnahme"),
            begriffe: frage?.begriffe ?? [],
            frage: f.dataset.thema,
          }),
        });
        SEITEN.zentrale();
      }),
    );
  },

  async markt(wochen = "4") {
    zeigeNav("#markt");
    if (!MODULE.includes("marktbild")) {
      app.innerHTML = `<div class="top"><span class="lab">Markt · ohne Personenbezug</span></div>
        <h1>Was der Markt sagt</h1>
        ${MODULE.includes("kaskade") ? `<a class="knopf blau" href="#kaskade">Kommen unsere Botschaften an?</a>` : `<div class="box"><p>Marktbild und Kaskade sind für Ihr Unternehmen nicht eingeschaltet. Die Vertriebsleitung kann sie unter „Regeln“ einschalten.</p></div>`}`;
      return;
    }
    const m = await api(`/api/marktbild?wochen=${encodeURIComponent(wochen)}`);
    const NAME = {
      wettbewerb: "Wettbewerb genannt",
      produktwunsch: "Produktwunsch",
      lieferung: "Lieferung und Verfügbarkeit",
      reklamation: "Reklamation",
      budget: "Budget und Preis",
      bedarf: "Bedarf",
    };
    const max = Math.max(1, ...m.zeilen.map((z) => z.nennungen));
    const trend = (z) =>
      z.vorher === 0
        ? "neu im Zeitraum"
        : z.nennungen > z.vorher
          ? `mehr als davor (${z.vorher})`
          : z.nennungen < z.vorher
            ? `weniger als davor (${z.vorher})`
            : "wie davor";
    app.innerHTML = `
      <div class="top"><span class="lab">Marktbild · ohne Personenbezug</span></div>
      <h1>Was der Markt sagt</h1>
      <div class="chips">${["4", "13"].map((w) => `<button data-w="${w}" class="${String(m.zeitraum.wochen) === w ? "an" : ""}">${w === "4" ? "4 Wochen" : "Quartal"}</button>`).join("")}</div>
      ${
        m.zeilen.length
          ? `<div class="markt">${m.zeilen
              .map(
                (z) =>
                  `<div><span class="lab">${esc(z.region)}</span><b>${esc(NAME[z.thema] || z.thema)}</b><div class="mbalken"><i style="width:${Math.round((z.nennungen / max) * 100)}%"></i></div><small><em>${z.nennungen}</em> Nennungen in ${z.termine} Terminen · ${esc(trend(z))}</small></div>`,
              )
              .join("")}</div>`
          : `<div class="box"><p>Noch zu wenige Daten. Ein Thema erscheint erst, wenn es aus mindestens ${m.mindestens.termine} Terminen von ${m.mindestens.personen} Personen kommt.</p></div>`
      }
      <a class="knopf" href="#cockpit">Insight-Cockpit mit Filtern</a>
      <a class="knopf leer" href="#launch">Launch-Monitor</a>
      ${MODULE.includes("kaskade") ? `<a class="knopf blau" href="#kaskade">Kommen unsere Botschaften an?</a>` : ""}
      <div class="box kante"><p><b>Keine Personen, keine Zitate.</b> Ein Thema erscheint erst ab ${m.mindestens.termine} Terminen von ${m.mindestens.personen} verschiedenen Personen. Kleinere Gruppen bleiben verborgen, damit niemand zurückverfolgt werden kann.</p></div>
      <p class="fein">Zeitraum ${datum(m.zeitraum.von)} bis ${datum(m.zeitraum.bis)}, verglichen mit dem Zeitraum davor. Jede Abfrage steht im Prüfprotokoll.</p>`;
    app
      .querySelectorAll("[data-w]")
      .forEach((b) => b.addEventListener("click", () => (location.hash = `#markt/${b.dataset.w}`)));
  },

  // Kaskade und Stille Post: je Botschaft der Weg vom Termin bis zur Reaktion des Kunden, ohne Personen.
  async kaskade(wochen = "13") {
    zeigeNav("#markt");
    const k = await api(`/api/kaskade?wochen=${encodeURIComponent(wochen)}`);
    const STUFEN = [
      ["termine", "Termine im Zeitraum", null],
      ["erzaehlt", "Botschaft erzählt", "erzaehlen"],
      ["mit_geschichte", "mit Kundengeschichte", "geschichte"],
      ["reagiert", "Kunde reagiert", "kunde"],
    ];
    const WO = {
      erzaehlen: "Geht beim Erzählen verloren",
      geschichte: "Geht bei der Geschichte verloren",
      kunde: "Geht beim Kunden verloren",
      endkunde: "Geht beim Endkunden verloren",
      nirgends: "Kommt an",
    };
    const karte = (b) => {
      const g = b.gesamt;
      const wo = b.einordnung.wo_verloren;
      return `<div class="box kaskade">
        <span class="lab">${esc(WO[wo])}</span><h2>${esc(b.titel)}</h2>
        ${b.kern ? `<p class="fein">${esc(b.kern)}</p>` : ""}
        <div class="trichter">${STUFEN.map(([f, t, st]) => {
          const pct = g.termine ? Math.round((g[f] / g.termine) * 100) : 0;
          return `<div class="${st && st === wo ? "verlust" : ""}"><span>${t}</span><div class="mbalken"><i style="width:${pct}%"></i></div><small><em>${g[f]}</em>${f === "termine" ? "" : ` · ${pct} %`}</small></div>`;
        }).join("")}</div>
        <p>${esc(b.einordnung.empfehlung)}</p>
        ${b.einordnung.beste_formulierung ? `<p class="fein">Geschichte zum Mitgeben: „${esc(b.einordnung.beste_formulierung)}“</p>` : ""}
        ${b.regionen.length > 1 ? `<p class="fein">${b.regionen.map((r) => `${esc(r.region)}: ${r.erzaehlt} von ${r.termine} erzählt`).join(" · ")}</p>` : ""}
      </div>`;
    };
    // Stille Post auf einen Blick: die Botschaft mit dem größten Verlust, Station für Station
    const sp = k.botschaften.find((b) => b.einordnung.wo_verloren !== "nirgends") || k.botschaften[0];
    const stille = sp
      ? (() => {
          const g = sp.gesamt;
          const p = (x) => (g.termine ? Math.round((x / g.termine) * 100) : 0);
          const st = [
            ["Kick-off", "Botschaft klar", 100],
            ["Im Termin", "erzählt", p(g.erzaehlt)],
            ["Mit Geschichte", "was uns abhebt", p(g.mit_geschichte)],
            ["Beim Kunden", "reagiert", p(g.reagiert)],
          ];
          return `<div class="stille"><span class="lab">Stille Post · ${esc(sp.titel)}</span>
            <div class="stille-kette">${st.map(([t, u, x], i) => `<div class="${i && x < 25 ? "weg" : ""}"><b>${x} %</b><span>${t}</span><small>${u}</small></div>`).join("")}</div>
            <p class="fein">Was beim Kick-off klar war, geht auf dem Weg verloren. Meist zuerst die Geschichte, mit der wir uns vom Wettbewerb abheben. Übrig bleibt der Preis.</p></div>`;
        })()
      : "";
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#markt" aria-label="Zurück">←</button><span class="lab">Kaskade · ohne Personenbezug</span></div>
      <h1>Kommen unsere Botschaften an?</h1>
      ${stille}
      <div class="chips">${["4", "13"].map((w) => `<button data-w="${w}" class="${String(k.zeitraum.wochen) === w ? "an" : ""}">${w === "4" ? "4 Wochen" : "Quartal"}</button>`).join("")}</div>
      ${
        k.botschaften.length
          ? k.botschaften.map(karte).join("")
          : `<div class="box"><p>Noch zu wenige Daten. Eine Botschaft erscheint erst ab ${k.mindestens.termine} Terminen von ${k.mindestens.personen} Personen.</p></div>`
      }
      <div class="box kante"><p><b>Gezählt, nicht geschätzt.</b> Nach jedem bestätigten Termin hält der Companion fest, ob die Botschaft vorkam, mit Geschichte, und wie der Kunde reagiert hat. Keine Personen, keine Zitate, erst ab ${k.mindestens.termine} Terminen von ${k.mindestens.personen} Personen.</p></div>
      ${ROLLE === "vertriebsleitung" ? `<a class="knopf" href="#botschaften">Botschaften des Quartals pflegen</a>` : ""}
      <p class="fein">Zeitraum ${datum(k.zeitraum.von)} bis ${datum(k.zeitraum.bis)} Jede Abfrage steht im Prüfprotokoll.</p>`;
    app
      .querySelectorAll("[data-w]")
      .forEach((b) => b.addEventListener("click", () => (location.hash = `#kaskade/${b.dataset.w}`)));
  },

  // Botschaften des Quartals (A5): was im Termin erzählt werden soll. Der Companion fragt danach, ob sie vorkam.
  async botschaften() {
    zeigeNav(ROLLE === "abteilung" ? "#botschaften" : "#einstellungen");
    const b = await api("/api/botschaften");
    const quartale = [...new Set([b.naechstes, b.quartal, ...b.botschaften.map((m) => m.quartal)])]
      .sort()
      .reverse();
    const formular = (m, q) => `<form class="botschaft"${m ? ` data-id="${esc(m.id)}"` : ""}>
        <label class="lab">Quartal</label><select class="eingabe" name="quartal">${[
          ...new Set([b.naechstes, b.quartal, m?.quartal ?? q]),
        ]
          .filter(Boolean)
          .sort()
          .map((x) => `<option${x === (m?.quartal ?? q) ? " selected" : ""}>${esc(x)}</option>`)
          .join("")}</select>
        <label class="lab">Titel</label><input class="eingabe" name="titel" required minlength="2" maxlength="60" value="${esc(m?.titel ?? "")}" placeholder="Sofort verfügbar">
        <label class="lab">Kernstory in einem Satz, so wie ein Kunde ihn versteht</label><textarea class="eingabe" name="kernstory" rows="3" required minlength="10" maxlength="400">${esc(m?.kernstory ?? "")}</textarea>
        <label class="lab">Belege, eine Geschichte je Zeile (höchstens fünf)</label><textarea class="eingabe" name="belege" rows="3" maxlength="1600">${esc((m?.belege ?? []).join("\n"))}</textarea>
        <button class="knopf dunkel">${m ? "Speichern" : "Anlegen"}</button>${m ? ' <button type="button" class="knopf" data-loeschen>Löschen</button>' : ""}
        <p class="fein" aria-live="polite"></p></form>`;
    app.innerHTML = `
      <div class="top">${ROLLE === "vertriebsleitung" ? '<button class="zurueck" data-go="#kaskade" aria-label="Zurück">←</button>' : ""}<span class="lab">Botschaften des Quartals</span></div>
      <h1>Was soll beim Kunden ankommen?</h1>
      <p class="fein">Höchstens ${b.hoechstens} Botschaften je Quartal. Nach jedem bestätigten Termin hält der Companion fest, ob eine Botschaft vorkam, mit Geschichte, und wie der Kunde reagiert hat. Fehlt die Geschichte, schlägt er einen Beleg zum Mitgeben vor. Keine Kundennamen in Belegen, die nach außen gehen.</p>
      ${quartale
        .map((q) => {
          const liste = b.botschaften.filter((m) => m.quartal === q);
          return `<span class="lab">${esc(q)}${q === b.quartal ? " · jetzt" : q === b.naechstes ? " · nächstes Quartal" : ""}</span>
          <div class="liste">${
            liste.length
              ? liste
                  .map(
                    (
                      m,
                    ) => `<div class="zeile"><i>${m.belege.length} Beleg${m.belege.length === 1 ? "" : "e"}</i><div><b>${esc(m.titel)}</b><small>${esc(m.kernstory)}</small>
                    <details><summary>Ändern …</summary>${formular(m)}</details></div></div>`,
                  )
                  .join("")
              : `<p class="fein">Noch keine Botschaft.</p>`
          }</div>
          ${liste.length < b.hoechstens && q >= b.quartal ? `<details class="box"><summary>Neue Botschaft für ${esc(q)}</summary>${formular(null, q)}</details>` : ""}`;
        })
        .join("")}`;
    app
      .querySelectorAll("[data-go]")
      .forEach((x) => x.addEventListener("click", () => (location.hash = x.dataset.go)));
    app.querySelectorAll("form.botschaft").forEach((f) => {
      const info = f.querySelector("p[aria-live]");
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const d = new FormData(f);
        try {
          await api("/api/botschaften", {
            method: "POST",
            body: JSON.stringify({
              id: f.dataset.id || null,
              quartal: d.get("quartal"),
              titel: d.get("titel"),
              kernstory: d.get("kernstory"),
              belege: String(d.get("belege") || "")
                .split("\n")
                .map((x) => x.trim())
                .filter(Boolean),
            }),
          });
          info.textContent = "Gespeichert.";
          setTimeout(() => SEITEN.botschaften(), 700);
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      });
      f.querySelector("[data-loeschen]")?.addEventListener("click", async () => {
        try {
          await api(`/api/botschaften/${f.dataset.id}`, { method: "DELETE" });
          SEITEN.botschaften();
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      });
    });
  },

  // Insight-Cockpit (C6): Marktbild mit Filtern nach Zeitraum, Region, Kanal, Branche. Kacheln nur ab Mindestgröße.
  async cockpit(q = "") {
    zeigeNav("#markt");
    const p = new URLSearchParams(decodeURIComponent(q));
    const d = await api(`/api/insights?${p.toString()}`);
    const NAME = {
      wettbewerb: "Wettbewerb genannt",
      produktwunsch: "Produktwunsch",
      lieferung: "Lieferung",
      reklamation: "Reklamation",
      budget: "Budget und Preis",
      bedarf: "Bedarf",
      entscheider: "Entscheider",
      zeitplan: "Zeitplan",
    };
    const KAN = {
      aussendienst: "Außendienst",
      innendienst: "Innendienst",
      telesales: "Telefon",
      filiale: "Niederlassung",
      key_account: "Key Account",
      spezialist: "Spezialist",
      mail: "Mail",
    };
    const opt = (liste, wert, alle) =>
      `<option value="">${alle}</option>` +
      liste
        .map(([v, t]) => `<option value="${esc(v)}"${v === wert ? " selected" : ""}>${esc(t)}</option>`)
        .join("");
    const o = d.optionen || { regionen: [], branchen: [] };
    const zu = `<p class="fein">Zu wenige Gespräche für eine Aussage.</p>`;
    const max = Math.max(1, ...(d.themen || []).map((t) => t.termine));
    const s = d.stimmung;
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#markt" aria-label="Zurück">←</button><span class="lab">Insight-Cockpit · ohne Personenbezug</span></div>
      <h1>Was der Markt sagt</h1>
      <form id="icf" class="filter">
        <select class="eingabe" name="wochen">${[
          ["4", "4 Wochen"],
          ["13", "Quartal"],
          ["26", "Halbjahr"],
        ]
          .map(
            ([v, t]) =>
              `<option value="${v}"${String(d.zeitraum.wochen) === v ? " selected" : ""}>${t}</option>`,
          )
          .join("")}</select>
        <select class="eingabe" name="region">${opt(
          o.regionen.map((r) => [r, r]),
          d.filter.region,
          "Alle Regionen",
        )}</select>
        <select class="eingabe" name="kanal">${opt(
          d.kanaele.map((k) => [k, KAN[k] || k]),
          d.filter.kanal,
          "Alle Kanäle",
        )}</select>
        <select class="eingabe" name="branche">${opt(
          o.branchen.map((b) => [b, b]),
          d.filter.branche,
          "Alle Branchen",
        )}</select>
      </form>
      ${
        !d.genug
          ? `<div class="box"><p>Zu wenige Gespräche für eine Aussage. Mit diesem Filter braucht es mindestens ${d.mindestens.termine} Termine von ${d.mindestens.personen} Personen.</p></div>`
          : `<p class="fein">Aus ${d.termine} Gesprächen, ${datum(d.zeitraum.von)} bis ${datum(d.zeitraum.bis)}</p>
      <div class="ic-kacheln">
        <div class="box"><span class="lab">Themen im Gespräch</span>${
          d.themen.length
            ? `<div class="markt">${d.themen.map((t) => `<div><b>${esc(NAME[t.thema] || t.thema)}</b><div class="mbalken"><i style="width:${Math.round((t.termine / max) * 100)}%"></i></div><small><em>${t.termine}</em> Termine · davor ${t.vorher}</small></div>`).join("")}</div>`
            : zu
        }</div>
        <div class="box"><span class="lab">Wettbewerb je Woche</span>${
          d.wettbewerb_wochen.some((w) => w.anteil !== null)
            ? `<div class="wochen">${d.wettbewerb_wochen.map((w) => `<div title="Woche ab ${datum(w.woche)}"><i style="height:${w.anteil ?? 0}%"></i><small>${w.anteil === null ? "–" : w.anteil + " %"}</small></div>`).join("")}</div><p class="fein">Anteil der Gespräche mit Wettbewerber. „–“: Woche unter der Mindestgröße.</p>`
            : zu
        }</div>
        <div class="box"><span class="lab">Stimmung</span>${
          s
            ? `<p>Zuversichtlich ${Math.round((s.zuversichtlich / s.basis) * 100)} % · abwartend ${Math.round((s.abwartend / s.basis) * 100)} % · verärgert ${Math.round((s.veraergert / s.basis) * 100)} %</p><p class="fein">aus ${s.basis} Gesprächen mit erkennbarer Stimmung</p>`
            : zu
        }</div>
        <div class="box dunkel"><span class="lab">Neue interne Leads</span>${
          d.weitergaben.length
            ? `<div class="leads">${d.weitergaben.map((w) => `<div><b>${w.anzahl}</b><span>an ${esc(w.an)}</span></div>`).join("")}</div><p class="fein">Brückenschlag: Was der Außendienst hört, landet bei der Abteilung, die es lösen kann.</p>`
            : zu
        }</div>
      </div>`
      }
      <div class="box kante"><p><b>Keine Personen, keine Kunden, keine Zitate.</b> Jede Kachel erscheint erst ab ${d.mindestens.termine} Gesprächen von ${d.mindestens.personen} Personen, auch nach dem Filtern. Jede Abfrage steht im Prüfprotokoll.</p></div>`;
    app.querySelector("[data-go]").addEventListener("click", () => (location.hash = "#markt"));
    app.querySelectorAll("#icf select").forEach((x) =>
      x.addEventListener("change", () => {
        const f = new URLSearchParams();
        for (const [k, v] of new FormData(app.querySelector("#icf"))) if (v) f.set(k, String(v));
        location.hash = `#cockpit/${encodeURIComponent(f.toString())}`;
      }),
    );
  },
  // Launch-Monitor (R4-04): Produkt markieren, ab Tag 1 Erwähnungen, Fragen und Einwände je Woche. Nur ab Mindestgröße.
  async launch(id = "") {
    zeigeNav(ROLLE === "abteilung" ? "#launch" : "#markt");
    const zurueck = ROLLE === "abteilung" ? "#signale" : "#markt";
    if (id) return SEITEN.launchDetail(id);
    const d = await api("/api/launches");
    const heute = new Date().toISOString().slice(0, 10);
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="${zurueck}" aria-label="Zurück">←</button><span class="lab">Launch-Monitor · ohne Personenbezug</span></div>
      <h1>Wie kommt das Neue an?</h1>
      <p class="fein">Ab dem Starttermin zählt der Companion, in wie vielen Gesprächen ein Produkt vorkam, wie oft Kunden danach gefragt haben und wie oft sie Einwände hatten.</p>
      ${
        d.launches.length
          ? `<div class="liste">${d.launches
              .map(
                (l) =>
                  `<button class="eintrag" data-l="${esc(l.id)}"><div><span class="lab">${l.laeuft ? "Läuft" : "Beendet"} · seit ${datum(l.start)}</span><h2>${esc(l.name)}</h2><small>Sucht nach: ${l.begriffe.map(esc).join(", ")}</small></div></button>`,
              )
              .join("")}</div>`
          : `<div class="box"><p>Noch kein Launch markiert.</p></div>`
      }
      ${
        d.pflegen
          ? `<form id="lf" class="box">
              <span class="lab">Neuen Launch markieren</span>
              <input class="eingabe" name="name" maxlength="60" placeholder="Name, z. B. Akku-Plattform" required>
              <label class="fein">Start <input class="eingabe" type="date" name="start" value="${heute}" required></label>
              <input class="eingabe" name="begriffe" maxlength="300" placeholder="Suchbegriffe, mit Komma getrennt" required>
              <p class="fein">Bis zu zehn Begriffe. Gefunden wird, was in bestätigten Berichten steht, auch in Wortzusammensetzungen am Wortanfang.</p>
              <button class="knopf">Markieren</button>
              <p class="fein" id="lf-fehler" role="alert"></p>
            </form>`
          : ""
      }
      <div class="box kante"><p><b>Keine Personen, keine Kunden, keine Zitate.</b> Eine Woche erscheint erst, wenn das Produkt bei mindestens fünf Personen vorkam. Jede Abfrage steht im Prüfprotokoll.</p></div>`;
    app.querySelector("[data-go]").addEventListener("click", () => (location.hash = zurueck));
    app
      .querySelectorAll("[data-l]")
      .forEach((b) => b.addEventListener("click", () => (location.hash = `#launch/${b.dataset.l}`)));
    app.querySelector("#lf")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      try {
        const r = await api("/api/launches", {
          method: "POST",
          body: JSON.stringify({
            name: f.get("name"),
            start: f.get("start"),
            begriffe: String(f.get("begriffe")).split(","),
          }),
        });
        location.hash = `#launch/${r.id}`;
      } catch (err) {
        app.querySelector("#lf-fehler").textContent = err.message;
      }
    });
  },

  async launchDetail(id) {
    const m = await api(`/api/launches/${encodeURIComponent(id)}`);
    const l = m.launch;
    const NAME = {
      sonstiges: "Erwähnt",
      schulung: "Schulung und Anwendung",
      preis: "Preis",
      einwand: "Einwand",
      produktwunsch: "Produktwunsch",
      lieferung: "Lieferung",
      wettbewerb: "Wettbewerb",
      bedarf: "Bedarf",
      reklamation: "Reklamation",
    };
    const max = Math.max(1, ...m.wochen.map((w) => w.termine || 0));
    const maxT = Math.max(1, ...(m.themen || []).map((t) => t.termine));
    const s = m.stimmung;
    const zu = `<p class="fein">Zu wenige Gespräche für eine Aussage.</p>`;
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#launch" aria-label="Zurück">←</button><span class="lab">Launch-Monitor · ohne Personenbezug</span></div>
      <h1>${esc(l.name)}</h1>
      <p class="fein">Seit ${datum(l.start)}${l.ende ? ` bis ${datum(l.ende)}` : ""} · sucht nach ${l.begriffe.map(esc).join(", ")}</p>
      ${
        !m.genug
          ? `<div class="box"><p>Noch zu wenige Gespräche. Das Produkt muss bei mindestens ${m.mindestens.personen} Personen vorgekommen sein.</p></div>`
          : `<div class="kacheln"><div><span class="lab">Gespräche</span><em>${m.termine}</em><span class="fein">mit dem Produkt</span></div></div>
      <div class="box"><span class="lab">Je Woche</span>
        <div class="wochen">${m.wochen.map((w) => `<div title="Woche ab ${datum(w.woche)}"><i style="height:${w.genug ? Math.round((w.termine / max) * 100) : 0}%"></i><small>${w.genug ? w.termine : "–"}</small></div>`).join("")}</div>
        <div class="liste">${m.wochen
          .filter((w) => w.genug)
          .map(
            (w) =>
              `<div class="zeile"><i>${w.termine}</i><div><b>Woche ab ${datum(w.woche)}</b><small>${w.fragen} mit Frage · ${w.einwaende} mit Einwand</small></div></div>`,
          )
          .join("")}</div>
        <p class="fein">„–“: Woche unter der Mindestgröße. Einwand heißt: Preis, Lieferung, Reklamation oder ausdrücklicher Einwand im bestätigten Bericht.</p>
      </div>
      <div class="box"><span class="lab">Worum es ging</span>${
        m.themen.length
          ? `<div class="markt">${m.themen.map((t) => `<div><b>${esc(NAME[t.thema] || t.thema)}</b><div class="mbalken"><i style="width:${Math.round((t.termine / maxT) * 100)}%"></i></div><small><em>${t.termine}</em> Gespräche</small></div>`).join("")}</div>`
          : zu
      }</div>
      <div class="box"><span class="lab">Stimmung</span>${
        s
          ? `<p>Zuversichtlich ${Math.round((s.zuversichtlich / s.basis) * 100)} % · abwartend ${Math.round((s.abwartend / s.basis) * 100)} % · verärgert ${Math.round((s.veraergert / s.basis) * 100)} %</p><p class="fein">aus ${s.basis} Gesprächen mit erkennbarer Stimmung</p>`
          : zu
      }</div>`
      }
      <div class="box kante"><p><b>Keine Personen, keine Kunden, keine Zitate.</b> Jede Abfrage steht im Prüfprotokoll.</p></div>`;
    app.querySelector("[data-go]").addEventListener("click", () => (location.hash = "#launch"));
  },
};
