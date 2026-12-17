import {
  pushSchalter,
  FUEHRUNG,
  LOOKS,
  MODULE,
  ROLLE,
  SEITEN,
  WARTE,
  api,
  app,
  bindeImpuls,
  datum,
  datumLang,
  demoResetKnopf,
  esc,
  fehlerBox,
  feldProzent,
  impulsKarte,
  kuerzel,
  nav,
  sendeWartende,
  setzeLook,
  setzeModule,
  setzeRolle,
  status,
  testHinweis,
  zeigeNav,
} from "../kern.js?v=202612170841";

// Gründe aus /api/entra/rueckkehr (#anmelden/<grund>), in einfachen Worten
const ANMELDE_FEHLER = {
  abgebrochen: "Die Anmeldung wurde abgebrochen.",
  abgelaufen: "Das hat zu lange gedauert. Bitte noch einmal.",
  fehler: "Microsoft hat die Anmeldung nicht bestätigt. Bitte noch einmal.",
  nicht_erreichbar: "Microsoft ist gerade nicht erreichbar. Bitte gleich noch einmal.",
  kein_mandant: "Deine Firma ist hier noch nicht eingerichtet. Bitte melde dich bei deinem Admin.",
  keine_gruppe: "Du bist noch keiner Rolle zugeordnet. Dein Admin legt das über eine Gruppe fest.",
  mehrdeutig: "Du bist in mehreren Rollen-Gruppen. Dein Admin muss eine davon wählen.",
};

// Demo-Personen nach Gruppe (z. B. zwei Demo-Welten), Reihenfolge wie geliefert; ohne Gruppe eine Liste
function gruppen(nutzer) {
  const m = new Map();
  for (const n of nutzer) {
    const g = n.gruppe || "";
    if (!m.has(g)) m.set(g, []);
    m.get(g).push(n);
  }
  return [...m.entries()];
}

