# Pulse – PostgreSQL Backup Worker

## 1. Zweck

Der PostgreSQL Backup Worker sorgt für die automatisierte
Sicherung der PostgreSQL-Datenbanken des Projekts Pulse.

Gesichert werden:

- pulse (Produktion)
- pulse_dev (Entwicklung)
- Globale PostgreSQL-Objekte, insbesondere Rollen

Der Worker läuft unabhängig von der DashMySite-Anwendung
auf dem Ubuntu-VPS.

## 2. Technische Grundlagen

- Node.js mit ECMAScript-Modulen (.mjs)
- PostgreSQL 16
- pg_dump
- pg_restore
- pg_dumpall
- systemd-Service
- systemd-Timer

Der Worker verwendet ausschließlich integrierte Node.js-Module.
Eine zusätzliche Installation von npm-Paketen ist nicht erforderlich.

Es werden keine Umgebungsvariablen oder .env-Dateien benötigt.

## 3. Architektur

Der Worker wird täglich durch einen systemd-Timer gestartet.

Der Timer aktiviert den systemd-Service, welcher den
Node.js-Worker als Benutzer pulse_backup ausführt.

Ablauf:

1. Produktionsdatenbank sichern und überprüfen.
2. Entwicklungsdatenbank sichern und überprüfen.
3. Globale PostgreSQL-Objekte sichern und überprüfen.
4. Alte Sicherungen nach erfolgreicher Erstellung bereinigen.
5. Gesamtergebnis protokollieren.
6. Prozess mit entsprechendem Exit-Code beenden.

Die Sicherungen werden unabhängig voneinander verarbeitet.
Ein Fehler bei einer Sicherung verhindert nicht die
Erstellung der nachfolgenden Sicherungen.

Exit-Codes:

- 0: Alle Sicherungen erfolgreich.
- 1: Mindestens eine Sicherung fehlgeschlagen.

## 4. Benutzer und Berechtigungen

Der Worker verwendet einen eigenen Linux-Systembenutzer:

    pulse_backup

Dieser Benutzer besitzt keinen interaktiven Login.

In PostgreSQL existiert eine gleichnamige Rolle mit LOGIN-Recht,
jedoch ohne administrative Privilegien.

Die Authentifizierung erfolgt über einen lokalen Unix-Socket
mittels Peer-Authentifizierung.

Die PostgreSQL-Rolle besitzt:

- CONNECT auf pulse und pulse_dev
- USAGE auf den Schemas public und auth
- SELECT auf deren Tabellen und Sequenzen
- Entsprechende Default Privileges für zukünftige Tabellen
  und Sequenzen der jeweiligen Anwendungsrollen

Die Rolle besitzt keine Schreibrechte auf den
Anwendungstabellen.

## 5. Verzeichnisstruktur

### Lokales Git-Repository

    workers/backup/
    ├── README.md
    └── postgres-backup.mjs

    tests/
    └── postgresBackup.test.mjs

### VPS

Entwicklung:

    /opt/pulse/development/backup/

Produktion:

    /opt/pulse/production/backup/

Produktionsdatei:

    /opt/pulse/production/backup/postgres-backup.mjs

Sicherungsverzeichnis:

    /var/backups/pulse/postgresql/
    ├── globals/
    ├── pulse/
    └── pulse_dev/

### Dateiberechtigungen

| Objekt | Eigentümer | Gruppe | Modus |
|---|---|---|---|
| Produktionsverzeichnis des Workers | root | pulse_backup | 750 |
| Produktionsdatei des Workers | root | pulse_backup | 640 |
| Backup-Stammverzeichnis | root | pulse_backup | 750 |
| Sicherungsverzeichnisse je Datenbank bzw. Globals | pulse_backup | pulse_backup | 700 |
| Sicherungsdateien | pulse_backup | pulse_backup | 600 |

Der Worker darf seinen eigenen Produktionscode nicht verändern.

