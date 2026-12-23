# Redis-Keepalive-Worker

## Zweck

Der Redis-Keepalive-Worker ist Bestandteil der zentralen
Monitoring-Infrastruktur von Pulse (DashMySite).

Er führt regelmäßig lesende HTTP-Anfragen an die Upstash-Redis-Datenbanken
der betreuten Webseitenprojekte aus, um einer automatischen Löschung
aufgrund von Inaktivität vorzubeugen.

Aktuell werden folgende Webseitenprojekte unterstützt:

- ARTelier8
- Feegeflüster

Der Worker verarbeitet die Datenbanken unabhängig voneinander.
Ein Fehler bei einer Datenbank verhindert nicht die Verarbeitung
der übrigen Datenbanken.

Für den Keepalive wird ausschließlich der Redis-Befehl
`GET pulse:keepalive` verwendet. Es werden keine Daten geschrieben,
verändert oder gelöscht.

## Technische Voraussetzungen

- Node.js 24 LTS
- Internetverbindung
- Upstash-Redis-Datenbanken mit REST-API
- REST-URL und Read-only-Token je Datenbank

Der Worker verwendet ausschließlich native Node.js-Funktionalitäten
und benötigt keine zusätzlichen npm-Abhängigkeiten.

Die Ausführung erfolgt unabhängig von der Next.js-Anwendung
und benötigt weder eine PostgreSQL-Verbindung noch einen
laufenden Next.js-Server.

## Konfiguration

Die Konfiguration des Workers erfolgt über Umgebungsvariablen.

Als Vorlage dient die Datei `.env.example` im Verzeichnis
`workers/monitoring/`.

Für die lokale Entwicklung wird aus dem Hauptverzeichnis
des Projekts eine Kopie dieser Vorlage erstellt:

```bash
cp workers/monitoring/.env.example workers/monitoring/.env
chmod 600 workers/monitoring/.env
```

Anschließend werden die benötigten Zugangsdaten aus der
Upstash-Konsole in die `.env`-Datei eingetragen.

### Umgebungsvariablen

| Variable | Beschreibung |
| --- | --- |
| `ARTELIER8_REDIS_REST_URL` | REST-Basis-URL von ARTelier8 |
| `ARTELIER8_REDIS_REST_READONLY_TOKEN` | Read-only-Token von ARTelier8 |
| `FEEGEFLUESTER_REDIS_REST_URL` | REST-Basis-URL von Feegeflüster |
| `FEEGEFLUESTER_REDIS_REST_READONLY_TOKEN` | Read-only-Token von Feegeflüster |

Alle vier Umgebungsvariablen werden für einen vollständig
erfolgreichen Worker-Lauf benötigt.

Die REST-URL muss eine HTTPS-Basis-URL der Domain `upstash.io`
bzw. einer zulässigen Subdomain sein. Der Worker akzeptiert
ausschließlich Hostnamen mit der Endung `.upstash.io`.

Die URL darf keine Zugangsdaten, abweichenden Ports,
zusätzlichen Pfade, Query-Parameter oder Fragmente enthalten.

Die `.env`-Datei enthält vertrauliche Zugangsdaten und darf
nicht in die Versionsverwaltung aufgenommen werden.

Die Datei `.env.example` wird hingegen versioniert und
enthält ausschließlich Variablennamen ohne Zugangsdaten.

## Sicherheitskonzept

Der Worker folgt dem Prinzip der minimal erforderlichen
Berechtigungen (Principle of Least Privilege).

### Zugriff auf Redis

- Ausschließliche Verwendung von Read-only-Tokens.
- Keine Verwendung von Tokens mit Schreibberechtigungen.
- Ausschließlich lesende Zugriffe über den Redis-Befehl GET.
- Separate Zugangsdaten für jede Redis-Datenbank.

### HTTP-Kommunikation

- Ausschließliche Verwendung von HTTPS.
- Validierung der REST-Basis-URL vor jeder Anfrage.
- Beschränkung auf Hostnamen mit der Endung `.upstash.io`.
- Keine Zugangsdaten innerhalb der URL.
- Keine abweichenden HTTPS-Ports.
- Keine zusätzlichen URL-Pfade, Query-Parameter oder Fragmente.
- Keine Weiterleitung von HTTP-Anfragen (Redirects).
- Authentifizierung über den Authorization-Header.
- Zeitlimit von 10 Sekunden pro HTTP-Anfrage.

