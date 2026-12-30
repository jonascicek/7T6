# Sicherheits- und Betriebscheckliste für den 7T6-Server

**Dokumentationsstand:** 30.12.2026

Diese Checkliste ist eine Vorlage für Prüfungen auf dem tatsächlichen Server. Ein nicht abgehakter Punkt bedeutet **nicht geprüft oder nicht dokumentiert**, nicht automatisch „nicht umgesetzt“. Punkte erst nach Prüfung mit Datum und gegebenenfalls einem geeigneten Nachweis abhaken; keine Zugangsdaten oder Tokens dokumentieren.

Die aktuelle Repository-Konfiguration bindet das Frontend an `127.0.0.1:8080` und veröffentlicht den Backend-Port 4000 nicht auf dem Host. Ob der Server zusätzlich andere Dienste, Proxy-Einstellungen oder Portfreigaben hat, muss separat geprüft werden. Der HTTPS-Reverse-Proxy auf dem Host ist nicht Teil dieser Compose-Datei.

## 1. Domain und HTTPS

- [ ] DNS-Einträge zeigen auf den vorgesehenen Server.
- [ ] Öffentliche Website und API sind über HTTPS erreichbar; Zertifikat und automatische Erneuerung prüfen.
- [ ] HTTP wird an HTTPS weitergeleitet; HSTS nur nach Prüfung der gesamten Domain-Konfiguration aktivieren.
- [ ] Öffentliche Antwort-Header und Reverse-Proxy-Einstellungen überprüfen.

```bash
curl -I https://7t6.de
curl -I https://7t6.de/api/posts
curl -I http://7t6.de
```

Diese Abrufe ersetzen keine Prüfung der automatischen Zertifikatsverlängerung.

## 2. Docker und Anwendung

- [ ] `docker compose ps` zeigt die erwarteten Container; das Backend ist gesund.
- [ ] Prüfen, dass weder Port 4000 noch der interne Frontend-Port ungewollt öffentlich erreichbar ist; dabei auch Host-Firewall und weitere Docker-Konfiguration berücksichtigen.
- [ ] `NODE_ENV`, `DATABASE_URL` und `CORS_ORIGINS` auf dem Server prüfen, ohne sensible Werte auszugeben oder weiterzugeben. In Produktion nur benötigte Origins zulassen.
- [ ] Admin-Passwort und JWT-Secret sicher verwahren und bei Verdacht auf Offenlegung rotieren. Die Produktionsdatei `.env` nicht ins Repository übernehmen oder veröffentlichen.
- [ ] Tatsächliche Proxy-Kette und `trust proxy` gemeinsam prüfen, damit Client-IP-Ermittlung und Rate Limits wie beabsichtigt funktionieren.
- [ ] Nach Änderungen Admin-Anmeldung, Origin-Prüfung, Rate Limits und Bild-Upload kontrolliert testen.
- [ ] Datenbankschema und Migrationen bei Updates berücksichtigen: Das Volume `db-data` überdeckt `/app/prisma` im Image. Vor Schemaänderungen konsistente Sicherung anlegen und Schema sowie Migrationen im Volume prüfen und aktualisieren, bevor die Migration startet. Siehe [README](README.md#-wichtige-hinweise).

```bash
docker compose ps
docker compose logs backend --tail 50
docker compose exec backend npx prisma migrate status
curl -f -o /dev/null -w 'API: HTTP %{http_code}\n' http://127.0.0.1:8080/api/posts
```

## 3. Server absichern

- [ ] Sicherheitsupdates für Betriebssystem, Docker und eingesetzte Dienste regelmäßig einspielen.
- [ ] Firewall-Regeln und tatsächlich öffentlich erreichbare Ports prüfen.
- [ ] SSH-Zugriff und Wiederherstellungsmöglichkeit prüfen; Schlüsselzugriff und Einschränkung von Root- und Passwort-Login erwägen.
- [ ] Protokollierung und Schutz gegen wiederholte fehlgeschlagene Anmeldungen passend zum Betrieb prüfen.

Firewall- oder SSH-Regeln nicht ohne bestehenden alternativen Zugriff und Prüfung der Serverumgebung ändern.

## 4. Backups und Wiederherstellung

- [ ] Regelmäßige, konsistente Backups der SQLite-Datenbank **und** der Uploads einrichten.
- [ ] Sicherungskopien geschützt und getrennt vom produktiven Server aufbewahren; Aufbewahrungsdauer und Zugriff festlegen.
- [ ] Einen Restore in einer isolierten Umgebung testen und Ergebnis sowie Datum dokumentieren.
- [ ] Vor Migrationen und Änderungen an bestehenden Bildern ein zusätzliches Backup erstellen und prüfen.

Für SQLite eine konsistente Sicherungsmethode verwenden, etwa die SQLite-Backup-Funktion oder eine Kopie bei gestopptem Backend. Ein Kopieren der laufenden Datenbankdatei allein ist nicht zuverlässig. Bei der hier verwendeten Produktionskonfiguration liegt die Datenbank unter `/app/prisma/prisma/prod.db`; Uploads liegen in `/app/uploads`. Backup-Kopien im Upload-Volume selbst ersetzen keine getrennte Sicherung.

## 5. Monitoring und Abhängigkeiten

- [ ] Erreichbarkeit, Backend-Fehler, Speicherplatz und Ressourcenauslastung überwachen und Benachrichtigungen testen.
- [ ] Logs und Hinweise auf fehlgeschlagene Anmeldungen regelmäßig prüfen; sensible Daten nicht in Logs oder Tickets übernehmen.
- [ ] Dependency-Audits für Frontend und Backend regelmäßig ausführen, Ergebnisse bewerten und Updates testen:

```bash
npm --prefix frontend audit --omit=dev
npm --prefix backend audit --omit=dev
```

Ergebnisse sind zeitabhängig und ein Audit ohne bekannte Findings ist keine Sicherheitsgarantie. Frühere Hinweise auf konkrete Paketversionen müssen nicht mehr zum aktuellen Lockfile passen.

## 6. Freigabe und Nachweis

- [ ] Offene Punkte und bewusst akzeptierte Risiken dokumentieren.
- [ ] Prüfung und Restore-Test mit Datum und verantwortlicher Person festhalten.
- [ ] Bei Bedarf eine unabhängige Sicherheitsprüfung beauftragen.

Diese Liste und die [Sicherheitsdokumentation](SECURITY_AUDIT_REPORT.md) ersetzen kein unabhängiges Audit oder eine laufende Betriebsüberwachung.
