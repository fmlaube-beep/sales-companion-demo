// Klick-Demo: Auswertung eines Diktats direkt im Browser, ohne Server und ohne Sprachmodell.
// Beispieldiktate: ausgearbeitete Berichte, jede Aussage mit wörtlichem Zitat aus genau diesem Diktat.
// Eigener Text: einfache Regeln. Zitate sind immer Sätze aus dem getippten Text, Rückfragen zielen auf Lücken.
(function () {
  "use strict";

  // ---------- Hilfen ----------
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[„“”"»«.,;:!?()\-–]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const belegt = (zitat, text) => norm(text).includes(norm(zitat));
  let zaehler = 0;
  const nid = (p) => `${p}-${Date.now().toString(36)}-${(zaehler++).toString(36)}`;
  const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const TAGE = ["sonntag", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag"];

  /** Datum aus einem Satz („bis Freitag“, „am Montag“, „morgen“, „nächste Woche“, „im Januar“). */
  function datumAus(satz, heute = new Date()) {
    const s = satz.toLowerCase();
    const h = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate());
    const plus = (n) => {
      const x = new Date(h);
      x.setDate(x.getDate() + n);
      return x;
    };
    if (/\bübermorgen\b/.test(s)) return iso(plus(2));
    if (/\bmorgen\b/.test(s)) return iso(plus(1));
    const tag = s.match(/\b(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/);
    if (tag) {
      let n = (TAGE.indexOf(tag[1]) - h.getDay() + 7) % 7 || 7;
      if (/\bnächste[nr]?\b/.test(s) && n < 7) n += 7;
      return iso(plus(n));
    }
    if (/\bnächste woche\b/.test(s)) return iso(plus(7));
    if (/\bübernächste woche\b|in zwei wochen/.test(s)) return iso(plus(14));
    const MON = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
    const mo = s.match(/\b(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)\w*/);
    if (mo) {
      const m = MON.findIndex((x) => mo[0].startsWith(x));
      const zweite = /zweite[nr]? \w*woche/.test(s) ? 8 : 1;
      return iso(new Date(h.getFullYear() + (m < h.getMonth() ? 1 : 0), m, zweite));
    }
    return null;
  }

  // ---------- Erzählen lernen: acht Bausteine (gleiche Regeln wie in der App, packages/agents/src/bausteine.ts) ----------
  const TITEL = {
    beteiligte: "Beteiligte",
    verlauf: "Verlauf",
    woertliches: "Wörtliches",
    stimmung: "Stimmung",
    ueberraschung: "Überraschung",
    einwaende: "Einwände",
    einschaetzung: "Einschätzung",
    naechster_schritt: "Nächster Schritt",
  };
  const BFRAGE = {
    stimmung: "Wie war die Stimmung, und wann kippte sie?",
    einwaende: "Woran hakte es, und was wollte der Kunde wissen?",
    woertliches: "Weißt du noch einen Satz des Kunden, so wie er ihn gesagt hat?",
    ueberraschung: "Was hat dich überrascht?",
    naechster_schritt: "Was ist der nächste Schritt, und hat der Kunde zugesagt?",
    beteiligte: "Wer war dabei, in welcher Rolle?",
    einschaetzung: "Was glaubst du, wie es ausgeht?",
    verlauf: "Wie lief das Gespräch ab, was kam zuerst?",
  };
  const RANG = ["stimmung", "einwaende", "woertliches", "ueberraschung", "naechster_schritt", "beteiligte", "einschaetzung", "verlauf"];
  const ROLLE = /(?<!\p{L})(herrn?|frau|inhaber\p{L}*|meister|\p{L}*leiter\p{L}*|einkauf|chef\p{L}*|geschäftsführ\p{L}*|monteur\p{L}*|vorarbeiter|kollege)(?!\p{L})/iu;
  const ABLAUF = /(?<!\p{L})(am anfang|zuerst|erst|dann|danach|als ich|zum schluss|am ende|später|anschließend)(?!\p{L})/giu;
  const ZITAT = /[„"“»][^„"“”»«]{6,}[“"”«]|\b(gesagt|meinte|sagte|fragte)\s*:/i;
  const STIMMUNG = /(?<!\p{L})(stimmung|aufgetaut|skeptisch|begeistert|genervt|verärgert|sauer|abwartend|kühl|entspannt|angespannt|freundlich|gereizt)(?!\p{L})/iu;
  const UEBERRASCHUNG = /(?<!\p{L})(überrasch\p{L}*|unerwartet\p{L}*|hätte ich nicht gedacht|wusste ich nicht|neu war)(?!\p{L})/iu;
  const EINWAND = /(?<!\p{L})(einwand|einwände|zu teuer|billiger|günstiger|preis\p{L}*|bedenken|wollte wissen|hat gefragt|gefragt, ob|hakt\p{L}*|mühsam|ärger)(?!\p{L})/iu;
  const EINSCHAETZUNG = /(?<!\p{L})(ich glaube|ich denke|mein eindruck|vermutlich|wahrscheinlich|ich schätze)(?!\p{L})/iu;

  function bausteine(t, b) {
    const saetze = (t.match(/[^.!?]+[.!?]?/g) || []).filter((s) => s.trim().split(/\s+/).length >= 3).length;
    const da = {
      beteiligte: ROLLE.test(t),
      verlauf: saetze >= 5 && (t.match(ABLAUF) || []).length >= 1,
      woertliches: ZITAT.test(t),
      stimmung: Boolean(b.bericht.stimmung) || STIMMUNG.test(t),
      ueberraschung: UEBERRASCHUNG.test(t),
      einwaende: EINWAND.test(t) || b.erkenntnisse.some((e) => e.thema === "wettbewerb"),
      einschaetzung: EINSCHAETZUNG.test(t) || b.erkenntnisse.some((e) => e.typ === "HYPOTHESE"),
      naechster_schritt: b.zusagen.length > 0,
    };
    const liste = Object.keys(TITEL).map((key) => ({ key, titel: TITEL[key], da: da[key] }));
    const fehlt = RANG.find((k) => !da[k]);
    return { bausteine: liste, anzahl: liste.filter((x) => x.da).length, frage: fehlt ? { key: fehlt, text: BFRAGE[fehlt] } : null };
  }

  const frage = (luecke, frageText, grund, optionen) => ({
    id: nid("f"),
    luecke,
    frage: frageText,
    grund,
    optionen,
    antwort: null,
    uebersprungen: false,
    bewertung: null,
  });

  // ---------- Ausgearbeitete Berichte zu den sechs Beispieldiktaten ----------
  // Feld „datum“ einer Zusage: Ausdruck, aus dem das Fälligkeitsdatum ab heute berechnet wird.
  const BEISPIEL = {
    lindner: {
      zusammenfassung: "Akku-Maschinen für zwei Trupps und Arbeitsschutz. Angebot bis Freitag, der Senior entscheidet ab 10.000 €.",
      stimmung: ["gut", "Stimmung war gut"],
      e: [
        ["FAKT", "entscheider", "Senior entscheidet alles über 10.000 €", "Der Senior entscheidet alles über zehntausend Euro"],
        ["FAKT", "bedarf", "Akku-Maschinen für zwei Trupps, Arbeitsschutz fürs ganze Team", "Sie brauchen Akku-Maschinen für zwei Trupps und Arbeitsschutz für das ganze Team"],
        ["FAKT", "bedarf", "Alte Akkus halten keinen ganzen Tag auf der Baustelle", "Die alten Akkus halten keinen ganzen Tag"],
        ["HYPOTHESE", "budget", "Büro schaut beim Budget vermutlich mit", "Ich glaube, die Frau im Büro schaut beim Budget auch noch drauf"],
        ["SIGNAL", "beziehung", "Ein Akku für alle Maschinen hat überzeugt", "Herr Lindner war richtig offen, als ich gezeigt habe, dass ein Akku in alle Maschinen passt"],
      ],
      z: [["Angebot Akku-Maschinen und Arbeitsschutz", "Ich schicke ihm bis Freitag ein Angebot für die Akku-Maschinen und den Arbeitsschutz", "bis Freitag"]],
      f: () => [
        frage(
          "entscheider",
          "Schaut die Frau im Büro beim Budget wirklich mit?",
          "Du hast es nur vermutet („Ich glaube …“). Wer mitentscheidet, sollte vor dem Angebot klar sein.",
          ["Ja, sie gibt frei", "Sie prüft nur Zahlen", "Nein", "Weiß ich noch nicht"],
        ),
        frage(
          "wettbewerb",
          "Hat Herr Lindner schon ein anderes Angebot für Akku-Maschinen?",
          "Zum Wettbewerb steht nichts im Diktat. Das ändert, wie du das Angebot am Freitag aufbaust.",
          ["Ja, liegt vor", "Holt noch eins ein", "Nein, nur wir", "Nicht gefragt"],
        ),
      ],
      weiter: [],
    },
    bauer: {
      zusammenfassung: "Regalsystem für C-Teile mit Nachfüllplan, Budget rund 15.000 € in Q1. Entscheidung nach der Messe, Angebot bis Freitag.",
      stimmung: ["abwartend", "Am Anfang war die Stimmung eher abwartend"],
      e: [
        ["FAKT", "bedarf", "Regalsystem für C-Teile mit Nachfüllplan für drei Servicefahrzeuge", "Sie brauchen ein Regalsystem für C-Teile mit Nachfüllplan für die drei Servicefahrzeuge"],
        ["FAKT", "budget", "Budget für Q1 freigegeben, etwa 15.000 €", "Das Budget ist für das erste Quartal freigegeben, etwa fünfzehntausend Euro"],
        ["FAKT", "zeitplan", "Entscheidung erst nach der Messe", "Entscheiden wollen sie erst nach der Messe"],
        ["FAKT", "wettbewerb", "Wettbewerber ist billiger, Name unbekannt", "Ein Wettbewerber hat auch angeboten und ist billiger, welcher das ist, weiß ich nicht"],
        ["SIGNAL", "bedarf", "Weniger Lieferanten wiegt schwerer als der Preis", "Der Ärger mit drei Lieferanten wiegt für sie schwerer als ein paar Prozent"],
        ["FAKT", "bedarf", "Monteure müssen das System annehmen, sonst Baumarkt", "Die Monteure müssen das System auch annehmen, sonst kaufen sie weiter im Baumarkt"],
        ["HYPOTHESE", "entscheider", "Einkauf entscheidet vermutlich mit, nicht gefragt", "Ich glaube, der Einkauf entscheidet am Ende mit, das hab ich nicht gefragt"],
      ],
      z: [["Angebot Regalsystem C-Teile", "Ich schicke bis Freitag ein Angebot", "bis Freitag"]],
      f: () => [
        frage(
          "entscheider",
          "Wer im Einkauf schaut sich das Angebot an?",
          "Du hast es vermutet und sagst selbst, dass du nicht gefragt hast. Vor der Messe noch klären.",
          ["Einkaufsleitung", "Sachbearbeiter Einkauf", "Geschäftsführung", "Weiß ich noch nicht"],
        ),
        frage(
          "wettbewerb",
          "Wie viel billiger ist der Wettbewerber ungefähr?",
          "Du weißt, dass er billiger ist, aber nicht wie viel. Für Frau Reinke zählt der Aufwand mehr als der Preis.",
          ["Unter 5 %", "5–10 %", "Über 10 %", "Weiß ich nicht"],
        ),
      ],
      weiter: [],
    },
    bauer2: {
      zusammenfassung: "Budget steigt auf 20.000 €, der Einkauf entscheidet mit. Angebot mit Fahrzeugeinrichtung bis Freitag.",
      stimmung: null,
      e: [
        ["FAKT", "budget", "Budget jetzt 20.000 € (vorher etwa 15.000 €)", "Das Budget liegt jetzt bei zwanzigtausend Euro, hat sie gesagt"],
        ["FAKT", "entscheider", "Einkauf entscheidet mit, direkt gefragt", "Der Einkauf entscheidet am Ende mit, das hab ich direkt gefragt"],
        ["FAKT", "bedarf", "Weiter Regalsystem für C-Teile mit Nachfüllplan", "Sie brauchen weiter ein Regalsystem für C-Teile mit Nachfüllplan für die drei Servicefahrzeuge"],
      ],
      z: [["Angebot mit Fahrzeugeinrichtung", "Ich schicke ihr bis Freitag das Angebot mit der Fahrzeugeinrichtung", "bis Freitag"]],
      f: () => [
        frage(
          "widerspruch",
          "Beim letzten Mal waren es 15.000 €. Woher kommen die 5.000 € mehr?",
          "Im Kundengedächtnis steht ein anderes Budget. Ich übernehme den neuen Wert erst, wenn du ihn bestätigst.",
          ["Fahrzeugeinrichtung dazu", "Neues Jahresbudget", "Mehr Fahrzeuge", "Weiß ich nicht"],
        ),
      ],
      weiter: [],
    },
    kraus: {
      zusammenfassung: "Reklamation Arbeitsschuhe, zum zweiten Mal falsche Größen. Kunde verärgert, richtige Größen kommen am Montag.",
      stimmung: ["verärgert", "Herr Kraus war ziemlich verärgert"],
      e: [
        ["FAKT", "reklamation", "Zum zweiten Mal falsche Schuhgrößen geliefert", "zum zweiten Mal kamen die falschen Größen"],
        ["FAKT", "beziehung", "Tausch läuft, aber Vertrauen ist weg", "Der Innendienst hat den Tausch schon angestoßen, aber er hat das Vertrauen verloren"],
        ["FAKT", "wettbewerb", "Anderer Anbieter bietet Schuhe günstiger an", "Ein anderer Anbieter hat ihm Schuhe günstiger angeboten, hat er gesagt"],
        ["OFFEN", "entscheider", "Wer über Arbeitsschutz entscheidet, ist offen", "Wer bei ihm sonst über den Arbeitsschutz entscheidet, habe ich nicht gefragt"],
      ],
      z: [["Richtige Größen vorbeibringen", "Ich habe ihm zugesagt, dass ich die richtigen Größen am Montag vorbeibringe", "am Montag"]],
      f: () => [
        frage(
          "wettbewerb",
          "Wie ernst ist das günstigere Angebot?",
          "Verärgerter Kunde plus günstigeres Angebot: Hier droht der Kunde abzuwandern.",
          ["Will wechseln", "Droht nur", "Noch offen", "Weiß ich nicht"],
        ),
        frage(
          "entscheider",
          "Wen fragst du am Montag, wer über Arbeitsschutz entscheidet?",
          "Du sagst selbst, dass du es nicht gefragt hast. Montag ist die nächste Gelegenheit.",
          ["Herrn Kraus", "Meister / Vorarbeiter", "Büro", "Frag ich nicht"],
        ),
      ],
      weiter: ["Qualitätssicherung (Reklamation)", "Produktmanagement Arbeitsschutz"],
    },
    huber: {
      zusammenfassung: "Regal für Beschläge und Schrauben. Frau Brandl gibt ab 5.000 € frei, Wettbewerber 12 % günstiger. Nächster Kontakt in der zweiten Januarwoche.",
      stimmung: ["abwartend, dann besser", "Am Anfang war die Stimmung eher abwartend"],
      e: [
        ["FAKT", "entscheider", "Frau Brandl (Einkauf) gibt alles über 5.000 € frei", "Frau Brandl gibt alles über fünftausend Euro frei, darunter bestellt die Werkstatt selbst"],
        ["FAKT", "bedarf", "Regal für Beschläge und Schrauben, Monteure kaufen im Baumarkt nach", "Sie brauchen ein Regal für Beschläge und Schrauben, weil die Monteure zu oft im Baumarkt nachkaufen"],
        ["FAKT", "wettbewerb", "Wettbewerber war im Oktober da, 12 % günstiger", "Ein Wettbewerber war im Oktober da und ist zwölf Prozent günstiger, hat Frau Brandl gesagt"],
        ["SIGNAL", "beziehung", "Sofortige Verfügbarkeit in der Niederlassung hat gezogen", "Als ich erklärt habe, dass alles sofort in der Niederlassung verfügbar ist, wurde es besser"],
      ],
      z: [["Bei Herrn Huber melden", "ich melde mich in der zweiten Januarwoche", "zweiten Januarwoche"]],
      f: () => [
        frage(
          "naechster_schritt",
          "Was bringst du im Januar mit?",
          "Ein Termin ist vereinbart, aber nicht, womit du kommst. Gegen 12 % braucht es mehr als einen Anruf.",
          ["Angebot mit Regalplan", "Muster / Vorführung", "Nur Anruf", "Noch offen"],
        ),
      ],
      weiter: [],
    },
    netzsued: {
      zusammenfassung: "Standort Regensburg: Regal-Nachfüllung zum dritten Mal ausgefallen. Lagerleiter verärgert, Rahmenvertrag in Gefahr. Feste Tour bis Freitag.",
      stimmung: ["verärgert", "Er war richtig verärgert"],
      e: [
        ["FAKT", "lieferung", "Nachfüllung zum dritten Mal ausgefallen, Monteuren fehlen Schrauben", "Die Regal-Nachfüllung ist jetzt zum dritten Mal ausgefallen, im Lager fehlen den Monteuren die Schrauben"],
        ["FAKT", "beziehung", "Problem nur in Regensburg, andere Standorte zufrieden", "Die anderen Standorte sind zufrieden, sagt er, das Problem gibt es nur hier"],
        ["HYPOTHESE", "entscheider", "Zentraleinkauf entscheidet vermutlich über Verlängerung", "Ich glaube, der Zentraleinkauf entscheidet am Ende mit, ob der Rahmenvertrag verlängert wird"],
      ],
      z: [["Feste Nachfüll-Tour für Regensburg", "Ich melde mich bis Freitag mit einer festen Tour für Regensburg", "bis Freitag"]],
      f: () => [
        frage(
          "signal_unklar",
          "Weiß der Zentraleinkauf schon von den Ausfällen?",
          "Wenn die Verlängerung dort entschieden wird, sollte der Ärger nicht über Umwege ankommen.",
          ["Ja", "Nein", "Weiß ich nicht"],
        ),
      ],
      weiter: ["Logistik Region Süd (Nachfüllung)"],
    },
  };

  // Weitere Beispiele aus db/seed/beispiele_quelle.py (über demo-daten.js)
  function ausSpez(id) {
    const s = ((window.DEMO_DATEN || {}).beispiel_spec || {})[id];
    if (!s) return null;
    return { zusammenfassung: s.zusammenfassung, stimmung: s.stimmung, e: s.e, z: s.z, f: () => s.f.map((x) => frage(x[0], x[1], x[2], x[3])), weiter: s.weiter || [] };
  }
  function ausBeispiel(id, text, heute) {
    const v = BEISPIEL[id] || ausSpez(id);
    if (!v) return null;
    const erkenntnisse = v.e
      .filter(([, , , z]) => belegt(z, text))
      .map(([typ, thema, t, zitat]) => ({ id: nid("e"), typ, thema, text: t, zitat, status: "offen" }));
    const zusagen = v.z
      .filter(([, z]) => belegt(z, text))
      .map(([was, zitat, ausdruck]) => ({ id: nid("z"), was, zitat, faellig: datumAus(ausdruck, heute), erledigt: false }));
    const b = {
      bericht: {
        zusammenfassung: v.zusammenfassung,
        stimmung: v.stimmung && belegt(v.stimmung[1], text) ? { label: v.stimmung[0], zitat: v.stimmung[1] } : null,
        verworfen: 0,
      },
      transkript: text,
      erkenntnisse,
      zusagen,
      fragen: v.f().slice(0, 2),
      weitergegeben: v.weiter,
    };
    b.bausteine = bausteine(text, b);
    return b;
  }

  // ---------- Eigener Text: einfache Regeln ----------
  const SATZ = (t) =>
    (t.replace(/\s+/g, " ").match(/[^.!?]+[.!?]?/g) || []).map((s) => s.trim()).filter((s) => s.split(" ").length >= 3);
  const TEILE = (s) =>
    s
      .split(/,\s*(?:und\s+)?|\s+und\s+(?=(?:ein|eine|einen|wir|er|sie|ich|das|die|der)\b)|;\s*/i)
      .map((x) => x.trim())
      .filter((x) => x.split(" ").length >= 2);
  const R = {
    vermutung: /\b(ich glaube|ich denke|vermutlich|wahrscheinlich|wohl|vielleicht|ich schätze|könnte)\b/i,
    frage: /\?$|\b(wollte wissen|hat gefragt|fragte|gefragt, ob)\b/i,
    stimmung: /\b(stimmung|gelaunt|verärgert|sauer|genervt|freundlich|offen|skeptisch|begeistert|entspannt|angespannt|abwartend|zufrieden|unzufrieden)\b/i,
    bestellung: /\b(bestellt|bestellung|auftrag|geordert|gekauft|abgeschlossen|unterschrieben)\b/i,
    angebot: /\bangebot\w*/i,
    preis: /\b(preis\w*|teuer|günstiger|billiger|rabatt|prozent|€|euro)\b/i,
    wettbewerb: /\b(wettbewerb\w*|konkurren\w*|anderer anbieter|andere anbieter|mitbewerb\w*)\b/i,
    reklamation: /\b(reklamation|reklamiert|kaputt|defekt|falsch\w*|beschwer\w*|ärger)\b/i,
    lieferung: /\b(liefer\w*|nachfüll\w*|zu spät|verspät\w*|rückstand)\b/i,
    budget: /\b(budget|freigegeben|tausend)\b/i,
    entscheider: /\b(entscheid\w*|gibt frei|freigabe|chef\w*|inhaber\w*|geschäftsführ\w*|einkauf)\b/i,
    person: /\b(herrn?|frau)\s+\p{Lu}\p{L}+|\b(inhaber\w*|meister|\w*leiter\w*|einkauf\w*|chef\w*|geschäftsführ\w*|vorarbeiter|monteur\w*)\b/iu,
    zeitplan: /\b(nächste woche|im (januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)|quartal|messe|bis (montag|dienstag|mittwoch|donnerstag|freitag)|morgen)\b/i,
    zusage: /\b(ich (schicke|schick|melde|bringe|bring|rufe|ruf|komme|mache|mach|kläre|klär|kümmere)|schicke? ich|melde mich|wir (schicken|liefern|klären)|zugesagt)\b/i,
    wunsch: /\b(hätte gern|hätten gern|wünscht|wunsch|bräuchte|brauch\w*|sucht|suchen)\b/i,
  };

  function thema(s) {
    if (R.reklamation.test(s)) return "reklamation";
    if (R.wettbewerb.test(s)) return "wettbewerb";
    if (R.lieferung.test(s)) return "lieferung";
    if (R.budget.test(s)) return "budget";
    if (R.entscheider.test(s)) return "entscheider";
    if (R.zeitplan.test(s)) return "zeitplan";
    if (R.preis.test(s)) return "wettbewerb";
    if (R.wunsch.test(s) || R.angebot.test(s) || R.bestellung.test(s)) return "bedarf";
    if (R.stimmung.test(s)) return "beziehung";
    return null;
  }
  const kurz = (s) => {
    let t = s.replace(/[.!?]+$/, "").trim();
    t = t.replace(/^(und|aber|also|dann|ach ja)\s+/i, "");
    return t.charAt(0).toUpperCase() + t.slice(1);
  };

  function freitext(text, kunde, heute) {
    const saetze = SATZ(text);
    const erkenntnisse = [];
    const zusagen = [];
    let stimmung = null;
    for (const satz of saetze) {
      for (const teil of TEILE(satz)) {
        if (R.stimmung.test(teil) && !stimmung) {
          const neg = /\b(nicht|schlecht|verärgert|sauer|genervt|angespannt|skeptisch|unzufrieden|kühl)\b/i.test(teil);
          const pos = /\b(gut|gepasst|super|prima|freundlich|offen|entspannt|begeistert|zufrieden)\b/i.test(teil);
          stimmung = { label: neg ? "angespannt" : pos ? "gut" : "gemischt", zitat: teil.replace(/[.!?]+$/, "") };
          continue;
        }
        if (R.zusage.test(teil)) {
          const d = datumAus(teil, heute);
          const was = R.angebot.test(teil) ? (/\bneue[sn]?\b/i.test(teil) ? "Neues Angebot schicken" : "Angebot schicken") : kurz(teil.replace(/^ich\s+/i, "").replace(/\b(bis|am)\s+\p{L}+/iu, "").replace(/\s+/g, " "));
          zusagen.push({ id: nid("z"), was, zitat: teil.replace(/[.!?]+$/, ""), faellig: d, erledigt: false, ohne_datum: !d });
          continue;
        }
        const th = thema(teil);
        if (!th) continue;
        const typ = R.vermutung.test(teil) ? "HYPOTHESE" : R.frage.test(teil) ? "OFFEN" : th === "reklamation" || th === "lieferung" ? "SIGNAL" : "FAKT";
        erkenntnisse.push({ id: nid("e"), typ, thema: th, text: kurz(teil), zitat: teil.replace(/[.!?]+$/, ""), status: "offen" });
      }
    }
    // Belegprüfung wie in der App: nur, was wörtlich im Text steht
    const ok = (x) => belegt(x.zitat, text);
    const e2 = erkenntnisse.filter(ok);
    const z2 = zusagen.filter(ok);
    const verworfen = erkenntnisse.length - e2.length + (zusagen.length - z2.length);

    // Rückfragen: höchstens zwei, nur zu echten Lücken, in dieser Reihenfolge
    const hat = (re) => re.test(text);
    const fragen = [];
    const angebotSatz = saetze.flatMap(TEILE).find((s) => R.angebot.test(s)) || saetze.find((s) => R.angebot.test(s));
    const wasM = angebotSatz && angebotSatz.match(/angebot\w*\s+(?:für|über)\s+(?:eine[nrm]?\s+|die\s+|den\s+|das\s+)?([\p{L}-]+)/iu);
    const angebotWas = wasM ? wasM[1] : null;
    const bestellSatz = saetze.find((s) => R.bestellung.test(s));
    if (angebotSatz && !z2.length && !datumAus(angebotSatz, heute))
      fragen.push(
        frage(
          "naechster_schritt",
          angebotWas ? `Wann fasst du beim Angebot für ${/^(ein|eine)\b/i.test(angebotWas) ? "" : "den "}${angebotWas} nach?` : "Wann fasst du beim Angebot nach?",
          `Du sagst „${angebotSatz.replace(/[.!?]+$/, "")}“, aber nicht, wie es weitergeht.`,
          ["Diese Woche", "Nächste Woche", "In zwei Wochen", "Kunde meldet sich"],
        ),
      );
    for (const z of z2)
      if (z.ohne_datum && fragen.length < 2)
        fragen.push(frage("zusage_ohne_datum", `Bis wann: „${z.was}“?`, "Du hast etwas zugesagt, aber ohne Datum. Ohne Datum kann ich dich nicht erinnern.", ["Morgen", "Diese Woche", "Nächste Woche", "Noch offen"]));
    if (angebotSatz && !hat(R.entscheider) && fragen.length < 2)
      fragen.push(
        frage(
          "entscheider",
          "Wer entscheidet über das Angebot?",
          "Es gibt ein Angebot, aber im Diktat steht nicht, wer es freigibt.",
          ["Mein Gesprächspartner", "Chef / Inhaber", "Einkauf", "Weiß ich nicht"],
        ),
      );
    if (!hat(R.person) && fragen.length < 2)
      fragen.push(
        frage(
          "kunde_unklar",
          `Mit wem hast du bei ${kunde || "dem Kunden"} gesprochen?`,
          "Im Diktat steht kein Gesprächspartner. Ohne Namen weiß beim nächsten Termin niemand, an wen er sich wenden soll.",
          ["Inhaber / Chef", "Einkauf", "Meister / Werkstatt", "Büro"],
        ),
      );
    const vermutetEntscheider = e2.find((e) => e.typ === "HYPOTHESE" && e.thema === "entscheider");
    if (vermutetEntscheider && fragen.length < 2)
      fragen.push(
        frage(
          "entscheider",
          "Hast du gefragt, wer entscheidet, oder vermutest du es?",
          `Du sagst „${vermutetEntscheider.zitat}“. Eine Vermutung landet nur als Vermutung im Kundengedächtnis.`,
          ["Gefragt, stimmt", "Nur vermutet", "Frag ich beim nächsten Mal"],
        ),
      );
    if (hat(R.wettbewerb) && !/\b(\p{Lu}\p{L}+\s+(GmbH|AG|KG))\b/u.test(text) && fragen.length < 2)
      fragen.push(frage("wettbewerb", "Welcher Wettbewerber ist das?", "Im Diktat steht ein Wettbewerber, aber kein Name. Mit Namen sieht der Vertrieb, ob er öfter auftaucht.", ["Großhändler vor Ort", "Online-Anbieter", "Hersteller direkt", "Weiß ich nicht"]));
    if (hat(R.preis) && !hat(R.wettbewerb) && fragen.length < 2)
      fragen.push(frage("wettbewerb", "Gibt es ein Angebot von einem Wettbewerber?", "Im Diktat geht es um den Preis, aber nicht darum, womit der Kunde vergleicht.", ["Ja", "Nein", "Weiß ich nicht"]));

    let zusammenfassung;
    const teile = [];
    if (bestellSatz) teile.push("Bestellung aufgenommen");
    if (angebotSatz) {
      teile.push(angebotWas ? `Angebot ${angebotWas} offen` : "Angebot offen");
    }
    if (hat(R.reklamation)) teile.push("Reklamation");
    if (hat(R.wettbewerb)) teile.push("Wettbewerb im Spiel");
    if (stimmung) teile.push(`Stimmung ${stimmung.label}`);
    zusammenfassung = teile.length ? teile.join(", ") + "." : kurz(saetze[0] || text).slice(0, 90) + ".";

    const b = {
      bericht: { zusammenfassung, stimmung, verworfen, modus: "demo-regeln" },
      transkript: text,
      erkenntnisse: e2,
      zusagen: z2.map(({ ohne_datum, ...z }) => z),
      fragen: fragen.slice(0, 2),
      weitergegeben: hat(R.reklamation) ? ["Qualitätssicherung (Reklamation)"] : hat(R.lieferung) ? ["Logistik (Lieferung)"] : [],
    };
    b.bausteine = bausteine(text, b);
    return b;
  }

  /** Antwort auf eine Rückfrage fließt in den Bericht (wie in der App: als ergänzte Zusage bzw. Fakt). */
  function antwortEinarbeiten(k, f, antwort, heute) {
    const D = { Morgen: 1, "Diese Woche": 4, "Nächste Woche": 7, "In zwei Wochen": 14 };
    if ((f.luecke === "naechster_schritt" || f.luecke === "zusage_ohne_datum") && D[antwort]) {
      const d = new Date(heute);
      d.setDate(d.getDate() + D[antwort]);
      if (f.luecke === "zusage_ohne_datum") {
        const z = k.zusagen.find((x) => f.frage.includes(x.was));
        if (z) z.faellig = iso(d);
      } else k.zusagen.push({ id: nid("z"), was: "Beim Angebot nachfassen", zitat: `Deine Antwort: ${antwort}`, faellig: iso(d), erledigt: false });
    }
    if (f.luecke === "kunde_unklar" || f.luecke === "entscheider")
      if (!/weiß ich|frag ich nicht/i.test(antwort))
        k.erkenntnisse.push({ id: nid("e"), typ: "FAKT", thema: "entscheider", text: `${f.luecke === "entscheider" ? "Entscheidet" : "Gesprächspartner"}: ${antwort}`, zitat: `Deine Antwort auf die Rückfrage: ${antwort}`, status: "offen" });
    if (k.transkript) k.bausteine = bausteine(k.transkript, k);
  }

  window.DEMO_AUSWERTUNG = { ausBeispiel, freitext, antwortEinarbeiten, belegt, BEISPIEL };
})();