### Schutz vertraulicher Zugangsdaten

- Speicherung der Zugangsdaten in Umgebungsvariablen.
- Ausschluss der `.env`-Datei von der Versionsverwaltung.
- Lokale Dateiberechtigungen der `.env`-Datei: `600`.
- Keine vertraulichen Zugangsdaten in Logmeldungen.
- Keine Ausgabe vollständiger HTTP-Antworten.
- Keine ungefilterte Ausgabe ursprünglicher Fehlermeldungen.

### Fehlerisolierung

Jede Datenbank wird separat validiert und verarbeitet.

Bei einer ungültigen Datenbankkonfiguration wird keine
HTTP-Anfrage für die betreffende Datenbank ausgeführt.

Konfigurationsfehler, HTTP-Fehler, Netzwerkfehler,
Zeitüberschreitungen und ungültige Redis-Antworten
werden kontrolliert behandelt.

Die Verarbeitung der übrigen Datenbanken wird fortgesetzt.

## Manuelle Ausführung

Der Worker kann unabhängig von der Next.js-Anwendung
manuell ausgeführt werden.

Die Ausführung erfolgt aus dem Hauptverzeichnis des Projekts:

```bash
node --env-file=workers/monitoring/.env workers/monitoring/redis-keepalive.mjs
```

Node.js lädt die benötigten Umgebungsvariablen über
die Option `--env-file`.

Der Worker führt anschließend folgende Schritte aus:

1. Protokollierung des Worker-Starts.
2. Validierung der jeweiligen Datenbankkonfiguration.
3. Ausführung der Keepalive-Anfrage.
4. Überprüfung der HTTP- und Redis-Antwort.
5. Protokollierung des Ergebnisses und der Laufzeit.
6. Verarbeitung der nächsten Datenbank.
7. Protokollierung der abschließenden Zusammenfassung.
8. Beendigung des Prozesses mit entsprechendem Exit-Code.

Die Datenbanken werden sequenziell verarbeitet.

Der Worker beendet sich nach einem vollständigen Durchlauf
selbstständig. Er ist kein dauerhaft laufender Prozess.

### Überprüfung des Exit-Codes

Unmittelbar nach der Ausführung kann der Exit-Code
im Terminal überprüft werden:

```bash
echo $?
```

### Simulation eines Authentifizierungsfehlers

Für einen manuellen Funktionstest kann der Read-only-Token
von ARTelier8 vorübergehend überschrieben werden:

```bash
ARTELIER8_REDIS_REST_READONLY_TOKEN="invalid-token" \
node --env-file=workers/monitoring/.env workers/monitoring/redis-keepalive.mjs
```

Die Anfrage an ARTelier8 sollte mit HTTP 401 fehlschlagen.
Feegeflüster sollte weiterhin erfolgreich verarbeitet werden,
sofern dessen Konfiguration und Erreichbarkeit gegeben sind.

Die ursprüngliche `.env`-Datei bleibt dabei unverändert.

## Protokollierung

Der Worker protokolliert seinen Ablauf über die
Standardausgabekanäle des Betriebssystems.

Jede Logmeldung enthält:

- Einen UTC-Zeitstempel im ISO-8601-Format.
- Die Protokollierungsstufe (INFO oder ERROR).
- Eine beschreibende Meldung.
- Gegebenenfalls die Laufzeit in Millisekunden.

### Protokollierungsstufen

| Stufe | Ausgabekanal | Bedeutung |
| --- | --- | --- |
| INFO | stdout | Regulärer Programmablauf und erfolgreiche Anfragen |
| ERROR | stderr | Fehlgeschlagene Anfragen oder Konfigurationsfehler |

### Beispiel eines erfolgreichen Durchlaufs