Die Benutzer der anderen Pulse-Produktionsdienste haben
keinen Zugriff auf die Sicherungsverzeichnisse.

## 6. Sicherungsformate

### Datenbanken

Die Sicherung erfolgt mit pg_dump im Custom-Format.

Beispiele:

    pulse-2026-12-28.dump
    pulse_dev-2026-12-28.dump

Die Archive werden vor ihrer Veröffentlichung mit pg_restore
gelesen und überprüft.

### Globale PostgreSQL-Objekte

Die Sicherung erfolgt mit pg_dumpall unter Verwendung von:

    --globals-only
    --no-role-passwords

Beispiel:

    postgres-globals-2026-12-28.sql

Die SQL-Datei enthält keine Rollen-Passwort-Hashes.

Die Überprüfung erfolgt anhand der Abschlussmarkierung des Dumps.
Diese Prüfung ersetzt keinen tatsächlichen Wiederherstellungstest.

## 7. Sicherungsverfahren und Aufbewahrung

Jede Sicherung wird zunächst in einem privaten temporären
Verzeichnis innerhalb des jeweiligen Sicherungsverzeichnisses
erstellt.

Erst nach erfolgreicher Überprüfung wird die Sicherung
unter ihrem endgültigen Dateinamen veröffentlicht.

Dadurch bleiben vorhandene Sicherungen bei Dump- oder
Überprüfungsfehlern erhalten.

Das Datum der Dateinamen basiert auf der Zeitzone Europe/Berlin.

Je Datenbank und für globale PostgreSQL-Objekte werden die
14 jüngsten erfolgreichen täglichen Sicherungen aufbewahrt.

Bei mehreren erfolgreichen Sicherungsläufen am selben Tag
wird die Sicherung dieses Tages ersetzt.

Die Bereinigung erfolgt nur nach erfolgreicher Erstellung
der jeweiligen Sicherung.

## 8. Deployment

Die Entwicklung erfolgt lokal im Git-Repository dashmysite.

Der Worker wird unabhängig von DashMySite auf den VPS übertragen.

### Lokal auf dem Mac

```bash
scp workers/backup/postgres-backup.mjs \
  juerbau:/opt/pulse/development/backup/

shasum -a 256 workers/backup/postgres-backup.mjs
```

### Auf dem VPS

```bash
sha256sum /opt/pulse/development/backup/postgres-backup.mjs
```

Nach erfolgreichem Vergleich der Prüfsummen:

```bash
sudo install \
  -o root \
  -g pulse_backup \
  -m 640 \
  /opt/pulse/development/backup/postgres-backup.mjs \
  /opt/pulse/production/backup/postgres-backup.mjs
```

Syntaxprüfung:

```bash
sudo -u pulse_backup /bin/sh -c '
  cd /opt/pulse/production/backup &&
  /usr/local/bin/node --check postgres-backup.mjs
'
```

## 9. Automatisierte Ausführung

### systemd-Service

    /etc/systemd/system/pulse-postgres-backup.service

Der Service wird als oneshot-Service unter dem Benutzer
pulse_backup ausgeführt.

Zusätzliche Sicherheitseinstellungen:

- UMask=0077
- TimeoutStartSec=60min
- NoNewPrivileges=true
- PrivateTmp=true
- ProtectSystem=strict
- ProtectHome=true
- ReadWritePaths=/var/backups/pulse/postgresql
- RestrictAddressFamilies=AF_UNIX

### systemd-Timer

    /etc/systemd/system/pulse-postgres-backup.timer

Zeitplan:

    OnCalendar=*-*-* 03:00:00 Europe/Berlin
    Persistent=true
    AccuracySec=1s

Der Timer ist aktiviert und startet automatisch nach einem
Serverneustart.

Verpasste Sicherungsläufe werden nachgeholt, wobei mehrere
verpasste Termine nicht einzeln rekonstruiert werden.

