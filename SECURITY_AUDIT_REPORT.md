# Sicherheitsdokumentation – 7T6

**Dokumentationsstand:** 30.12.2026

Dieses Dokument beschreibt Sicherheitsmaßnahmen im Repository und Prüfungen, die für den Betrieb noch nachgewiesen werden müssen. Es ist **kein unabhängiges Sicherheitsaudit und kein Penetrationstest**.

Der frühere Bericht vom 09.07.2026 war eine mit GitHub Copilot erstellte Selbsteinschätzung. Seine Bewertungen „58/100“ und „85+/100“ sowie die Aussage „Production Ready“ waren keine unabhängig bestätigte Bewertung und gelten nicht als Sicherheitsnachweis. Alte Angaben zu einzelnen Abhängigkeitsversionen und Audit-Ergebnissen sind Momentaufnahmen und wurden durch Hinweise zur erneuten Prüfung ersetzt. Der frühere Bericht bleibt in der Git-Historie nachvollziehbar.

## Maßnahmen im Repository

Die folgenden Angaben beschreiben den Code und die Konfiguration, nicht den nachgewiesenen Zustand des Servers:

- **Admin-Anmeldung:** Passwortprüfung mit bcrypt und JWT-Authentifizierung. Das Cookie ist `HttpOnly`, `SameSite=Strict` und im Produktionsmodus `Secure`. Siehe [backend/src/index.ts](backend/src/index.ts).
- **Anfragen:** Zustandsändernde Admin-Anfragen prüfen den `Origin`-Header gegen die konfigurierte Liste. Für Anmeldung, API und Uploads sind Rate Limits vorgesehen. Ihre Wirksamkeit hängt unter anderem von der tatsächlichen Proxy-Konfiguration ab.
- **Uploads:** Erlaubte Endungen und Dateisignaturen werden geprüft und die Uploadgröße begrenzt. Diese Prüfungen garantieren weder sichere Dateien noch das vollständige Erkennen von Schadsoftware. Siehe [backend/src/upload.ts](backend/src/upload.ts).
- **Fehler und Header:** Das Backend verwendet Helmet und einen zentralen Fehler-Handler; der Frontend-Nginx setzt zusätzliche Header. Welche Header am öffentlichen Endpunkt ankommen, ist am Deployment zu prüfen.
- **Docker:** Das Backend veröffentlicht Port 4000 in der Compose-Konfiguration nicht auf dem Host. Das Frontend ist dort an `127.0.0.1:8080` gebunden. Der öffentliche HTTPS-Endpunkt und mögliche weitere Freigaben hängen von der Serverkonfiguration ab. Siehe [docker-compose.yml](docker-compose.yml) und [frontend/nginx.conf](frontend/nginx.conf).
- **Zugangsdaten:** Die Anwendung erwartet Produktionswerte über Umgebungsvariablen; lokale Vorlagen enthalten keine produktiven Zugangsdaten. Konfiguration, Stärke und Rotation der tatsächlich eingesetzten Zugangsdaten sind auf dem Server zu prüfen.

Diese Maßnahmen reduzieren bestimmte Risiken, stellen aber keine Garantie für einen sicheren Betrieb dar.

## Separat auf dem Server zu prüfen

- HTTPS, Zertifikatsverlängerung, Weiterleitung und öffentliche Security-Header.
- CORS-Origins, Proxy-Vertrauenseinstellungen, Firewall, SSH-Zugang und sichere Verwaltung der Zugangsdaten.
- Regelmäßige, geschützte Backups von Datenbank **und** Uploads sowie ein dokumentierter Wiederherstellungstest.
- Monitoring und Benachrichtigungen für Erreichbarkeit, Fehler und Speicherplatz.
- Aktuelle Dependency-Prüfungen, Bewertung der Ergebnisse und regelmäßige Updates.
- Funktionstests für Login, Origin-Prüfung, Rate Limits und Uploads nach relevanten Änderungen.

Manuelle Backups oder erfolgreiche Deployments allein belegen keine automatisierte Backup-Strategie, keinen erfolgreichen Restore und keine kontinuierliche Überwachung. Die Schritte und der jeweilige Prüfstatus gehören in die [Deployment-Checkliste](DEPLOYMENT_SECURITY_CHECKLIST_STRATO.md).

## Abhängigkeiten prüfen

Aus dem Projektverzeichnis:

```bash
npm --prefix frontend audit --omit=dev
npm --prefix backend audit --omit=dev
```

Audit-Ergebnisse sind zeitabhängig und müssen anhand von Datum, betroffenen Versionen und tatsächlicher Nutzung bewertet werden. Ein Ergebnis ohne bekannte Findings ist keine Garantie für Fehlerfreiheit. Updates anschließend mit den passenden Builds und Tests überprüfen.