```text
[2026-12-23T12:00:00.000Z] [INFO] Keepalive-Worker gestartet (2 Datenbanken).
[2026-12-23T12:00:00.130Z] [INFO] ARTelier8: Keepalive erfolgreich (130 ms).
[2026-12-23T12:00:00.227Z] [INFO] Feegeflüster: Keepalive erfolgreich (97 ms).
[2026-12-23T12:00:00.233Z] [INFO] Keepalive-Worker beendet: 2/2 erfolgreich, 0 fehlgeschlagen (233 ms).
```

### Beispiel eines teilweise fehlgeschlagenen Durchlaufs

```text
[2026-12-23T12:00:00.000Z] [INFO] Keepalive-Worker gestartet (2 Datenbanken).
[2026-12-23T12:00:00.120Z] [ERROR] ARTelier8: HTTP 401 (120 ms)
[2026-12-23T12:00:00.220Z] [INFO] Feegeflüster: Keepalive erfolgreich (100 ms).
[2026-12-23T12:00:00.225Z] [ERROR] Keepalive-Worker beendet: 1/2 erfolgreich, 1 fehlgeschlagen (225 ms).
```

Die Laufzeitmessung erfolgt über `performance.now()`.
Die gemessenen Laufzeiten werden auf ganze Millisekunden
gerundet.

Bei einer Zusammenführung von stdout und stderr kann
die sichtbare Reihenfolge der Logmeldungen von der
tatsächlichen Ausführungsreihenfolge abweichen.

## Exit-Codes

Der Worker signalisiert das Gesamtergebnis eines
regulär abgeschlossenen Durchlaufs über seinen Exit-Code.

| Exit-Code | Bedeutung |
| --- | --- |
| 0 | Alle Datenbanken wurden erfolgreich verarbeitet. |
| 1 | Mindestens eine Datenbank konnte nicht erfolgreich verarbeitet werden. |

Auch ein Teilausfall führt zum Exit-Code 1.

Der Exit-Code wird über `process.exitCode` gesetzt.
Der Node.js-Prozess kann sich dadurch regulär beenden,
ohne durch `process.exit()` vorzeitig abgebrochen zu werden.

Die Exit-Codes ermöglichen eine automatisierte Auswertung
durch externe Zeitsteuerungs- und Monitoring-Systeme.

## Automatisierte Tests

Die automatisierten Tests des Redis-Keepalive-Workers
befinden sich in folgender Datei:

`tests/redisKeepAlive.test.mjs`

Die Tests verwenden das native Node.js-Testframework
`node:test` sowie `node:assert/strict`.

Zusätzliche Testbibliotheken werden nicht benötigt.

### Testbereiche

- Validierung der Datenbankkonfiguration.
- Überprüfung der HTTP-Anfrageparameter.
- Validierung der Redis-Antworten.
- Behandlung ungültiger JSON-Antworten.
- Behandlung von HTTP- und Netzwerkfehlern.
- Behandlung von Zeitüberschreitungen.
- Verarbeitung mehrerer Datenbanken.
- Fehlerisolierung bei Teil- und Totalausfällen.
- Vermeidung von HTTP-Anfragen bei ungültiger Konfiguration.
- Schutz vertraulicher Zugangsdaten in Logmeldungen.
- Struktur und Vollständigkeit der Logmeldungen.

### Testarchitektur

Die HTTP-Anfragen werden mithilfe von Dependency Injection
durch simulierte Fetch-Funktionen ersetzt.

Dadurch benötigen die automatisierten Tests:

- Keine Internetverbindung.
- Keine tatsächlichen Redis-Datenbanken.
- Keine produktiven Zugangsdaten.
- Keine konfigurierte `.env`-Datei.

Die Protokollierung wird mithilfe der Mock-Funktionalität
des nativen Node.js-Testframeworks überprüft.

### Worker-Tests ausführen

Aus dem Hauptverzeichnis des Projekts:

```bash
node --test tests/redisKeepAlive.test.mjs
```

### Gesamte Testsuite ausführen

```bash
npm test
```

### Teststand vom 23. Dezember 2026

| Testbereich | Tests | Erfolgreich | Fehlgeschlagen |
| --- | ---: | ---: | ---: |
| Bestehende DashMySite-Tests | 116 | 116 | 0 |
| Redis-Keepalive-Worker | 48 | 48 | 0 |
| Gesamt | 164 | 164 | 0 |

