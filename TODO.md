# TODO – MyHealthiPay

Stand: 2026-11-27 · Reihenfolge = Priorität

---

## 0. Offen aus aktueller Arbeit
- [x] Commit `feature/qr-photo-quality` → merge in `main`
- [ ] Push `main` (Login für neue Repo-URL nötig)
- [ ] Commit `feature/qr-data-backup` → merge → push
- [x] Scanner: "Rechnung erhalten am" mit `getTodayIsoDate()`

## 1. Sicherheit (vor neuen Datenfeldern!)
- [ ] Firebase Auth (Login) einführen – Login-Button im Header ist aktuell ohne Funktion
- [ ] Realtime Database Security Rules: nur eingeloggte, berechtigte Nutzer dürfen lesen/schreiben
- [ ] Rules testen (ohne Login darf nichts lesbar sein, auch nicht `qrPhotos/`)
- [ ] Region klären: DB liegt in `europe-west1` (Belgien), Standard verlangt `europe-west3`/`europe-west6` → in Firebase-Doku prüfen, was für RTDB möglich ist (ggf. Firestore)
- [ ] Personennamen nicht hart im Code (index.html, template.js) → aus Konfiguration/DB laden

## 2. Zahlungsdaten kopieren (statt Foto scannen)
- [x] Beim Scan zusätzlich speichern: IBAN, Referenz, Währung, Rechnungssteller
- [ ] Auf der Karte Buttons "IBAN kopieren", "Referenz kopieren", "Betrag kopieren" (Clipboard API, MDN prüfen)
- [ ] Payload-Zeilen nach offizieller Swiss-QR-Bill-Spezifikation (SIX) prüfen, nicht raten

## 2b. Umgesetzt (feature/qr-data-backup)
- [x] Duplikat-Erkennung beim Scannen/Anlegen
- [x] Rechnungssteller aus QR übernehmen, anzeigen, durchsuchbar
- [x] Backup herunterladen / einspielen
- [ ] Alte Rechnungen haben keine Referenz → Duplikat-Erkennung dort nur über Betrag+Fälligkeit+Person

## 3. Rückerstattung Krankenkasse
- [ ] Neuer Status-Fluss: offen → bezahlt → bei KK eingereicht → erstattet
- [ ] Felder: Einreichedatum, erstatteter Betrag, Erstattungsdatum
- [ ] Neue Liste/Sektion "Bei KK eingereicht"
- [ ] Status-Widget: "Wie viel bekomme ich noch von der KK?"

## 4. Franchise & Selbstbehalt (muss exakt sein)
**Grundsatz:** Keine Annahmen. Alle Regeln vor Umsetzung an offizieller Quelle (BAG/KVG) und der eigenen Police prüfen.

- [ ] **Zuordnung zum Jahr klären:** Zählt das **Behandlungsdatum** oder das Rechnungsdatum für das Franchise-Jahr? (bei KK/BAG verifizieren)
  - Falls Behandlungsdatum: neues Pflichtfeld "Behandlungsdatum" (bzw. "Behandlung von/bis") pro Rechnung
  - Rechnungen über den Jahreswechsel korrekt dem richtigen Jahr zuordnen
- [ ] Einstellungen pro **Person** und pro **Jahr**: Franchise-Betrag, Selbstbehalt-%, Selbstbehalt-Maximum (Werte aus Police, nicht hart codiert – ändern sich pro Jahr/Person/Kind)
- [ ] Berechnung je Person/Jahr:
  - bezahlte/eingereichte Beträge des Jahres summieren (nach Datumsabgleich)
  - Franchise-Fortschritt: X / Y CHF
  - danach Selbstbehalt-Fortschritt: X / Max CHF
  - Hinweis, sobald Franchise bzw. Selbstbehalt erreicht ist
- [ ] Nur KK-relevante Rechnungen zählen (Flag "läuft über Grundversicherung" ja/nein)
- [ ] Anzeige: Fortschrittsbalken pro Person, Jahr wählbar (Standard: aktuelles Jahr)
- [ ] Jahreswechsel: neues Jahr startet automatisch bei 0, Vorjahr bleibt abrufbar
- [ ] **Vitest** für die Berechnung (Grenzfälle: genau Franchise erreicht, Jahreswechsel, Rückerstattung, mehrere Personen) – Setup nur nach Freigabe

## 5. Jahresübersicht Steuern
- [ ] Übersicht pro Jahr und Person: bezahlte Krankheitskosten minus Rückerstattungen
- [ ] Export als CSV
- [ ] Abzugsfähigkeit/Regeln im Kanton vorher prüfen

## 6. Überfällige Rechnungen
- [ ] Markierung "bald fällig" (z. B. ≤ 5 Tage) und "überfällig" auf der Karte
- [ ] Offene Rechnungen nach Fälligkeit sortieren
- [ ] Push-Erinnerung bei geschlossener App nur mit Server-Komponente → separat entscheiden

## 7. Offene Bugs aus dem Review
- [x] Scanner: Schuldnername wird ohne Gross-/Kleinschreibung der Person zugeordnet
- [ ] Feldnamen vertauscht: `amountDue` = Datum, `amountReceived` = Betrag → umbenennen inkl. Datenmigration
- [x] Suche funktioniert
- [ ] Login-Button ohne Funktion (→ Punkt 1)
- [x] XSS: Werte werden escaped
- [ ] Sync: gleichzeitige Änderungen auf zwei Geräten → letzter gewinnt (komplettes PUT) → Einzel-Writes pro Rechnung

## 8. Code-Standard (claude_standard.md)
- [ ] ES Modules statt globaler Funktionen
- [ ] Inline-`onclick` durch Event-Delegation (`data-*`-Attribute) ersetzen
- [ ] Ordnerstruktur (css/base, css/components, js/modules, js/services …)
- [ ] `variables.css` auslagern, Mobile First (`min-width`-Queries statt `max-width`)
- [ ] Emoji in "Archiv"-Überschrift entfernen
- [ ] Kontrast auf WCAG AAA (7:1) prüfen
- [ ] `.gitignore`: `assets/` wird ignoriert → Icons und `jsQR.js` sind nicht versioniert
