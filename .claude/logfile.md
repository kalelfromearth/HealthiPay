# Logfile

## 2026-11-27
- [Review] Code-Review der App gegen claude_standard.md
- [Fix] localstorage.js in index.html eingebunden (Offline-Fallback greift jetzt)
- [Fix] firebase.js prüft response.ok, Fehler lösen LocalStorage-Fallback aus
- [Fix] status.js im Service-Worker-Cache ergänzt
- [Feature] Feste id pro Rechnung inkl. Migration bestehender Daten
- [Feature] QR-Foto pro Rechnung (Scan oder Kamera), Speicherung in RTDB unter qrPhotos/{id}
- [Feature] Foto-Dialog mit Zoom und Speichern/Teilen
- [Fix] Fotoqualität erhöht (2000 px, JPEG 0.9, Scanner-Kamera Full-HD)
- [Feature] "Endgültig löschen" in Trash und Archiv (alle Listen, Foto, LocalStorage-Backup)
- [Fix] Gelöschte Einträge blieben in der internen clients-Liste erhalten
- [Fix] Service Worker umgeht beim Update den HTTP-Cache (cache: "reload")
- [Fix] Gelöschte Einträge kamen zurück: Löschen speichert sofort, Sync bei visibilitychange/online, Flush bei pagehide
- [Fix] Offline-Backup überschreibt Firebase nicht mehr ungefragt (Rückfrage beim Reconnect), Backup nach jedem Laden/Speichern aktuell
- [Git] Commit 11eaa96 auf main gemergt und gepusht
- [Feature] Scanner-Foto erst ab 40 % Bildbreite des QR-Codes, Hinweis "näher heran halten"
- [Feature] Scanner-Foto auf QR-Code zugeschnitten (15 % Rand), Button "Foto jetzt aufnehmen"
- [Fix] Foto-Dialog: Bild passt in den Kasten (max. 75vh), Zoom per Antippen
- [Feature] "Bezahlt am" ist mit dem heutigen Datum vorausgefüllt
- [Fix] Mobile: horizontales Scrollen behoben (Header-Suchleiste umbrechend, Karten-Grid min(280px, 100%), min-width: 0)
- [Git] Commit 9a43744 auf main gemergt (Push durch Nutzer, Login für neue Repo-URL)
- [Feature] Scanner liest Rechnungssteller, IBAN, Referenz, Währung; Person wird automatisch gewählt
- [Feature] Duplikat-Erkennung (Referenz, Fallback Betrag+Fälligkeit+Person/Steller) mit Warnung und Rückfrage
- [Feature] Feld "Rechnungssteller" in Formular, Karten und Bearbeiten
- [Feature] Suche im Header funktioniert (live: Name, Steller, Betrag, Daten, Referenz)
- [Feature] Datensicherung: Backup herunterladen / einspielen (inkl. QR-Fotos, Validierung, Sicherheits-Backup vorher)
- [Fix] XSS: Werte in Karten/Feldern werden escaped
- [Fix] Endgültig löschen entfernte auch andere Rechnungen mit gleichen Daten → nur noch per id
- [Test] Browser-Check 320px/375px mit Stub-Daten: kein horizontales Scrollen

