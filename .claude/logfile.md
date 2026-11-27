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