## 10. Betrieb und Fehlerdiagnose

### Timer kontrollieren

```bash
systemctl list-timers --all 'pulse-*'
```

### Sicherung manuell starten

```bash
sudo systemctl start pulse-postgres-backup.service
```

### Ergebnis prüfen

```bash
systemctl show pulse-postgres-backup.service \
  -p ActiveState \
  -p SubState \
  -p Result \
  -p ExecMainStatus
```

Bei erfolgreicher Ausführung:

    Result=success
    ExecMainStatus=0
    ActiveState=inactive
    SubState=dead

Der Zustand inactive/dead ist bei einem abgeschlossenen
oneshot-Service normal.

### Protokoll prüfen

```bash
sudo journalctl -u pulse-postgres-backup.service \
  -n 50 --no-pager
```

### Sicherungsdateien kontrollieren

```bash
sudo ls -lah /var/backups/pulse/postgresql/{pulse,pulse_dev,globals}/
```

## 11. Automatisierte Tests

Ausführung lokal im Git-Repository:

```bash
node --test tests/postgresBackup.test.mjs
```

Zum Stand vom 28.12.2026 existieren 44 erfolgreiche
automatisierte Tests für den PostgreSQL Backup Worker.

Die vollständige Testsuite von DashMySite umfasst zu diesem
Zeitpunkt 208 erfolgreiche Tests.

```bash
npm test
```

## 12. Wiederherstellung

Am 27.12.2026 wurde die tatsächliche Wiederherstellung
beider Datenbankarchive in separaten Testdatenbanken erfolgreich
durchgeführt.

Die jeweiligen Tabellen und Datensatzanzahlen wurden mit den
Originaldatenbanken verglichen.

Bei diesen Tests wurden die ursprünglichen Eigentümer und
Zugriffsberechtigungen bewusst nicht wiederhergestellt.

Eine Wiederherstellung muss grundsätzlich zunächst in einer
isolierten Testumgebung erfolgen.

Die produktiven Datenbanken dürfen für Wiederherstellungstests
nicht überschrieben werden.

Für eine vollständige Wiederherstellung nach einem Serververlust
müssen zusätzlich die PostgreSQL-Rollen, Eigentümer,
Zugriffsberechtigungen und erforderlichen Rollenpasswörter
wieder eingerichtet werden.

Die globale SQL-Sicherung enthält absichtlich keine
Rollenpasswörter. Sie darf nicht ungeprüft auf einen bereits
laufenden produktiven PostgreSQL-Cluster angewendet werden.

### 12.1 Testdatenbank anlegen

Beispiel für die Wiederherstellung der Produktionssicherung
vom 28.12.2026.

Die folgenden Befehle werden auf dem VPS ausgeführt.

```bash
sudo -u postgres createdb \
  --template=template0 \
  --owner=postgres \
  pulse_restore_test_20261228
```

Anschließend den öffentlichen Zugriff entziehen:

```bash
sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d postgres -c "
  REVOKE ALL ON DATABASE pulse_restore_test_20261228 FROM PUBLIC;
"
```

Nur fortfahren, wenn beide Befehle erfolgreich waren.

### 12.2 Datenbank wiederherstellen

```bash
(
  set -o pipefail

  sudo -u pulse_backup cat \
    /var/backups/pulse/postgresql/pulse/pulse-2026-12-28.dump \
  | sudo -u postgres pg_restore \
      --no-password \
      --dbname=pulse_restore_test_20261228 \
      --no-owner \
      --no-acl \
      --exit-on-error \
      --single-transaction
)

echo "Restore Exit-Code: $?"
```

Erwartetes Ergebnis:

    Restore Exit-Code: 0

Die Sicherungsdatei wird durch den Benutzer pulse_backup gelesen.
Die Wiederherstellung erfolgt als PostgreSQL-Administrator.

Durch die Verwendung einer einzelnen Transaktion wird eine
fehlgeschlagene Wiederherstellung zurückgerollt.