Die automatisierten Tests ersetzen nicht die manuelle
Funktionsprüfung mit tatsächlichen Upstash-Redis-Datenbanken
und die Überprüfung des späteren Produktivbetriebs.

Insbesondere die langfristige Wirksamkeit des Keepalive-Verfahrens
gegen die automatische Löschung inaktiver Datenbanken
muss im Produktivbetrieb überprüft werden.

## Deployment auf dem VPS

Der Redis-Keepalive-Worker wird unabhängig von der
DashMySite-Anwendung auf einem Ubuntu-VPS betrieben.

### Technische Umgebung

- Betriebssystem: Ubuntu 24.04 LTS
- Node.js: 24 LTS (systemweite Installation)
- Dienstbenutzer: `pulse`
- Prozessverwaltung und Zeitsteuerung: systemd
- Protokollierung: systemd-Journal

### Verzeichnisstruktur

```text
/opt/pulse/
├── development/
│   └── monitoring/
└── production/
    └── monitoring/
        ├── .env
        ├── redis-keepalive.mjs
        └── logs/
```

Das Entwicklungsverzeichnis dient als Zwischenstation
für die Übertragung neuer Worker-Versionen.

Das Produktionsverzeichnis enthält den produktiv
ausgeführten Worker und seine Konfiguration.

### Eigentümer und Zugriffsrechte

| Pfad | Eigentümer | Rechte |
| --- | --- | --- |
| `/opt/pulse` | `root:root` | `755` |
| `development/` | `juerbau:juerbau` | `700` |
| `development/monitoring/` | `juerbau:juerbau` | `700` |
| `production/` | `root:pulse` | `750` |
| `production/monitoring/` | `root:pulse` | `750` |
| `redis-keepalive.mjs` | `root:pulse` | `640` |
| `.env` | `root:pulse` | `640` |
| `logs/` | `pulse:pulse` | `700` |

Der Dienstbenutzer `pulse` besitzt keine interaktive
Login-Shell und keine administrativen Berechtigungen.

Er kann den produktiven Worker und dessen Konfiguration
lesen, aber nicht verändern.

Das Verzeichnis `logs/` ist für spätere Erweiterungen
vorgesehen und wird derzeit nicht verwendet.
Die Protokollierung erfolgt ausschließlich über
das systemd-Journal.

### Übertragung und Installation des Workers

Die Entwicklung und Versionierung des Workers erfolgen
innerhalb des DashMySite-Repositories.

Die Bereitstellung auf dem VPS erfolgt manuell.

#### 1. Worker auf den VPS übertragen

Auf dem lokalen Entwicklungsrechner aus dem
Hauptverzeichnis des DashMySite-Repositories:

```bash
scp workers/monitoring/redis-keepalive.mjs \
  juerbau:/opt/pulse/development/monitoring/
```

#### 2. Worker produktiv installieren

Auf dem VPS:

```bash
sudo install -o root -g pulse -m 640 \
  /opt/pulse/development/monitoring/redis-keepalive.mjs \
  /opt/pulse/production/monitoring/redis-keepalive.mjs
```

Der Installationsbefehl setzt gleichzeitig die vorgesehenen
Eigentümer und Zugriffsrechte.

#### 3. Umgebungskonfiguration anlegen

Bei der erstmaligen Installation wird die produktive
Konfigurationsdatei angelegt:

```bash
sudo install -o root -g pulse -m 640 /dev/null \
  /opt/pulse/production/monitoring/.env
```

**Achtung:** Dieser Befehl darf bei einer bereits vorhandenen
Konfigurationsdatei nicht erneut ausgeführt werden, da er
deren Inhalt überschreibt.

Anschließend werden die benötigten Umgebungsvariablen
eingetragen:

```bash
sudo nano /opt/pulse/production/monitoring/.env
```

Die Zugangsdaten werden weder im Git-Repository gespeichert
noch gemeinsam mit dem Worker übertragen.

Bei regulären Worker-Updates bleibt die vorhandene
Umgebungskonfiguration unverändert.

#### 4. Manuelle Funktionsprüfung

