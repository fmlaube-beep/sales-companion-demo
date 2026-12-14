import { ROLLE, SEITEN, api, app, datum, esc, zeigeNav } from "../kern.js?v=202612142251";

export default {
  async personen() {
    zeigeNav("#personen");
    const [s, eg] = await Promise.all([api("/api/admin/struktur"), api("/api/admin/entra-gruppen")]);
    const ROLLEN_TXT = {
      verkaeufer: "Verkauf",
      innendienst: "Innendienst",
      filiale: "Filiale",
      key_account: "Key Account",
      spezialist: "Spezialist",
      fuehrung: "Führung",
      vertriebsleitung: "Leitung",
      geschaeftsfuehrung: "GF",
      abteilung: "Abteilung",
      admin: "Admin",
      datenschutz: "Datenschutz",
    };
    const ARTEN_TXT = {
      gebiet: "Gebiet",
      filiale: "Filiale",
      innendienst: "Innendienst",
      key_account: "Key Account",
      spezialisten: "Spezialisten",
      abteilung: "Abteilung",
    };
    const teamName = (id) => s.teams.find((t) => t.id === id)?.name || "ohne Team";
    const fkName = (id) => s.personen.find((p) => p.id === id)?.name || "ohne Führungskraft";
    const opt = (liste, wert, leer) =>
      (leer ? `<option value="">${esc(leer)}</option>` : "") +
      liste
        .map(([v, t]) => `<option value="${esc(v)}"${v === wert ? " selected" : ""}>${esc(t)}</option>`)
        .join("");
    const fks = s.personen.filter((p) => p.aktiv).map((p) => [p.id, p.name]);
    const teams = s.teams.map((t) => [t.id, t.name]);
    app.innerHTML = `
      <div class="top"><span class="lab">Admin</span></div>
      <h1>Personen und Teams</h1>
      <p class="fein">Personen kommen über die Anmeldung des Unternehmens (Entra) dazu. Hier ordnest du sie Teams und Führungskräften zu. Jede Änderung steht mit Datum in der Historie und im Prüfprotokoll.</p>
      <span class="lab">Teams</span>
      <div class="liste">${s.teams
        .map(
          (t) =>
            `<div class="zeile"><i>${esc(ARTEN_TXT[t.art] || t.art)}</i><div><b>${esc(t.name)}</b><small>${t.personen} aktiv${t.region ? " · " + esc(t.region) : ""}${t.ober_id ? " · unter " + esc(teamName(t.ober_id)) : ""}</small>
            <details><summary>Ändern …</summary><form class="team" data-id="${esc(t.id)}"><label class="lab">Name</label><input class="eingabe" name="name" value="${esc(t.name)}" required minlength="2" maxlength="80"><label class="lab">Art</label><select class="eingabe" name="art">${opt(
              s.arten.map((a) => [a, ARTEN_TXT[a] || a]),
              t.art,
            )}</select><label class="lab">Region</label><input class="eingabe" name="region" value="${esc(t.region || "")}"><label class="lab">Oberteam</label><select class="eingabe" name="ober">${opt(
              teams.filter(([id]) => id !== t.id),
              t.ober_id,
              "keins",
            )}</select><button class="knopf dunkel">Speichern</button><p class="fein" aria-live="polite"></p></form></details></div></div>`,
        )
        .join("")}</div>
      <details class="box"><summary>Neues Team</summary><form class="team"><label class="lab">Name</label><input class="eingabe" name="name" required minlength="2" maxlength="80" placeholder="Gebiet Nord"><label class="lab">Art</label><select class="eingabe" name="art">${opt(
        s.arten.map((a) => [a, ARTEN_TXT[a] || a]),
        "gebiet",
      )}</select><label class="lab">Region</label><input class="eingabe" name="region"><label class="lab">Oberteam</label><select class="eingabe" name="ober">${opt(teams, null, "keins")}</select><button class="knopf dunkel">Anlegen</button><p class="fein" aria-live="polite"></p></form></details>
      <details class="box"><summary>Firmenanmeldung: Gruppen und Rollen</summary>
        <form id="gruppen"><p class="fein">Wer sich zum ersten Mal mit Microsoft anmeldet, bekommt die Rolle seiner Entra-Gruppe. Ohne Gruppe oder mit zwei Rollen-Gruppen wird niemand angelegt. Eine Zeile je Gruppe: Gruppen-ID, Doppelpunkt, Rolle (${esc(eg.rollen.join(", "))}).</p>
        <textarea class="eingabe" name="z" rows="5" spellcheck="false" placeholder="00000000-0000-0000-0000-000000000000: verkaeufer">${esc(
          Object.entries(eg.zuordnung)
            .map(([g, r]) => `${g}: ${r}`)
            .join("\n"),
        )}</textarea>
        <button class="knopf dunkel">Zuordnung speichern</button><p class="fein" aria-live="polite"></p></form></details>
      <span class="lab">Personen</span>
      <div class="liste">${s.personen
        .map(
          (p) =>
            `<div class="zeile"><i>${esc(ROLLEN_TXT[p.rolle] || p.rolle)}</i><div><b>${esc(p.name)}</b><small>${esc(teamName(p.team_id))} · ${esc(fkName(p.manager_id))}${p.aktiv ? "" : " · inaktiv"}</small>
            ${
              p.id === s.ich
                ? `<small>Deine eigene Zuordnung ändert eine andere Admin-Person.</small>`
                : `<details><summary>Zuordnen …</summary><form class="zuordnung" data-id="${esc(p.id)}"><label class="lab">Rolle</label><select class="eingabe" name="rolle">${opt(
                    s.rollen.map((r) => [r, ROLLEN_TXT[r] || r]),
                    p.rolle,
                  )}</select><label class="lab">Team</label><select class="eingabe" name="team">${opt(teams, p.team_id, "ohne Team")}</select><label class="lab">Führungskraft</label><select class="eingabe" name="fk">${opt(
                    fks.filter(([id]) => id !== p.id),
                    p.manager_id,
                    "ohne Führungskraft",
                  )}</select><label class="lab"><input type="checkbox" name="aktiv"${p.aktiv ? " checked" : ""}> aktiv</label><button class="knopf dunkel">Speichern</button><p class="fein" aria-live="polite"></p></form></details>`
            }</div></div>`,
        )
        .join("")}</div>`;
    const senden = async (f, url, body) => {
      const info = f.querySelector("p[aria-live]");
      try {
        await api(url, { method: "POST", body: JSON.stringify(body) });
        info.textContent = "Gespeichert.";
        setTimeout(() => SEITEN.personen(), 800);
      } catch (err) {
        info.textContent = err.message || "Das hat nicht geklappt.";
      }
    };
    app.querySelector("#gruppen").addEventListener("submit", async (e) => {
      e.preventDefault();
      const info = e.target.querySelector("p[aria-live]");
      const zuordnung = {};
      for (const zeile of String(new FormData(e.target).get("z")).split("\n")) {
        const [g, r] = zeile.split(":").map((x) => x.trim());
        if (g && r) zuordnung[g] = r;
      }
      try {
        await api("/api/admin/entra-gruppen", { method: "POST", body: JSON.stringify({ zuordnung }) });
        info.textContent = `Gespeichert: ${Object.keys(zuordnung).length} Gruppen.`;
      } catch (err) {
        info.textContent = err.message || "Das hat nicht geklappt.";
      }
    });
    app.querySelectorAll("form.team").forEach((f) =>
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        const d = new FormData(f);
        senden(f, "/api/admin/teams", {
          id: f.dataset.id || null,
          name: d.get("name"),
          art: d.get("art"),
          region: d.get("region"),
          ober_id: d.get("ober") || null,
        });
      }),
    );
    app.querySelectorAll("form.zuordnung").forEach((f) =>
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        const d = new FormData(f);
        senden(f, `/api/admin/personen/${f.dataset.id}/zuordnung`, {
          rolle: d.get("rolle"),
          team_id: d.get("team") || null,
          manager_id: d.get("fk") || null,
          aktiv: d.get("aktiv") === "on",
        });
      }),
    );
  },

  async zustaendigkeit() {
    zeigeNav("#zustaendigkeit");
    const z = await api("/api/admin/zustaendigkeit");
    const opt = (liste, wert, leer) =>
      (leer !== undefined ? `<option value="">${esc(leer)}</option>` : "") +
      liste
        .map(([v, t]) => `<option value="${esc(v)}"${v === wert ? " selected" : ""}>${esc(t)}</option>`)
        .join("");
    const ziele = [
      ...z.teams.map((t) => [`t:${t.id}`, `Team · ${t.name}`]),
      ...z.personen.map((p) => [`p:${p.id}`, `Person · ${p.name}`]),
    ];
    const formular = (r) => `<form class="regel"${r ? ` data-id="${esc(r.id)}"` : ""}>
        <label class="lab">Anlass</label><select class="eingabe" name="anlass">${opt(
          z.anlaesse.map((a) => [a, a]),
          r?.anlass ?? "Spezialist",
        )}</select>
        <label class="lab">Unterwahl (leer = alle)</label><input class="eingabe" name="unterwahl" list="unterwahl" maxlength="60" value="${esc(r?.unterwahl ?? "")}">
        <label class="lab">Region (leer = alle)</label><input class="eingabe" name="region" list="regionen" maxlength="60" value="${esc(r?.region ?? "")}">
        <label class="lab">Geht an</label><select class="eingabe" name="ziel" required>${opt(
          ziele,
          r ? (r.team_id ? `t:${r.team_id}` : `p:${r.person_id}`) : null,
          "bitte wählen",
        )}</select>
        <label class="lab">Antwort innerhalb von (Stunden)</label><input class="eingabe" name="stunden" type="number" min="1" max="720" required value="${esc(String(r?.stunden ?? 48))}">
        <button class="knopf dunkel">${r ? "Speichern" : "Anlegen"}</button>${r ? ' <button type="button" class="knopf" data-loeschen>Löschen</button>' : ""}
        <p class="fein" aria-live="polite"></p></form>`;
    const unter = [...new Set(Object.values(z.unterwahl).flat())];
    app.innerHTML = `
      <div class="top"><span class="lab">Admin</span></div>
      <h1>Wer ist zuständig?</h1>
      <p class="fein">Hier legst du fest, wohin ein Wortchip von der Theke oder ein bestätigtes Signal aus dem Feld geht und wie schnell geantwortet werden soll. Die genaueste Regel gewinnt: Unterwahl und Region vor „alle“. Ohne Regel gilt der Standard. Ein Team als Ziel heißt: alle im Team sehen den Hinweis, wer ihn übernimmt, antwortet.</p>
      <p><a class="knopf" href="#wissenpflege">Wissen pflegen</a></p>
      <datalist id="unterwahl">${unter.map((u) => `<option value="${esc(u)}">`).join("")}</datalist>
      <datalist id="regionen">${z.regionen.map((u) => `<option value="${esc(u)}">`).join("")}</datalist>
      <span class="lab">Regeln</span>
      <div class="liste">${
        z.regeln.length
          ? z.regeln
              .map(
                (
                  r,
                ) => `<div class="zeile"><i>${esc(r.anlass)}</i><div><b>${esc(r.unterwahl || "alle")} · ${esc(r.region || "alle Regionen")}</b><small>geht an ${esc(r.ziel)} · Antwort in ${r.stunden} Std.${r.ziel_inaktiv ? ' · <span class="ueberf">Person nicht mehr aktiv, es gilt der Standard</span>' : ""}</small>
                  <details><summary>Ändern …</summary>${formular(r)}</details></div></div>`,
              )
              .join("")
          : `<p class="fein">Noch keine Regeln. Es gilt überall der Standard.</p>`
      }</div>
      <details class="box"><summary>Neue Regel</summary>${formular(null)}</details>
      <span class="lab">Standard ohne Regel</span>
      <div class="liste">${z.anlaesse.map((a) => `<div class="zeile"><i>${esc(a)}</i><div><small>${esc(z.standard[a] || "")} · Antwort in 48 Std.</small></div></div>`).join("")}</div>`;
    app.querySelectorAll("form.regel").forEach((f) => {
      const info = f.querySelector("p[aria-live]");
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const d = new FormData(f);
        const [art, id] = String(d.get("ziel")).split(":");
        try {
          await api("/api/admin/zustaendigkeit", {
            method: "POST",
            body: JSON.stringify({
              id: f.dataset.id || null,
              anlass: d.get("anlass"),
              unterwahl: d.get("unterwahl"),
              region: d.get("region"),
              team_id: art === "t" ? id : null,
              person_id: art === "p" ? id : null,
              stunden: Number(d.get("stunden")),
            }),
          });
          info.textContent = "Gespeichert.";
          setTimeout(() => SEITEN.zustaendigkeit(), 700);
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      });
      f.querySelector("[data-loeschen]")?.addEventListener("click", async () => {
        try {
          await api(`/api/admin/zustaendigkeit/${f.dataset.id}`, { method: "DELETE" });
          SEITEN.zustaendigkeit();
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      });
    });
  },

  async mandant() {
    zeigeNav("#betrieb");
    const m = await api("/api/admin/mandant");
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#betrieb" aria-label="Zurück">←</button><span class="lab">Admin</span></div>
      <h1>Unternehmen einstellen</h1>
      <form id="mandant">
        <label class="lab">Name</label><input class="eingabe" name="name" required minlength="2" maxlength="80" value="${esc(m.name)}">
        <label class="lab">Anrede im Companion</label><select class="eingabe" name="anrede"><option value="du"${m.anrede === "du" ? " selected" : ""}>Du</option><option value="sie"${m.anrede === "sie" ? " selected" : ""}>Sie</option></select>
        <label class="lab">Monatsbudget für Sprachmodelle (€)</label><input class="eingabe" name="budget" type="number" min="0" max="100000" step="10" required value="${esc(String(m.budget))}">
        <label class="lab">Auswertungen erst ab … Personen</label><input class="eingabe" name="min_personen" type="number" min="5" max="50" required value="${m.min_personen}">
        <label class="lab">… und ab … Terminen</label><input class="eingabe" name="min_termine" type="number" min="10" max="500" required value="${m.min_termine}">
        <label class="lab">Audio löschen nach … Tagen</label><input class="eingabe" name="audio_tage" type="number" min="0" max="90" required value="${m.audio_tage}">
        <button class="knopf dunkel">Speichern</button><p class="fein" aria-live="polite"></p>
      </form>
      <div class="box kante"><p><b>Fest eingestellt.</b> Region der Daten: ${esc(m.region)}. Was aus einem Diktat ins Kundengedächtnis geht, bestätigt immer der Verkäufer selbst (Auto-Bestätigung ${m.auto_bestaetigung ? "an" : "aus"}). Mindestgrößen gehen nie unter 5 Personen und 10 Termine. Löschfristen für Transkripte und Termine stellt der Datenschutz ein.</p></div>
      <p class="fein">Jede Änderung steht mit altem und neuem Wert im Prüfprotokoll.</p>`;
    app.querySelector("[data-go]").addEventListener("click", () => (location.hash = "#betrieb"));
    const f = app.querySelector("#mandant");
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = new FormData(f);
      const info = f.querySelector("p[aria-live]");
      try {
        await api("/api/admin/mandant", {
          method: "POST",
          body: JSON.stringify({
            name: d.get("name"),
            anrede: d.get("anrede"),
            budget: Number(d.get("budget")),
            min_personen: Number(d.get("min_personen")),
            min_termine: Number(d.get("min_termine")),
            audio_tage: Number(d.get("audio_tage")),
          }),
        });
        info.textContent = "Gespeichert.";
      } catch (err) {
        info.textContent = err.message || "Das hat nicht geklappt.";
      }
    });
  },

  // Prüfprotokoll ohne Inhalte (A6): wer hat wann was getan oder eingesehen. Für Admin und Datenschutz, mit Export.
  async protokoll(tage = "30") {
    zeigeNav(ROLLE === "admin" ? "#betrieb" : "#datenschutz");
    const p = await api(`/api/protokoll?tage=${encodeURIComponent(tage)}`);
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="${ROLLE === "admin" ? "#betrieb" : "#datenschutz"}" aria-label="Zurück">←</button><span class="lab">Prüfprotokoll · ohne Inhalte</span></div>
      <h1>Wer hat was getan?</h1>
      <div class="chips">${["7", "30", "90", "365"].map((t) => `<button data-t="${t}" class="${String(p.tage) === t ? "an" : ""}">${t} Tage</button>`).join("")}</div>
      <p class="fein">${p.gesamt}${p.gesamt === 1000 ? "+" : ""} Einträge. Gezeigt werden Zeit, Vorgang, wer und wessen Daten. Nie Texte aus Diktaten, nie Einstellungswerte. Das Protokoll lässt sich nicht ändern oder löschen.</p>
      <span class="lab">Nach Vorgang</span>
      <div class="liste">${p.je_vorgang.map((v) => `<div class="zeile"><i>${v.anzahl}×</i><div><b>${esc(v.vorgang)}</b></div></div>`).join("") || `<p class="fein">Keine Einträge im Zeitraum.</p>`}</div>
      <span class="lab">Neueste ${Math.min(200, p.gesamt)}</span>
      <div class="liste">${p.zeilen
        .map(
          (z) =>
            `<div class="zeile"><i>${esc(z.zeit.slice(5).replace("-", ".").replace(" ", " · "))}</i><div><b>${esc(z.vorgang)}</b><small>${esc(z.wer || "System")}${z.rolle ? ` (${esc(z.rolle)})` : ""}${z.betroffen ? ` · Daten von ${esc(z.betroffen)}` : ""} · ${esc(z.objekt)}</small></div></div>`,
        )
        .join("")}</div>
      <a class="knopf dunkel" href="/api/protokoll.csv?tage=${encodeURIComponent(p.tage)}" download>Als CSV für den Datenschutz</a>
      <p class="fein">Der Export steht selbst im Protokoll. Die Nutzungsregeln für die Betriebsvereinbarung stehen unter „Regeln“ in der App und als Muster in den Pilot-Unterlagen.</p>`;
    app
      .querySelectorAll("[data-t]")
      .forEach((b) => b.addEventListener("click", () => (location.hash = `#protokoll/${b.dataset.t}`)));
  },

  async betrieb() {
    zeigeNav("#betrieb");
    const u = await api("/api/admin/betrieb?tage=30");
    const anteil =
      u.budget_eur > 0 ? Math.min(100, Math.round((Number(u.monat_eur) / Number(u.budget_eur)) * 100)) : 0;
    const eur = (x) => Number(x).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
    const sek = (ms) =>
      ms == null ? "–" : (ms / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " s";
    app.innerHTML = `
      <div class="top"><span class="lab">Admin</span></div>
      <h1>Betrieb</h1>
      <p class="fein">Nur Zahlen: Läufe, Dauer, Kosten und Fehlercodes der letzten ${u.tage} Tage. Keine Namen, keine Texte.</p>
      <div class="box"><span class="lab">Kosten diesen Monat</span>
        <p><b>${eur(u.monat_eur)}</b> von ${eur(u.budget_eur)} Budget (${anteil} %)</p>
        <div class="balken" role="img" aria-label="${anteil} Prozent vom Budget"><i style="width:${anteil}%"></i></div>
        ${anteil >= 80 ? `<p class="fein">Über 80 % vom Budget. Wir melden uns, bevor etwas abgeschaltet wird.</p>` : ""}
        <a class="knopf" href="#mandant">Budget, Anrede und Mindestgrößen einstellen</a>
        <a class="knopf" href="#protokoll">Prüfprotokoll</a>
      </div>
      ${u.haengend ? `<div class="box"><span class="lab">Braucht Aufmerksamkeit</span><p>${u.haengend} Termin${u.haengend === 1 ? "" : "e"} hängen oder brauchen einen zweiten Blick. Die Person sieht das in ihrer App.</p></div>` : ""}
      <span class="lab">Je Baustein</span>
      <div class="liste">${
        u.agenten
          .map(
            (a) =>
              `<div class="zeile"><i>${esc(a.agent)}</i><div><b>${a.laeufe} Läufe${a.fehler ? ` · ${a.fehler} mit Fehler` : ""}</b><small>${eur(a.kosten_eur)} · Dauer typisch ${sek(a.p50_ms)}, langsam ${sek(a.p90_ms)}</small></div></div>`,
          )
          .join("") || `<p class="fein">Noch keine Läufe in diesem Zeitraum.</p>`
      }</div>
      ${
        u.fehlercodes.length
          ? `<span class="lab">Fehlercodes</span><div class="liste">${u.fehlercodes.map((f) => `<div class="zeile"><i>${f.anzahl}×</i><div><b>${esc(f.code)}</b></div></div>`).join("")}</div>`
          : ""
      }`;
  },

  async datenschutz() {
    zeigeNav("#datenschutz");
    const [personen, fr] = await Promise.all([api("/api/admin/personen"), api("/api/einstellungen/fristen")]);
    const ROLLEN_TXT = {
      verkaeufer: "Verkauf",
      innendienst: "Innendienst",
      filiale: "Niederlassung",
      key_account: "Key Account",
      spezialist: "Spezialist",
      fuehrung: "Führung",
      vertriebsleitung: "Leitung",
      geschaeftsfuehrung: "GF",
      abteilung: "Abteilung",
      admin: "Admin",
      datenschutz: "Datenschutz",
    };
    app.innerHTML = `
      <div class="top"><span class="lab">Datenschutz</span><a class="mehr" href="#protokoll">Prüfprotokoll →</a></div>
      <h1>Personen und Löschung</h1>
      <p class="fein">Löschen entfernt die Termine der Person mit Transkript, Bericht, Erkenntnissen und Zusagen, dazu Feld, Vereinbarungen, Tagebuch und Freigaben. Kunden bleiben beim Unternehmen. Die Person bleibt als „Gelöschte Person“ stehen, damit das Prüfprotokoll stimmt. Das lässt sich nicht rückgängig machen.</p>
      <form class="box" id="fristen"><span class="lab">Löschfristen</span>
        <p class="fein">Diktat-Texte und ganze Termine werden nach diesen Fristen automatisch gelöscht. Jeder Lauf steht im Prüfprotokoll.</p>
        <label class="lab">Diktat-Texte nach Tagen (30–730)</label><input class="eingabe" name="t" type="number" min="30" max="730" value="${fr.transkript_tage}">
        <label class="lab">Termine mit Bericht nach Monaten (12–120)</label><input class="eingabe" name="m" type="number" min="12" max="120" value="${fr.termine_monate}">
        <button class="knopf dunkel">Fristen speichern</button><p class="fein" aria-live="polite"></p></form>
      <div class="liste">${personen
        .map(
          (
            p,
          ) => `<div class="zeile"><i>${esc(ROLLEN_TXT[p.rolle] || p.rolle)}</i><div><b>${esc(p.name)}</b><small>${esc(p.team || "ohne Team")}${p.aktiv ? "" : " · gelöscht oder inaktiv"}</small>
            ${p.aktiv ? `<details><summary>Löschen …</summary><form class="loeschen" data-id="${esc(p.id)}"><label class="lab">Grund</label><input class="eingabe" name="grund" placeholder="Antrag nach Art. 17 vom …" required minlength="5"><label class="lab">Zur Bestätigung den Namen eintippen</label><input class="eingabe" name="name" placeholder="${esc(p.name)}" required><button class="knopf dunkel">Endgültig löschen</button><p class="fein" aria-live="polite"></p></form></details>` : ""}</div></div>`,
        )
        .join("")}</div>`;
    app.querySelector("#fristen").addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = new FormData(e.target);
      const info = e.target.querySelector("p[aria-live]");
      try {
        const r = await api("/api/einstellungen/fristen", {
          method: "POST",
          body: JSON.stringify({ transkript_tage: Number(d.get("t")), termine_monate: Number(d.get("m")) }),
        });
        info.textContent = `Gespeichert: Diktat-Texte ${r.transkript_tage} Tage, Termine ${r.termine_monate} Monate.`;
      } catch (err) {
        info.textContent = err.message || "Das hat nicht geklappt.";
      }
    });
    app.querySelectorAll("form.loeschen").forEach((f) =>
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const d = new FormData(f);
        const info = f.querySelector("p");
        try {
          const r = await api(`/api/admin/personen/${f.dataset.id}/loeschen`, {
            method: "POST",
            body: JSON.stringify({ grund: d.get("grund"), name: d.get("name") }),
          });
          info.textContent = `Gelöscht: ${r.geloescht.termine ?? 0} Termine, ${r.geloescht.zusagen ?? 0} Zusagen. Steht im Prüfprotokoll.`;
          setTimeout(() => SEITEN.datenschutz(), 1800);
        } catch (err) {
          info.textContent = err.message || "Das hat nicht geklappt.";
        }
      }),
    );
  },

  async einsichten() {
    zeigeNav("#feld");
    const { einsichten } = await api("/api/einsichten");
    const WAS = { view_kpis: "Kennzahlen angesehen", view_field_values: "Feldwert angesehen" };
    app.innerHTML = `
      <div class="top"><button class="zurueck" data-go="#feld" aria-label="Zurück">←</button><span class="lab">Wer hat was gesehen</span></div>
      <h1>Einsichten</h1>
      <div class="liste">${einsichten.map((e) => `<div class="zeile"><i>${datum(e.wann)}</i><div><b>${esc(e.wer)}</b><small>${esc(WAS[e.was] || e.was)}</small></div></div>`).join("") || `<p class="fein">Noch niemand hat deine Werte angesehen.</p>`}</div>
      <p class="fein">Diktate und Zitate sieht über die Auswertungen niemand. Deine Führungskraft sieht deine Berichte wie bisher.</p>
      <a class="knopf leer" href="/api/ich/auskunft" download>Meine Daten herunterladen</a>
      <p class="fein">Alles, was der Companion zu dir als Person gespeichert hat, als Datei (Auskunft nach Art. 15 DSGVO). Löschen lässt du über den Datenschutz deines Unternehmens.</p>`;
  },
};