Die Optionen --no-owner und --no-acl sind ausschließlich
für diesen isolierten Wiederherstellungstest vorgesehen.

### 12.3 Wiederhergestellte Daten kontrollieren

```bash
sudo -u postgres psql -X \
  -v ON_ERROR_STOP=1 \
  -d pulse_restore_test_20261228 <<'SQL'

SELECT 'public.sites' AS table_name, COUNT(*) AS row_count
FROM public.sites

UNION ALL
SELECT 'public.sessions', COUNT(*) FROM public.sessions

UNION ALL
SELECT 'public.page_views', COUNT(*) FROM public.page_views

UNION ALL
SELECT 'public.site_users', COUNT(*) FROM public.site_users

UNION ALL
SELECT 'auth.user', COUNT(*) FROM auth."user"

UNION ALL
SELECT 'auth.session', COUNT(*) FROM auth."session"

UNION ALL
SELECT 'auth.account', COUNT(*) FROM auth.account

UNION ALL
SELECT 'auth.verification', COUNT(*) FROM auth.verification

ORDER BY table_name;

SQL
```

Die Datensatzanzahlen müssen dem gesicherten Stand entsprechen.

Abweichungen gegenüber der inzwischen weitergelaufenen
Produktionsdatenbank sind daher möglich und nicht automatisch
ein Fehler.

### 12.4 Testdatenbank entfernen

Vor dem Entfernen nochmals ausdrücklich den Namen der
Testdatenbank überprüfen.

```bash
sudo -u postgres dropdb --interactive \
  pulse_restore_test_20261228
```

Niemals die produktiven Datenbanken pulse oder pulse_dev
im Rahmen dieses Tests entfernen.

### 12.5 Globale PostgreSQL-Objekte wiederherstellen

Bei einem vollständigen Serververlust müssen die globalen
PostgreSQL-Objekte vor den Anwendungsdatenbanken
wiederhergestellt beziehungsweise eingerichtet werden.

Die globale Sicherung liegt als SQL-Datei vor.

Vor einer Wiederherstellung sind die enthaltenen
Rollenanweisungen zu prüfen. Bereits existierende Rollen
können zu Konflikten führen.

Da die Sicherung keine Rollenpasswörter enthält, müssen
die erforderlichen Passwörter anschließend aus der sicheren
Zugangsdatenverwaltung neu gesetzt werden.

Ein vollständiger Wiederherstellungstest der globalen Objekte
in einem separaten PostgreSQL-Cluster steht noch aus.

## 13. Grenzen der Backup-Strategie

Die Sicherungen befinden sich derzeit auf demselben VPS
wie die produktiven Datenbanken.

Sie schützen daher nicht ausreichend vor einem vollständigen
Verlust oder einer Kompromittierung des Servers.

Weitere Maßnahmen:

- Verschlüsselte externe Sicherungen
- Sicherung der relevanten Serverkonfiguration
- Vollständiger Disaster-Recovery-Test einschließlich Rollen,
  Berechtigungen und Anwendungsbetrieb
- Überwachung und Benachrichtigung bei fehlgeschlagenen
  Sicherungsläufen

Die täglichen Datenbanksicherungen ermöglichen keine
Point-in-Time-Recovery zwischen den Sicherungszeitpunkten.

Die Sicherungen der beiden Datenbanken und der globalen Objekte
werden nacheinander erstellt und stellen keinen gemeinsamen
transaktionsübergreifenden Snapshot dar.

## 14. Inbetriebnahme

28.12.2026:

- Erweiterter Backup-Worker erfolgreich auf dem VPS installiert.
- Manueller Backup-Lauf: 3/3 Sicherungen erfolgreich.
- systemd-Service erfolgreich getestet.
- systemd-Timer aktiviert.
- Erster regulärer automatischer Lauf für den
  29.12.2026 um 03:00 Uhr eingeplant.