export default {
  async anmelden(grund = "") {
    nav.hidden = true;
    document.body.classList.add("voll");
    const [nutzer, zugang] = await Promise.all([api("/api/demo-benutzer"), api("/api/zugang")]);
    app.innerHTML = `
      <div class="voll-seite foto">
        <span class="lab">Companion</span>
        <div class="luft"></div>
        <span class="lab">Saison Q${Math.floor(new Date().getMonth() / 3) + 1} · Los geht’s</span>
        <h1>Erzähl einfach.</h1>
        <p>Nach jedem Termin eine Minute sprechen. Bericht, Kundengedächtnis und dein Training passieren hier.</p>
        ${grund && ANMELDE_FEHLER[grund] ? `<div class="fehler"><b>Anmeldung hat nicht geklappt.</b> ${esc(ANMELDE_FEHLER[grund])}</div>` : ""}
        ${zugang.entra ? `<a class="knopf blau" href="/api/entra/start">Mit Microsoft anmelden</a>` : ""}
        ${zugang.code_noetig ? `<label class="lab" for="code">Zugangscode</label><input id="code" class="eingabe" inputmode="text" autocomplete="one-time-code" autocapitalize="off" placeholder="Code aus der Einladung">` : ""}
        ${zugang.demo ? `<span class="lab">Als wer willst du die Demo sehen?</span>` : ""}
        ${gruppen(nutzer)
          .map(
            ([g, liste]) =>
              `${g ? `<span class="lab anmelde-gruppe">${esc(g)}</span>` : ""}<div class="liste anmelden">${liste
                .map(
                  (n) =>
                    `<button class="eintrag" data-nutzer="${esc(n.id)}"><div><b>${esc(n.name)}</b><small>${esc(n.rolle)}</small></div><span class="marke b">Los</span></button>`,
                )
                .join("")}</div>`,
          )
          .join("")}
        <p class="fein">Daten bleiben in der EU. Gesundheit, Privates und Politik werden nie gespeichert.${zugang.demo ? " Demo mit erfundenen Daten." : ""}</p>
        <span class="lab" style="margin-top:18px;display:block">Aussehen</span>
        <div class="looks">${LOOKS.map(([k, t, f]) => `<button data-look="${k}" class="${(document.documentElement.dataset.look || "konzept") === k ? "an" : ""}"><i style="background:${f}"></i>${t}</button>`).join("")}</div>
      </div>`;
    app.querySelectorAll("[data-look]").forEach((b) =>
      b.addEventListener("click", () => {
        setzeLook(b.dataset.look);
        try {
          localStorage.setItem("look", b.dataset.look);
        } catch {
          /* ohne Speicher gilt die Wahl bis zum Neuladen */
        }
        app.querySelectorAll("[data-look]").forEach((x) => x.classList.toggle("an", x === b));
      }),
    );
    app.querySelectorAll("[data-nutzer]").forEach((b) =>
      b.addEventListener("click", async () => {
        const code = app.querySelector("#code")?.value.trim();
        try {
          await api("/api/login", {
            method: "POST",
            body: JSON.stringify({ benutzer: b.dataset.nutzer, ...(code ? { code } : {}) }),
          });
        } catch (err) {
          app.querySelector(".fehler")?.remove();
          b.closest(".liste").insertAdjacentHTML("beforebegin", fehlerBox(err));
          return;
        }
        let gesehen = false;
        try {
          gesehen = localStorage.getItem("companion-regeln") === "1";
        } catch {
          gesehen = false;
        }
        location.hash = gesehen ? "#heute" : "#regeln";
      }),
    );
  },

  async regeln() {
    nav.hidden = true;
    const ich = await api("/api/ich");
    const fk = FUEHRUNG.includes(ich.rolle);
    app.innerHTML = `
      <div class="top"><span class="lab">Bevor du startest</span><span class="av">${esc(kuerzel(ich.name))}</span></div>
      <h1>Klare Regeln, vorher.</h1>
      <div class="liste">
        <div class="zeile"><i>Du</i><div><b>alles: deine Berichte, dein Feld, deine Notizen</b></div></div>
        <div class="zeile"><i>Führungs&shy;kraft</i><div><b>deine Berichte, Kennzahlen und dein Feld</b><small>Belege fürs 1:1 nur, wenn du sie freigibst</small></div></div>
        <div class="zeile"><i>Vertriebs&shy;leitung</i><div><b>deine Kennzahlen, keine Rohtexte</b></div></div>
        <div class="zeile"><i style="color:var(--bl)">Nur du</i><div><b>Coach-Gespräche und private Notizen</b></div></div>
        <div class="zeile"><i>Niemand</i><div><b>Personalabteilung, automatische Entscheidungen</b></div></div>
      </div>
      <p class="fein">Ranglisten in deiner Firma: nur Aktivität (Berichte, Zusagen). Jede Einsicht in deine Werte siehst du selbst.</p>
      <div class="luft" style="min-height:24px"></div>
      <button class="knopf dunkel" id="weiter">Verstanden, weiter</button>`;
    app.querySelector("#weiter").addEventListener("click", async () => {
      try {
        await api("/api/ich/einweisung", { method: "POST", body: "{}" });
      } catch (err) {
        app.querySelector(".fehler")?.remove();
        app.querySelector("#weiter").insertAdjacentHTML("beforebegin", fehlerBox(err));
        return;
      }
      try {
        localStorage.setItem("companion-regeln", "1");
      } catch {
        /* ohne Speicher geht es auch */
      }
      location.hash = fk
        ? "#team"
        : ich.rolle === "filiale"
          ? "#theke"
          : ich.rolle === "geschaeftsfuehrung"
            ? "#markt"
            : "#heute";
    });
  },

  async abmelden() {
    await api("/api/logout", { method: "POST" });
    location.hash = "#anmelden";
  },

  async heute() {
    const [ich, h, feldAntwort] = await Promise.all([
      api("/api/ich"),
      api("/api/heute"),
      api("/api/feld").catch(() => ({ feld: null })),
    ]);
    setzeRolle(ich.rolle);
    setzeModule(ich.module || []);
    if (FUEHRUNG.includes(ROLLE)) {
      location.hash = "#team";
      return;
    }
    if (ROLLE === "filiale") {
      location.hash = "#theke";
      return;
    }
    if (ROLLE === "geschaeftsfuehrung") {
      location.hash = MODULE.includes("strategie")
        ? "#zentrale"
        : MODULE.includes("marktbild")
          ? "#markt"
          : "#wirkung";
      return;
    }
    if (ROLLE === "abteilung") {
      location.hash = "#signale";
      return;
    }
    if (ROLLE === "datenschutz" || ROLLE === "admin") {
      location.hash = ROLLE === "admin" ? "#personen" : "#datenschutz";
      return;
    }
    zeigeNav("#heute");
    const f = feldAntwort.feld;
    const q = f ? f.quartal.split("-")[1] : "Q" + (Math.floor(new Date().getMonth() / 3) + 1);
    const pz = f ? feldProzent(f) : null;
    const n = h.naechster;
    app.innerHTML = `
      <div class="top"><span class="lab">Heute · ${esc(new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }))}</span><a class="av av-link" href="#abmelden" title="Abmelden" aria-label="Abmelden">${esc(kuerzel(ich.name))}</a></div>
      <div class="saison">
        <span class="lab">Saison ${esc(q)}${f ? ` · Woche ${f.woche} von 13` : ""}</span>
        ${
          f
            ? `<div class="wert"><em>${pz === null ? "–" : pz}</em><span>Prozent<br>Ziel 70</span></div>
               <h2>Fokus: ${esc(f.name)}</h2>
               <div class="segmente">${Array.from({ length: 13 }, (_, i) => `<i class="${i < f.woche ? "an" : ""}"></i>`).join("")}</div>`
            : `<h2>Noch kein Fokus</h2><p class="fein">Den legst du mit deiner Führungskraft im 1:1 fest.</p>`
        }
      </div>
      <div class="kacheln">
        <div><span class="lab">Zusagen</span><em>${h.zusagen_offen}</em><span class="fein">${h.zusagen_heute ? `${h.zusagen_heute} heute fällig` : "offen"}</span></div>
        <div id="platz-kachel"><span class="lab">Berichte</span><em id="platz">${h.berichte_4w}</em><span class="fein" id="platz-fein">letzte 4 Wochen</span></div>
      </div>
      ${
        n
          ? `<button class="eintrag naechster" data-kunde="${esc(n.kunde_id)}"><div><span class="lab">Nächster Schritt · ${esc(datumLang(n.faellig))}</span><h2>${esc(n.kunde)}</h2><small>${esc(n.was)}${f && /entscheid/i.test(f.name) && n.entscheider_offen ? ". Frag, wer außer deinem Gesprächspartner mitentscheidet." : ""}</small></div></button>`
          : ""
      }
      <button class="knopf blau" id="neu">Termin erzählen ●</button>
      <div id="wartend"></div>
      <div id="leiser"></div>
      <div id="hinweise"></div>
      <div id="push"></div>
      <div id="impuls-heute"></div>`;
    app.querySelector("#neu").addEventListener("click", () => (location.hash = "#termin"));
    app
      .querySelectorAll("[data-kunde]")
      .forEach((b) => b.addEventListener("click", () => (location.hash = `#vorbereiten/${b.dataset.kunde}`)));
    api("/api/rang")
      .then(({ rang }) => {
        // Eigener Platz nur, wenn der Mandant es einschaltet (Standard aus)
        if (rang && app.querySelector("#platz")) {
          app.querySelector("#platz-kachel .lab").textContent = "Dein Platz";
          app.querySelector("#platz").innerHTML = `${rang.platz}<small>/${rang.von}</small>`;
        }
      })
      .catch(() => {});
    // Diktate, die ohne Netz auf dem Handy warten
    WARTE.alle()
      .then((w) => {
        const box = app.querySelector("#wartend");
        if (!box || !w.length) return;
        box.innerHTML = `<div class="box kante"><span class="lab">Wartet auf Netz</span><p>${w.length === 1 ? "Ein Diktat liegt" : `${w.length} Diktate liegen`} sicher auf deinem Handy und gehen raus, sobald du Netz hast.</p><button class="knopf blau" id="jetzt-senden">Jetzt senden</button></div>`;
        box.querySelector("#jetzt-senden").addEventListener("click", () => sendeWartende());
      })
      .catch(() => {});
    // Heute wichtig (R6): Kunden mit Grund, Antippen öffnet die Kundenkarte vor dem Termin
    api("/api/kunden?heute=1")
      .then((kunden) => {
        const box = app.querySelector("#leiser");
        if (!box || !kunden.length) return;
        box.innerHTML = `<span class="lab">Heute wichtig · Kundenkarte vor dem Termin</span><div class="liste">${kunden
          .slice(0, 5)
          .map(
            (k) =>
              `<button class="eintrag" data-leiser="${esc(k.id)}"><div><b>${esc(k.name)}</b><small><span class="grund">${esc([k.heute_grund, ...(k.achtung?.stufe === "achtung" ? k.achtung.gruende : [])].filter((x, i, a) => x && a.indexOf(x) === i).join(" · "))}</span></small></div><span class="marke b">Karte</span></button>`,
          )
          .join("")}</div>`;
        box
          .querySelectorAll("[data-leiser]")
          .forEach((b) =>
            b.addEventListener("click", () => (location.hash = `#vorbereiten/${b.dataset.leiser}`)),
          );
      })
      .catch(() => {});
    pushSchalter(app.querySelector("#push")).catch(() => {});
    api("/api/hinweise")
      .then(({ hinweise }) => {
        const box = app.querySelector("#hinweise");
        if (box && hinweise.length)
          box.innerHTML = `<span class="lab">Hinweise an dich</span><div class="liste">${hinweise
            .slice(0, 4)
            .map(
              (x) =>
                `<div class="hinweis" data-h="${esc(x.id)}"><button class="eintrag" data-kunde="${esc(x.kunde_id || "")}"><div><b>${esc(x.kunde || "Kunde")}</b><small>${esc(x.grund)} · ${datum(x.datum)}${x.status === "angenommen" ? " · übernommen" : ""}${x.an_team ? ` · an ${esc(x.an_team)}` : ""}${x.ueberfaellig ? ` · <span class="ueberf">Antwort war bis ${esc(x.faellig)} fällig</span>` : x.faellig && x.status === "neu" ? ` · bis ${esc(x.faellig)}` : ""}</small></div><span class="marke ${x.dringlichkeit === "hoch" ? "b" : "m"}">${x.dringlichkeit === "hoch" ? "Wichtig" : "Hinweis"}</span></button><div class="chips">${(x.status === "angenommen" ? ["Termin vereinbart", "Angebot geschickt", "Kein Bedarf", "Erledigt"] : ["Übernehme ich", "Termine frei", "Erledigt"]).map((r) => `<button data-rm="${r}">${r}</button>`).join("")}</div><form class="termine-frei" hidden><input class="eingabe" name="zusatz" maxlength="80" placeholder="Frei am 12.03. oder 19.03." required minlength="5"><button class="knopf dunkel">Dem Verkäufer schicken</button></form></div>`,
            )
            .join("")}</div>`;
        box
          ?.querySelectorAll("[data-kunde]")
          .forEach((b) =>
            b.addEventListener("click", () => (location.hash = `#vorbereiten/${b.dataset.kunde}`)),
          );
        box?.querySelectorAll("[data-rm]").forEach((b) =>
          b.addEventListener("click", async () => {
            const h = b.closest("[data-h]");
            // „Termine frei“ (R6): freie Termine stehen danach auf der Kundenkarte des Verkäufers
            if (b.dataset.rm === "Termine frei") {
              const f = h.querySelector(".termine-frei");
              f.hidden = false;
              f.querySelector("input").focus();
              f.onsubmit = async (e) => {
                e.preventDefault();
                await api(`/api/hinweise/${h.dataset.h}`, {
                  method: "POST",
                  body: JSON.stringify({
                    rueckmeldung: "Termine frei",
                    zusatz: new FormData(f).get("zusatz"),
                  }),
                });
                SEITEN.heute();
              };
              return;
            }
            await api(`/api/hinweise/${h.dataset.h}`, {
              method: "POST",
              body: JSON.stringify({ rueckmeldung: b.dataset.rm }),
            });
            SEITEN.heute();
          }),
        );
      })
      .catch(() => {});
    api("/api/impuls")
      .then(({ impuls }) => {
        const box = app.querySelector("#impuls-heute");
        if (box && impuls) {
          box.innerHTML = impulsKarte(impuls);
          bindeImpuls(() => SEITEN.heute());
        }
      })
      .catch(() => {});
    demoResetKnopf();
    app.insertAdjacentHTML("beforeend", testHinweis(await status()));
  },
};
