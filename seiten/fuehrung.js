import { ROLLE, SEITEN, api, app, datum, demoResetKnopf, esc, fehlerBox, zeigeNav } from "../kern.js?v=202612150224";

export default {
  async team(wochen = "4") {
    zeigeNav("#team");
    const [t, k, fr] = await Promise.all([
      api("/api/team"),
      api(`/api/kennzahlen?wochen=${encodeURIComponent(wochen)}`),
      ROLLE === "vertriebsleitung"
        ? api(`/api/fuehrungsrhythmus?wochen=${encodeURIComponent(wochen)}`)
        : Promise.resolve(null),
    ]);
    const rhythmus =
      fr && fr.fuehrungskraefte.length
        ? `<p class="lab">Führungsrhythmus</p><div class="tabelle"><table class="kpi"><tr><th>Führungskraft</th><th>Personen</th><th>1:1-Vereinbarungen</th><th>bestätigt</th><th>erledigt</th><th>letzte</th></tr>${fr.fuehrungskraefte
            .map(
              (f) =>
                `<tr><td><b>${esc(f.name)}</b></td><td>${f.personen}</td><td>${f.vereinbarungen}</td><td>${f.bestaetigt}</td><td>${f.erledigt}</td><td>${f.letzte ? datum(f.letzte) : "–"}</td></tr>`,
            )
            .join("")}</table></div><p class="fein">Nur Zahlen, keine Inhalte der Gespräche.</p>`
        : "";
    const MODUS = { offen: "Offen", team: "Nur Teamwerte", freigabe: "Nur mit Freigabe" };
    const quote = (a, b) => (b ? `${a}/${b}` : "–");
    const kopf = `<tr><th>${k.rangliste_aktivitaet ? "Platz" : ""}</th><th>Person</th><th>Berichte</th><th>Zusagen erledigt</th><th>überfällig</th><th>Rückfragen beantwortet</th><th>Entscheider bekannt</th><th>Feld jetzt</th></tr>`;
    const zeile = (p) =>
      `<tr><td>${p.platz ?? ""}</td><td><b>${esc(p.name)}</b></td><td>${p.berichte}</td><td>${p.zusagen_erledigt}</td><td class="${p.zusagen_ueberfaellig ? "warn" : ""}">${p.zusagen_ueberfaellig}</td><td>${quote(p.rueckfragen_beantwortet, p.rueckfragen)}</td><td>${quote(p.entscheider_bekannt, p.mit_chance)}</td><td>${p.feld && p.feld.jetzt !== null ? `${String(p.feld.jetzt).replace(".", ",")} <small>${esc(p.feld.quelle)}</small>` : "–"}</td></tr>`;
    const tabelle = k.personen.length
      ? `<div class="tabelle"><table class="kpi">${kopf}${k.personen.map(zeile).join("")}</table></div>`
      : `<p class="fein">${k.modus === "team" ? "Im Modus „Nur Teamwerte“ gibt es keine Werte je Person." : k.modus === "freigabe" ? "Werte je Person erscheinen nur, wenn die Person sie dir freigibt." : "Noch keine Werte."}</p>`;
    const teamZeilen = k.teams.length
      ? `<p class="lab">Team gesamt</p><div class="liste">${k.teams.map((x) => `<div class="zeile"><i>${x.personen} Personen</i><div><b>${esc(x.team)}</b><small>${x.berichte} Berichte · ${x.zusagen_erledigt} Zusagen erledigt · ${x.zusagen_ueberfaellig} überfällig</small></div></div>`).join("")}</div>`
      : "";
    const zeitraumName =
      { 1: "Diese Woche", 4: "Vier Wochen", 13: "Dieses Quartal" }[k.zeitraum.wochen] || "Team";
    const maxB = Math.max(1, ...k.personen.map((p) => p.berichte));
    const tage = (d) => (d ? Math.floor((Date.now() - new Date(d).getTime()) / 86400000) : null);
    const ampel = (d) => {
      const t = tage(d);
      return t === null ? "rot" : t <= 14 ? "gruen" : t <= 28 ? "gelb" : "rot";
    };
    const kompakt = k.personen.length
      ? `<div class="team-tab"><div class="kopf"><span></span><span>Berichte</span><span>Zusagen</span><span>Feld</span></div>${k.personen
          .map(
            (p) =>
              `<div><b>${esc(p.name)}</b><span>${p.berichte}</span><span class="${p.zusagen_ueberfaellig ? "warn" : ""}">${p.zusagen_erledigt}${p.zusagen_ueberfaellig ? ` <small>${p.zusagen_ueberfaellig} überfällig</small>` : ""}</span><span class="feldw">${p.feld && p.feld.jetzt !== null ? String(p.feld.jetzt).replace(".", ",") : "–"}</span></div>`,
          )
          .join("")}</div>`
      : `<p class="fein">${k.modus === "team" ? "Im Modus „Nur Teamwerte“ gibt es keine Werte je Person." : k.modus === "freigabe" ? "Werte je Person erscheinen nur, wenn die Person sie dir freigibt." : "Noch keine Werte."}</p>`;
    const rangliste =
      k.rangliste_aktivitaet && k.personen.length
        ? `<span class="lab">Erzählte Termine · Rangliste</span><div class="rang">${[...k.personen]
            .sort((a, b) => (a.platz ?? 99) - (b.platz ?? 99))
            .map(
              (p) =>
                `<div><em>${p.platz ?? ""}</em><span>${esc(p.name)}</span><b><i style="width:${Math.round((p.berichte / maxB) * 100)}%"></i></b><small>${p.berichte}</small></div>`,
            )
            .join(
              "",
            )}</div><div class="box kante"><p><b>Gesprächsanlass, kein Urteil.</b> Wer unten steht, zuerst fragen, was los ist. Nie für Vergütung.</p></div>`
        : "";
    app.innerHTML = `
      <div class="top"><span class="lab">Team · Sichtbarkeit ${esc(MODUS[k.modus] || k.modus)}</span><a class="mehr" href="#wirkung">Wirkung →</a></div>
      <h1>${esc(zeitraumName)}</h1>
      <div class="chips">${["1", "4", "13"].map((w) => `<button data-wochen="${w}" class="${String(k.zeitraum.wochen) === w ? "an" : ""}">${w === "1" ? "Woche" : w === "4" ? "4 Wochen" : "Quartal"}</button>`).join("")}</div>
      ${kompakt}
      ${rangliste}
      ${teamZeilen}
      <span class="lab">1:1-Rhythmus · alle zwei Wochen</span>
      <div class="liste">${t.personen
        .map(
          (p) =>
            `<div class="person-fk"><span class="ampel ${ampel(p.letztes_einseins)}" aria-hidden="true"></span><div><b>${esc(p.name)}</b><small>${p.letztes_einseins ? `letztes 1:1 vor ${tage(p.letztes_einseins)} Tagen` : "noch kein 1:1 festgehalten"}${p.feld ? " · Feld: " + esc(p.feld) : ""}${p.offene_vereinbarungen ? ` · ${p.offene_vereinbarungen} offen` : ""}</small><span class="knoepfe"><button class="klein" data-brief="${esc(p.id)}">1:1 vorbereiten</button><button class="klein" data-einseins="${esc(p.id)}">Nachbereiten</button></span></div></div>`,
        )
        .join("")}</div>
      <p class="fein">Die Ampel zeigt deinen Gesprächsrhythmus, nicht die Leistung der Person.</p>
      <a class="knopf" href="#felder">Entwicklungsfelder zuweisen</a>
      <a class="knopf" href="#forecast">Forecast mit Beleg</a>
      ${rhythmus}
      <details><summary class="lab">Alle Kennzahlen</summary>${tabelle}<p class="fein">Feldwerte stammen aus Diktaten („erzählt“), nicht aus Beobachtung.</p></details>`;
    app
      .querySelectorAll("[data-einseins]")
      .forEach((b) => b.addEventListener("click", () => (location.hash = `#einseins/${b.dataset.einseins}`)));
    app
      .querySelectorAll("[data-wochen]")
      .forEach((b) => b.addEventListener("click", () => (location.hash = `#team/${b.dataset.wochen}`)));
    app
      .querySelectorAll("[data-brief]")
      .forEach((b) => b.addEventListener("click", () => (location.hash = `#brief/${b.dataset.brief}`)));
    demoResetKnopf();
  },

  async brief(pid) {
    zeigeNav("#team");
    const b = await api(`/api/coaching-brief/${pid}`);
    const zahl = (x) => String(x).replace(".", ",");
    const offen = b.vereinbarungen.find((v) => v.status === "offen");
    if (!b.freigabe) {
      app.innerHTML = `
        <div class="top"><button class="zurueck" data-go="#team" aria-label="Zurück">←</button><span class="lab">Coaching-Brief</span></div>
        <h1>${esc(b.person)}</h1>
        ${b.feld ? `<div class="box"><span class="lab">Feld · ${esc(b.feld.name)}</span><p><b>Jetzt ${b.feld.jetzt === null ? "–" : zahl(b.feld.jetzt)}</b> aus ${b.feld.beobachtungen} Terminen (erzählt)</p></div>` : ""}
        ${offen ? `<div class="box"><span class="lab">Offene Vereinbarung</span><p>${esc(offen.text)}</p></div>` : ""}
        <div class="box dunkel"><span class="lab">Belege fehlen</span><p>Für Belege, Verlauf und eine Frage fürs Gespräch braucht es eine Freigabe von ${esc(b.person.split(" ")[0])}. Das geht unter „Mein Feld“ mit einem Tipp, gilt sieben Tage, und ${esc(b.person.split(" ")[0])} sieht, wann du hineingeschaut hast.</p></div>`;
      return;
    }
    const r = b.brief;
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#team" aria-label="Zurück">←</button><span class="lab">Coaching-Brief · nur für euch beide</span></div>
      <h1>${esc(b.person)}</h1>
      <p class="fein">Fokus ${esc(b.feld.name)} · freigegeben von ${esc(b.person.split(" ")[0])} bis ${datum(b.freigabe_bis)}</p>
      ${
        b.zehn
          ? `<div class="k-karte rot"><div class="t">Gesprächsvorbereitung · freigegeben von ${esc(b.person.split(" ")[0])}</div><div class="wert"><em style="font-size:56px">${b.zehn.jetzt} von 10</em></div>
              <p>Termine mit „${esc(b.feld.name)}“. Im ${esc(new Date(b.zehn.start_datum).toLocaleDateString("de-DE", { month: "long" }))} ${b.zehn.start} von 10.</p></div>
             <p class="fein">Gezählt aus ${esc(/[sxzß]$/.test(b.person.split(" ")[0]) ? b.person.split(" ")[0] + "’" : b.person.split(" ")[0] + "s")} eigenen, bestätigten Diktaten, nur wo es im Diktat steht.</p>
             <div class="k-karte dunkel"><div class="t">Frage fürs Gespräch</div><p>„${esc(r.frage)}“</p></div>`
          : ""
      }
      <div class="drei">
        <div><span class="lab">Start</span><b>${zahl(r.verlauf.start)}</b></div>
        <div><span class="lab">Jetzt</span><b>${zahl(r.verlauf.jetzt)}</b></div>
        <div><span class="lab">Ziel</span><b>${zahl(r.verlauf.ziel)}</b></div>
      </div>
      <div class="liste brief">
        <div class="zeile"><i>Anerkennen</i><div><b>${esc(r.gut_gelaufen.text)}</b>${r.gut_gelaufen.beleg ? `<small>„${esc(r.gut_gelaufen.beleg)}“</small>` : ""}</div></div>
        <div class="zeile"><i>Muster</i><div><b>${esc(r.muster)}</b></div></div>
        <div class="zeile"><i>Einstieg</i><div><b>„${esc(r.frage)}“</b></div></div>
        ${r.offene_vereinbarung ? `<div class="zeile"><i>Vereinbarung</i><div><b>${esc(r.offene_vereinbarung)}</b></div></div>` : ""}
        ${r.vorschlag_naechster_schritt ? `<div class="zeile"><i>Nächster Schritt</i><div><b>${esc(r.vorschlag_naechster_schritt)}</b></div></div>` : ""}
        ${b.selbsteinschaetzung.length ? `<div class="zeile"><i>Selbstbild</i><div><b>${b.selbsteinschaetzung.map((s) => s.wert).join(", ")} von 10</b><small>eigene Einschätzung</small></div></div>` : ""}
        <div class="zeile warn"><i>Vermeiden</i><div><b>Die Lösung vorgeben. Erst fragen, dann zuhören.</b></div></div>
      </div>
      <p class="fein">${esc(r.hinweis_basis)}</p>
      <button class="knopf dunkel" data-go="#einseins/${esc(pid)}">Nach dem 1:1: Vereinbarung festhalten</button>
      <button class="knopf leer" data-go="#quartalsbrief/${esc(pid)}">Quartalsbrief</button>`;
  },

  async einseins(pid) {
    zeigeNav("#team");
    const t = await api("/api/team");
    const p = t.personen.find((x) => x.id === pid);
    if (!p) throw new Error("Diese Person ist nicht in deinem Team.");
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#team" aria-label="Zurück">←</button><span class="lab">1:1 nachbereiten</span></div>
      <h1>${esc(p.name)}</h1>
      <p class="fein">Erzähl in ein paar Sätzen: Was lief gut, was habt ihr vereinbart, bis wann, woran merkt ihr es? Nichts Privates.</p>
      <textarea id="diktat" rows="6" placeholder="Wir haben vereinbart, dass …"></textarea>
      <div class="chips">${t.beispiele.map((b) => `<button data-bsp="${esc(b.id)}">${esc(b.titel)}</button>`).join("")}</div>
      <button class="knopf blau" id="vorschlag">Vorschlag machen</button>
      <div id="ergebnis"></div>`;
    const zeige = (v) => {
      app.querySelector("#ergebnis").innerHTML = `
        <p class="lab">Vorschlag für ${esc(p.name)}</p>
        <label class="lab">Vereinbarung</label><textarea id="v-text" rows="3">${esc(v.vereinbarung.text)}</textarea>
        <label class="lab">Bis wann</label><input id="v-faellig" type="date" value="${esc(v.vereinbarung.faellig || "")}">
        <label class="lab">Woran ihr es merkt</label><input id="v-mess" value="${esc(v.vereinbarung.messgroesse)}">
        <label class="lab">Tagebuch</label><textarea id="v-tb" rows="4">${esc(v.tagebuch)}</textarea>
        ${v.unklar ? `<p class="fein">${esc(v.unklar)}</p>` : ""}
        ${v.datenschutz_entfernt ? `<p class="fein">${v.datenschutz_entfernt} private Stelle(n) entfernt.</p>` : ""}
        <button class="knopf dunkel" id="senden">An ${esc(p.name.split(" ")[0])} schicken</button>
        <p class="fein">Gilt erst, wenn ${esc(p.name.split(" ")[0])} bestätigt.</p>`;
      app.querySelector("#senden").addEventListener("click", async () => {
        const body = {
          person_id: pid,
          text: app.querySelector("#v-text").value,
          faellig: app.querySelector("#v-faellig").value || null,
          messgroesse: app.querySelector("#v-mess").value,
          tagebuch: app.querySelector("#v-tb").value,
        };
        try {
          await api("/api/vereinbarungen", { method: "POST", body: JSON.stringify(body) });
        } catch (err) {
          app.querySelector("#ergebnis").insertAdjacentHTML("beforeend", fehlerBox(err));
          return;
        }
        app.querySelector("#ergebnis").innerHTML =
          `<div class="box"><span class="lab">Geschickt</span><p>${esc(p.name)} sieht die Vereinbarung unter „Mein Feld“ und bestätigt sie.</p></div>`;
      });
    };
    const hole = async (body) => {
      app.querySelector("#ergebnis").innerHTML = `<p class="fein">Einen Moment …</p>`;
      try {
        zeige(
          await api("/api/vereinbarungen/vorschlag", {
            method: "POST",
            body: JSON.stringify({ person_id: pid, ...body }),
          }),
        );
      } catch (err) {
        app.querySelector("#ergebnis").innerHTML = fehlerBox(err);
      }
    };
    app
      .querySelector("#vorschlag")
      .addEventListener("click", () => hole({ text: app.querySelector("#diktat").value }));
    app
      .querySelectorAll("[data-bsp]")
      .forEach((b) => b.addEventListener("click", () => hole({ beispiel: b.dataset.bsp })));
  },

  // Felder-Katalog (C4): Vertriebsleitung pflegt und gibt frei, Führung weist je Person und Quartal ein Feld zu.
  async felder() {
    zeigeNav(ROLLE === "vertriebsleitung" ? "#einstellungen" : "#team");
    const k = await api("/api/felder");
    const KAN = {
      aussendienst: "Außendienst",
      innendienst: "Innendienst",
      telesales: "Telefon",
      filiale: "Niederlassung",
      key_account: "Key Account",
      spezialist: "Spezialist",
      mail: "Mail",
    };
    const frei = k.felder.filter((f) => f.frei);
    const formular = (f) => `<form class="feldform"${f ? ` data-id="${esc(f.id)}"` : ""}>
        ${f ? "" : `<label class="lab">Schlüssel (klein, ohne Leerzeichen)</label><input class="eingabe" name="key" required pattern="[a-z][a-z0-9_]{2,39}" placeholder="nutzen_beziffern">`}
        <label class="lab">Name</label><input class="eingabe" name="name" required minlength="3" maxlength="60" value="${esc(f?.name ?? "")}">
        <label class="lab">Ziel in einem Satz</label><textarea class="eingabe" name="ziel" rows="2" required minlength="10" maxlength="300">${esc(f?.ziel ?? "")}</textarea>
        <label class="lab">Messgröße</label><input class="eingabe" name="messgroesse" required minlength="10" maxlength="300" value="${esc(f?.messgroesse ?? "")}">
        ${[0, 1, 2, 3]
          .map(
            (i) =>
              `<label class="lab">Stufe ${i}</label><input class="eingabe" name="b${i}" required minlength="2" maxlength="200" placeholder="Beschreibung" value="${esc(f?.stufen?.[i]?.beschreibung ?? "")}"><input class="eingabe" name="r${i}" maxlength="400" placeholder="Woran man es im Diktat erkennt" value="${esc(f?.stufen?.[i]?.erkennungsregel ?? "")}">`,
          )
          .join("")}
        <span class="lab">Kanäle</span><div class="chips">${k.kanaele.map((x) => `<label class="wahl-klein"><input type="checkbox" name="kanal" value="${x}"${(f?.kanaele ?? ["aussendienst"]).includes(x) ? " checked" : ""}> ${esc(KAN[x] || x)}</label>`).join("")}</div>
        <button class="knopf dunkel">${f ? "Als neue Version speichern" : "Als Entwurf anlegen"}</button>
        <p class="fein" aria-live="polite"></p></form>`;
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="${ROLLE === "vertriebsleitung" ? "#einstellungen" : "#team"}" aria-label="Zurück">←</button><span class="lab">Entwicklungsfelder</span></div>
      <h1>Ein Feld je Person und Quartal</h1>
      <p class="fein">Ein Feld beschreibt ein Verhalten im Termin mit vier Stufen. Der Companion beobachtet nach jedem passenden Termin die Stufe und zeigt sie zuerst der Person selbst. Kein Vergleich mit Kollegen.</p>
      <span class="lab">Katalog</span>
      <div class="liste">${
        k.felder
          .map(
            (
              f,
            ) => `<div class="zeile"><i>v${f.version}</i><div><b>${esc(f.name)}</b><small>${f.frei ? "freigegeben" : "Entwurf"} · ${f.kanaele.map((x) => esc(KAN[x] || x)).join(", ")}</small>
              <details><summary>Ansehen${k.pflegen ? " und ändern" : ""} …</summary>
                <p>${esc(f.ziel)}</p><p class="fein">Messgröße: ${esc(f.messgroesse)}</p>
                <ol start="0" class="stufen">${f.stufen.map((s) => `<li><b>${esc(s.beschreibung)}</b>${s.erkennungsregel ? `<small>${esc(s.erkennungsregel)}</small>` : ""}</li>`).join("")}</ol>
                ${k.pflegen ? `<button class="knopf" data-testen="${esc(f.id)}">An 10 Testdiktaten ausprobieren</button><div class="feldtest" aria-live="polite"></div>` : ""}
                ${k.pflegen && !f.frei ? `<button class="knopf blau" data-frei="${esc(f.id)}">Freigeben</button>` : ""}
                ${k.pflegen ? formular(f) : ""}
              </details></div></div>`,
          )
          .join("") || `<p class="fein">Noch keine Felder.</p>`
      }</div>
      ${k.pflegen ? `<details class="box"><summary>Neues Feld</summary>${formular(null)}</details>` : ""}
      ${
        k.team.length
          ? `<span class="lab">Dein Team</span><div class="liste">${k.team
              .map(
                (
                  p,
                ) => `<div class="zeile"><i></i><div><b>${esc(p.name)}</b><small>${(p.felder || []).map((x) => `${esc(x.quartal)}: ${esc(x.feld)}`).join(" · ") || "noch kein Feld"}</small>
                <details><summary>Feld zuweisen …</summary><form class="zuweisen" data-person="${esc(p.id)}">
                  <label class="lab">Quartal</label><select class="eingabe" name="quartal">${k.quartale.map((q) => `<option>${esc(q)}</option>`).join("")}</select>
                  <label class="lab">Feld</label><select class="eingabe" name="feld">${frei.map((f) => `<option value="${esc(f.id)}">${esc(f.name)} (v${f.version})</option>`).join("")}</select>
                  <button class="knopf dunkel"${frei.length ? "" : " disabled"}>Zuweisen</button><p class="fein">Am besten im 1:1 gemeinsam wählen. Die Person schreibt ihr Ziel dann in eigenen Worten.</p><p class="fein" aria-live="polite"></p></form></details></div></div>`,
              )
              .join("")}</div>`
          : ""
      }`;
    app
      .querySelector("[data-go]")
      .addEventListener("click", (e) => (location.hash = e.currentTarget.dataset.go));
    const nochmal = () => setTimeout(() => SEITEN.felder(), 700);
    app.querySelectorAll("[data-testen]").forEach((b) =>
      b.addEventListener("click", async () => {
        const box = b.nextElementSibling;
        box.innerHTML = `<p class="fein">Läuft, das dauert einen Moment …</p>`;
        try {
          const t = await api(`/api/felder/${b.dataset.testen}/testen`, { method: "POST" });
          box.innerHTML = `<p class="fein">${esc(t.hinweis)}</p>
            <p><b>Nicht relevant: ${t.verteilung.nicht_relevant}</b> · ${t.verteilung.stufen.map((n, i) => `Stufe ${i}: ${n}`).join(" · ")}</p>
            <ul class="testliste">${t.zeilen
              .map(
                (z) =>
                  `<li><b>${z.relevant ? `Stufe ${z.stufe}` : "nicht relevant"} · ${esc(z.titel)}</b><small>${z.beleg ? `„${esc(z.beleg)}“ · ` : ""}${esc(z.begruendung)}</small></li>`,
              )
              .join(
                "",
              )}</ul><p class="fein">Erfundene Testdiktate aus dem Prüfsatz, nichts wird gespeichert.</p>`;
        } catch (err) {
          box.innerHTML = fehlerBox(err);
        }
      }),
    );
    if (k.team.length) {
      app.insertAdjacentHTML(
        "beforeend",
        `<details class="box" id="zf"><summary>Zielformular übernehmen</summary>
          <p class="fein">Zeilen aus Excel einfügen: Person; Feld; Quartal; Zielstufe. Quartal leer heißt ${esc(k.quartale[0])}, Zielstufe leer heißt 2,5. Erst kommt eine Vorschau, übernommen wird nur, was passt.</p>
          <textarea class="eingabe" id="zf-text" rows="6" spellcheck="false" placeholder="Jonas M.; Entscheider klären; ${esc(k.quartale[1])}; 3"></textarea>
          <button class="knopf" id="zf-pruefen">Vorschau</button> <button class="knopf dunkel" id="zf-ok" hidden>Übernehmen</button>
          <div id="zf-ergebnis" aria-live="polite"></div></details>`,
      );
      const zf = async (uebernehmen) => {
        const box = app.querySelector("#zf-ergebnis");
        try {
          const r = await api("/api/felder/zielformular", {
            method: "POST",
            body: JSON.stringify({ text: app.querySelector("#zf-text").value, uebernehmen }),
          });
          const gut = r.zeilen.filter((z) => z.ok).length;
          box.innerHTML = `<div class="liste">${r.zeilen
            .map(
              (z) =>
                `<div class="zeile"><i>${z.ok ? "passt" : "nicht"}</i><div><b>${esc(z.person)} · ${esc(z.feld)}</b><small>${esc(z.quartal)} · Ziel ${String(z.ziel).replace(".", ",")}${z.fehler ? ` · ${esc(z.fehler)}` : ""}</small></div></div>`,
            )
            .join(
              "",
            )}</div><p class="fein">${uebernehmen ? `${r.uebernommen} übernommen.` : `${gut} von ${r.zeilen.length} Zeilen passen.`}</p>`;
          app.querySelector("#zf-ok").hidden = uebernehmen || gut === 0;
          if (uebernehmen) nochmal();
        } catch (err) {
          box.innerHTML = fehlerBox(err);
        }
      };
      app.querySelector("#zf-pruefen").addEventListener("click", () => zf(false));
      app.querySelector("#zf-ok").addEventListener("click", () => zf(true));
    }

    app.querySelectorAll("[data-frei]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await api(`/api/felder/${b.dataset.frei}/freigeben`, { method: "POST" });
          SEITEN.felder();
        } catch (err) {
          b.insertAdjacentHTML("afterend", fehlerBox(err));
        }
      }),
    );
    app.querySelectorAll("form.feldform").forEach((f) =>
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const d = new FormData(f);
        const info = f.querySelector("p[aria-live]");
        try {
          await api("/api/felder", {
            method: "POST",
            body: JSON.stringify({
              id: f.dataset.id || null,
              key: d.get("key"),
              name: d.get("name"),
              ziel: d.get("ziel"),
              messgroesse: d.get("messgroesse"),
              stufen: [0, 1, 2, 3].map((i) => ({
                beschreibung: d.get(`b${i}`),
                erkennungsregel: d.get(`r${i}`),
              })),
              kanaele: d.getAll("kanal"),
            }),
          });
          info.textContent = "Gespeichert als Entwurf. Nach der Freigabe kann es zugewiesen werden.";
          nochmal();
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      }),
    );
    app.querySelectorAll("form.zuweisen").forEach((f) =>
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const d = new FormData(f);
        const info = f.querySelectorAll("p.fein")[1];
        try {
          await api("/api/felder/zuweisen", {
            method: "POST",
            body: JSON.stringify({
              person_id: f.dataset.person,
              feld_id: d.get("feld"),
              quartal: d.get("quartal"),
            }),
          });
          info.textContent = "Zugewiesen.";
          nochmal();
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      }),
    );
  },

  // Forecast mit Beleg (R4): Fakt oder Hoffnung je Chance. Keine Prozentzahlen, keine Personen.
  async forecast() {
    zeigeNav("#team");
    const f = await api("/api/forecast");
    const STAND = { belegt: "belegt", vermutet: "vermutet", offen: "offen", unbekannt: "unbekannt" };
    const EIN = { belegt: "Belegt", teilweise: "Teilweise belegt", hoffnung: "Noch Hoffnung" };
    const punkt = (label, x) =>
      `<div class="fc-p ${x.stand}"><i>${label}</i><b>${esc(STAND[x.stand])}</b>${x.text ? `<small>${esc(x.text)}</small>` : ""}</div>`;
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#team" aria-label="Zurück">←</button><span class="lab">Forecast mit Beleg · ohne Personen</span></div>
      <h1>${f.summe.chancen} ${f.summe.chancen === 1 ? "Chance" : "Chancen"}</h1>
      <p class="fein">${f.summe.chancen ? `Bei ${f.summe.entscheider_unsicher} ist der Entscheider nur vermutet oder unbekannt. ${f.summe.belegt} sind mit Entscheider, Budget und Zeitplan belegt.` : "Noch keine Chancen mit bestätigtem Bedarf, Budget oder Produktwunsch in den letzten 90 Tagen."}</p>
      ${f.chancen
        .map(
          (
            c,
          ) => `<div class="box fc"><span class="lab">${esc(EIN[c.einordnung])} · zuletzt ${datum(c.letzter_beleg)}</span><h2><a href="#kunde/${esc(c.kunde_id)}">${esc(c.kunde)}</a></h2>
            ${c.bedarf ? `<p>${esc(c.bedarf)}</p>` : ""}
            <div class="fc-drei">${punkt("Entscheider", c.entscheider)}${punkt("Budget", c.budget)}${punkt("Zeitplan", c.zeitplan)}</div>
            ${c.wettbewerb ? `<p class="fein">Wettbewerb: ${esc(c.wettbewerb)}</p>` : ""}</div>`,
        )
        .join("")}
      <div class="box kante"><p><b>Über Belege reden, nicht über Prozentzahlen.</b> Alles kommt aus bestätigten Berichten der letzten 90 Tage. Vermutet heißt: im Termin geäußert, nicht erfragt.</p></div>`;
    app.querySelector("[data-go]").addEventListener("click", () => (location.hash = "#team"));
  },
};