```bash
sudo -u pulse /usr/local/bin/node \
  --env-file=/opt/pulse/production/monitoring/.env \
  /opt/pulse/production/monitoring/redis-keepalive.mjs
```

Anschließend kann der Exit-Code überprüft werden:

```bash
echo $?
```

Bei erfolgreicher Verarbeitung aller konfigurierten
Redis-Datenbanken lautet der Exit-Code `0`.

## Automatisierte Ausführung mit systemd

Der Worker wird täglich um 04:00 Uhr deutscher Ortszeit
automatisch ausgeführt.

Die Ausführung erfolgt über einen systemd-Service vom
Typ `oneshot` in Verbindung mit einem systemd-Timer.

Ein dauerhaft laufender Node.js-Prozess ist nicht erforderlich.

### systemd-Service

Datei: `/etc/systemd/system/pulse-redis-keepalive.service`

```ini
[Unit]
Description=Pulse Redis Keepalive Worker
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
User=pulse
Group=pulse
WorkingDirectory=/opt/pulse/production/monitoring
ExecStart=/usr/local/bin/node --env-file=/opt/pulse/production/monitoring/.env /opt/pulse/production/monitoring/redis-keepalive.mjs

NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
UMask=0077

StandardOutput=journal
StandardError=journal
```

Der Service wird mit den eingeschränkten Berechtigungen
des Systembenutzers `pulse` ausgeführt.

Nach Abschluss der Verarbeitung beendet sich der
Node.js-Prozess selbstständig.

### systemd-Timer

Datei: `/etc/systemd/system/pulse-redis-keepalive.timer`

```ini
[Unit]
Description=Daily Pulse Redis Keepalive Timer

[Timer]
OnCalendar=*-*-* 04:00:00 Europe/Berlin
Persistent=true
AccuracySec=1s
Unit=pulse-redis-keepalive.service

[Install]
WantedBy=timers.target
```

Die explizite Zeitzonenangabe berücksichtigt automatisch
die deutsche Sommer- und Winterzeit.

Durch `Persistent=true` wird eine während eines
Serverausfalls verpasste Ausführung nach erneuter
Aktivierung des Timers nachgeholt.

### Validierung der Konfiguration

```bash
sudo systemd-analyze verify \
  /etc/systemd/system/pulse-redis-keepalive.service \
  /etc/systemd/system/pulse-redis-keepalive.timer
```

Überprüfung der nächsten drei Ausführungstermine:

```bash
systemd-analyze calendar \
  --iterations=3 '*-*-* 04:00:00 Europe/Berlin'
```

### Aktivierung

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now pulse-redis-keepalive.timer
```

Der Timer wird dadurch sofort aktiviert und bei
zukünftigen Serverstarts automatisch gestartet.

Der Service selbst wird nicht dauerhaft aktiviert,
sondern bei Bedarf durch den Timer gestartet.

### Manuelle Ausführung über systemd

```bash
sudo systemctl start pulse-redis-keepalive.service
```

Überprüfung des Service-Status:

```bash
sudo systemctl status pulse-redis-keepalive.service --no-pager
```

Der Status `inactive (dead)` ist nach einer erfolgreichen
Ausführung eines One-shot-Service ohne `RemainAfterExit`
normal.

### Überprüfung des Timers

```bash
systemctl status pulse-redis-keepalive.timer --no-pager
```

Anzeige des nächsten und letzten Ausführungstermins:

```bash
systemctl list-timers pulse-redis-keepalive.timer
```

### Protokollierung und Fehleranalyse

Anzeige der letzten 50 Journaleinträge:

```bash
sudo journalctl -u pulse-redis-keepalive.service \
  -n 50 --no-pager
```

Anzeige der heutigen Journaleinträge:

```bash
sudo journalctl -u pulse-redis-keepalive.service \
  --since today --no-pager
```

Bei einem Exit-Code ungleich `0` erkennt systemd
die Ausführung als fehlgeschlagen.

Der Timer bleibt weiterhin aktiv und startet den
Worker zum nächsten regulären Ausführungstermin.

Automatische Wiederholungsversuche und
Fehlerbenachrichtigungen sind derzeit nicht implementiert.