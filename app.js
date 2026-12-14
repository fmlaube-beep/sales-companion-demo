// Einstieg der Handy-App: Seiten zusammenführen und nach dem Hash anzeigen (Audit F7: aufgeteilt in kern.js und seiten/).
import {
  AKZENT_GESETZT,
  ROLLE,
  SEITEN,
  akzentGesetzt,
  api,
  app,
  fehlerBox,
  gewaehlterLook,
  nav,
  sendeWartende,
  setzeLook,
  setzeModule,
  setzeRolle,
  status,
} from "./kern.js";
import seitenStart from "./seiten/start.js";
import seitenKunden from "./seiten/kunden.js";
import seitenTheke from "./seiten/theke.js";
import seitenMarkt from "./seiten/markt.js";
import seitenWoche from "./seiten/woche.js";
import seitenTermin from "./seiten/termin.js";
import seitenFuehrung from "./seiten/fuehrung.js";
import seitenEinstellungen from "./seiten/einstellungen.js";
import seitenAdmin from "./seiten/admin.js";
import seitenFeld from "./seiten/feld.js";

Object.assign(
  SEITEN,
  seitenStart,
  seitenKunden,
  seitenTheke,
  seitenMarkt,
  seitenWoche,
  seitenTermin,
  seitenFuehrung,
  seitenEinstellungen,
  seitenAdmin,
  seitenFeld,
);

async function route() {
  if (!AKZENT_GESETZT) {
    akzentGesetzt();
    status()
      .then((st) => {
        if (st.look && !gewaehlterLook()) setzeLook(st.look);
        if (st.akzent) {
          document.documentElement.style.setProperty("--bl", st.akzent);
          document.documentElement.style.setProperty("--bl-hell", "#ffd6d6");
          document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#0E0E0E");
        }
      })
      .catch(() => {});
  }
  const [seite, ...rest] = (location.hash.slice(1) || "heute").split("/");
  if (ROLLE === null && seite !== "anmelden") {
    try {
      const ich = await api("/api/ich");
      setzeRolle(ich.rolle);
      setzeModule(ich.module || []);
      // Firmenanmeldung: erst die Regeln bestätigen (R1-04)
      if (ich.einweisung_noetig && seite !== "regeln" && seite !== "abmelden") {
        location.hash = "#regeln";
        return;
      }
    } catch {
      setzeRolle(null);
    }
  }
  if (seite === "anmelden" || seite === "abmelden") setzeRolle(null);
  nav.hidden = true;
  document.body.classList.remove("voll");
  const fn = SEITEN[seite] || SEITEN.heute;
  try {
    await fn(...rest);
    window.scrollTo(0, 0);
  } catch (err) {
    if (location.hash !== "#anmelden")
      app.innerHTML = fehlerBox(err) + `<button class="knopf leer" data-neu-laden>Neu laden</button>`;
  }
}

window.addEventListener("hashchange", route);
route();
setTimeout(() => sendeWartende(), 1500);
// Klick-Demo: kein Service Worker, alte Registrierungen entfernen
if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then((r) => r.forEach((x) => x.unregister())).catch(() => undefined);
