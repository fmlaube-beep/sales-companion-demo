import { ROLLE, SEITEN, api, app, datum, esc, fehlerBox, zeigeNav } from "../kern.js?v=202612170841";

export default {
  async woche() {
    zeigeNav("#feld");
    const [w, feldAntwort] = await Promise.all([
      api("/api/woche"),
      api("/api/feld").catch(() => ({ feld: null })),
    ]);
    const f = feldAntwort.feld;
    const gut = w.beobachtungen.filter((b) => b.stufe >= 2).length;
    const schwer = [
      ...new Map(
        w.beobachtungen.filter((b) => b.kunde_id && b.stufe <= 1).map((b) => [b.kunde_id, b]),
      ).values(),
    ];
    const verlauf = [];
    const zeige = () => {
      app.querySelector("#gespraech").innerHTML = verlauf
        .map((v) =>
          v.ich ? `<div class="bubble ich">${esc(v.text)}</div>` : `<div class="bubble">${esc(v.text)}</div>`,
        )
        .join("");
    };
    const frage = (text, optionen, weiter) => {
      verlauf.push({ text });
      zeige();
      app.querySelector("#antwort").innerHTML =
        `<div class="chips">${optionen.map(([_wert, t], i) => `<button data-i="${i}">${esc(t)}</button>`).join("")}</div>`;
      app.querySelectorAll("#antwort [data-i]").forEach((b) =>
        b.addEventListener("click", () => {
          const [wert, t] = optionen[Number(b.dataset.i)];
          verlauf.push({ text: t, ich: true });
          app.querySelector("#antwort").innerHTML = "";
          weiter(wert);
        }),
      );
    };
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#feld" aria-label="Zurück">←</button><span class="lab">Coach · ${esc(new Date().toLocaleDateString("de-DE", { weekday: "long" }))}</span></div>
      <h1>Deine Woche</h1>
      <div id="gespraech" class="gespraech"></div>
      <div id="antwort"></div>
      ${w.tagebuch.length ? `<span class="lab">Dein Tagebuch · nur für dich</span><div class="liste">${w.tagebuch.map((t) => `<div class="zeile"><i>${datum(t.datum)}</i><div><b>${esc(t.text)}</b></div></div>`).join("")}</div>` : ""}`;
    const tisch = f && /entscheid/i.test(f.name) ? "geklärtem Tisch" : "gestellter Feldfrage";
    let kunde = null;
    const ende = (moment) => {
      const satz = `die Frage ${w.momente[moment]} stellen${kunde ? `, zuerst bei ${kunde.kunde}` : ""}`;
      frage(
        `Merk ich mir als Versuch für nächste Woche: ${satz}. Soll das ins Tagebuch?`,
        [
          ["ja", "Ja, ins Tagebuch"],
          ["nein", "Nein"],
        ],
        async (x) => {
          if (x === "ja") {
            await api("/api/tagebuch", {
              method: "POST",
              body: JSON.stringify({ kunde_id: kunde?.kunde_id ?? null, moment }),
            });
            verlauf.push({
              text: "Steht in deinem Tagebuch. Das sieht nur du. Vor dem nächsten Termin erinnere ich dich daran.",
            });
          } else verlauf.push({ text: "In Ordnung. Schönes Wochenende." });
          zeige();
        },
      );
    };
    const moment = () =>
      frage(
        kunde
          ? "Verständlich. Was wäre ein guter Moment gewesen, die Frage trotzdem zu stellen?"
          : "Gut. Wann passt die Frage für dich am besten?",
        Object.entries(w.momente).map(([k, t]) => [k, t[0].toUpperCase() + t.slice(1)]),
        ende,
      );
    if (!w.termine && !w.beobachtungen.length) {
      verlauf.push({
        text: "Diese Woche gibt es noch keinen bestätigten Termin. Der Rückblick geht nach deinem ersten Bericht.",
      });
      zeige();
      return;
    }
    frage(
      `${w.termine} Termin${w.termine === 1 ? "" : "e"} diese Woche, ${gut} davon mit ${tisch}. ${schwer.length ? "Welcher war am schwierigsten?" : "Was hat diese Woche gut geklappt?"}`,
      schwer.length
        ? [...schwer.map((b) => [b, b.kunde]), [null, "Keiner"]]
        : [
            [null, "Früh gefragt"],
            [null, "Weiß nicht genau"],
          ],
      (b) => {
        kunde = b;
        moment();
      },
    );
  },

  async strategie() {
    zeigeNav("#strategie");
    const { fragen, mindestens } = await api("/api/strategie");
    const TH = {
      wettbewerb: "Wettbewerb",
      budget: "Budget und Preis",
      bedarf: "Bedarf",
      produktwunsch: "Produktwunsch",
      lieferung: "Lieferung",
      alle: "Jeder Termin",
    };
    const karte = (f) => {
      const max = Math.max(1, ...f.ergebnis.map((e) => e.anzahl));
      return `<div class="wissen"><span class="lab">${esc(TH[f.thema] || f.thema)} · bis ${datum(f.bis)}</span><h2>${esc(f.text)}</h2>
        ${
          f.sichtbar
            ? `<div class="markt">${f.ergebnis.map((e) => `<div><b>${esc(e.antwort)}</b><div class="mbalken"><i style="width:${Math.round((e.anzahl / max) * 100)}%"></i></div><small><em>${e.anzahl}</em> Antworten</small></div>`).join("")}</div><p class="fein">Aus ${f.termine} Terminen, gesammelt, ohne Namen.</p>`
            : `<p class="fein">Bisher ${f.termine} Antwort${f.termine === 1 ? "" : "en"}. Sichtbar ab ${mindestens.termine} Terminen von ${mindestens.personen} Personen.</p>`
        }</div>`;
    };
    app.innerHTML = `
      <div class="top"><span class="lab">Strategie · Frage der Leitung</span></div>
      <h1>Frag den Vertrieb</h1>
      ${
        ROLLE === "vertriebsleitung"
          ? `<form id="sf" class="box">
        <label class="lab" for="sf-text">Frage</label><input id="sf-text" name="text" maxlength="160" placeholder="z. B. Warum verlieren wir gegen den Wettbewerb?">
        <span class="lab">Nur bei Terminen mit</span>
        <div class="chips">${Object.entries(TH)
          .map(
            ([k, t], i) => `<button type="button" data-t="${k}" class="${i === 0 ? "an" : ""}">${t}</button>`,
          )
          .join("")}</div>
        <label class="lab" for="sf-opt">Antworten, durch Komma getrennt (2 bis 4)</label><input id="sf-opt" placeholder="Preis, Lieferzeit, Ansprechpartner, Sortiment">
        <span class="lab">Zeitraum</span>
        <div class="chips">${[2, 4, 6].map((w) => `<button type="button" data-w="${w}" class="${w === 4 ? "an" : ""}">${w} Wochen</button>`).join("")}</div>
        <div id="sf-vorschau"></div>
        <button class="knopf blau">Frage starten</button>
        <p class="fein">Der Companion stellt die Frage nach passenden Terminen, wenn dort höchstens eine andere Rückfrage ansteht. Ausgewertet wird nur gesammelt.</p>
      </form>`
          : ""
      }
      ${fragen.map(karte).join("") || `<p class="fein">Noch keine Strategiefrage.</p>`}`;
    let thema = "wettbewerb";
    let wochen = 4;
    // Vorschau wie in der Kurzfassung: so fragt der Verkäufer, und wie viele passende Termine zu erwarten sind.
    // Die Reichweite ist eine Schätzung aus den Themen der letzten 13 Wochen (Insight-Cockpit, nur gesammelt).
    let markt = null;
    if (ROLLE === "vertriebsleitung")
      api("/api/insights")
        .then((d) => {
          markt = d;
          vorschau();
        })
        .catch(() => undefined);
    const vorschau = () => {
      const box = app.querySelector("#sf-vorschau");
      if (!box) return;
      const text = app.querySelector("#sf-text").value.trim() || "Warum verlieren wir gegen den Wettbewerb?";
      const opt = app
        .querySelector("#sf-opt")
        .value.split(",")
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 4);
      const basis =
        markt && markt.genug
          ? thema === "alle"
            ? markt.termine
            : (markt.themen.find((x) => x.thema === thema) || {}).termine
          : null;
      const n = basis ? Math.round((basis / 13) * wochen) : null;
      box.innerHTML = `<div class="sf-vorschau"><span class="lab">So fragt der Verkäufer</span><b>„${esc(text)}“</b>
        <div class="chips">${(opt.length ? opt : ["Preis", "Lieferzeit", "Ansprechpartner", "Sortiment"]).map((o) => `<span>${esc(o)}</span>`).join("")}<span>Weiß ich nicht</span></div>
        ${n ? `<div class="sf-reich"><em>${n}</em><span>passende Termine in ${wochen} Wochen, geschätzt aus den letzten 13 Wochen. Kein Rundschreiben, keine Telefonkette.</span></div>` : ""}</div>`;
    };
    vorschau();
    app.querySelector("#sf-text")?.addEventListener("input", vorschau);
    app.querySelector("#sf-opt")?.addEventListener("input", vorschau);
    app.querySelectorAll("[data-t]").forEach((b) =>
      b.addEventListener("click", () => {
        thema = b.dataset.t;
        app.querySelectorAll("[data-t]").forEach((x) => x.classList.toggle("an", x === b));
        vorschau();
      }),
    );
    app.querySelectorAll("[data-w]").forEach((b) =>
      b.addEventListener("click", () => {
        wochen = Number(b.dataset.w);
        app.querySelectorAll("[data-w]").forEach((x) => x.classList.toggle("an", x === b));
        vorschau();
      }),
    );
    app.querySelector("#sf")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/api/strategie", {
          method: "POST",
          body: JSON.stringify({
            text: app.querySelector("#sf-text").value,
            thema,
            optionen: app.querySelector("#sf-opt").value.split(","),
            wochen,
          }),
        });
        SEITEN.strategie();
      } catch (err) {
        e.target.insertAdjacentHTML("beforeend", fehlerBox(err));
      }
    });
  },

  async signale() {
    zeigeNav("#signale");
    const { hinweise } = await api("/api/hinweise");
    app.innerHTML = `
      <div class="top"><span class="lab">Signale aus dem Feld</span></div>
      <h1>${hinweise.length ? `${hinweise.length} neue Signal${hinweise.length === 1 ? "" : "e"}` : "Keine offenen Signale"}</h1>
      <p class="fein">Was Verkäufer nach dem Termin bestätigt haben: Kunde und geprüfter Satz, ohne Namen der Verkäufer. Rückmeldung per Klick geht an den Vertrieb zurück.</p>
      <div class="nachfass">${hinweise
        .map(
          (
            x,
          ) => `<div class="nf" data-h="${esc(x.id)}"><div class="nf-kopf"><b>${esc(x.kunde || (x.grund.match(/ · ([^:]+):/) || [])[1] || "Kunde")}</b><small>${datum(x.datum)}${x.an_team ? ` · an ${esc(x.an_team)}` : ""}</small></div>
            ${x.ueberfaellig ? `<p class="ueberf">Antwort war bis ${esc(x.faellig)} fällig</p>` : x.faellig && x.status === "neu" ? `<p class="fein">Antwort bis ${esc(x.faellig)}</p>` : ""}
            <p class="nf-satz">${esc(x.grund.replace(/^Signal aus dem Feld( · [^:]+)?: /, ""))}</p>
            <div class="chips">${(x.status === "angenommen" ? ["Erledigt", "Kein Bedarf"] : ["Übernehme ich", "Erledigt"]).map((r) => `<button data-rm="${r}">${r}</button>`).join("")}</div></div>`,
        )
        .join("")}</div>`;
    app.querySelectorAll("[data-rm]").forEach((b) =>
      b.addEventListener("click", async () => {
        await api(`/api/hinweise/${b.closest("[data-h]").dataset.h}`, {
          method: "POST",
          body: JSON.stringify({ rueckmeldung: b.dataset.rm }),
        });
        SEITEN.signale();
      }),
    );
  },
};
