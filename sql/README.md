# DashMySite – Datenbankschema

## Neue Datenbank einrichten

1. Analytics-Basisschema aus schema.sql ausführen.
2. Auth-Schema vorbereiten und Better-Auth-Migrationen
   in chronologischer Reihenfolge ausführen.
3. Eigene Migrationen aus migrations/ in numerischer
   Reihenfolge ausführen.

## Bestehende Datenbanken

Nur noch nicht angewendete Migrationen ausführen.

## Konventionen

- schema.sql bildet das ursprüngliche Analytics-Basisschema ab.
- Better-Auth-Migrationen werden separat verwaltet.
- Eigene Migrationen werden fortlaufend nummeriert.
- Bereits angewendete Migrationen werden nicht verändert.
- Migrationen werden zuerst in pulse_dev getestet.

## Aktuelle Migrationen

- 001_create_site_users.sql
  Benutzer- und Webseitenzuordnung.

- 002_restrict_user_deletion.sql
  Verhindert das Löschen von Benutzerkonten mit bestehenden
  Website-Zuordnungen.

- 003_create_user_dashboard_settings.sql
  Benutzerbezogene Dashboard-Einstellungen für den
  bevorzugten Statistikzeitraum und ausgeblendete Statistiken.

## Historische Schema-Upgrades

Das Verzeichnis `upgrades/` enthält einmalige Upgrade-Skripte für ältere Datenbankstrukturen, deren Änderungen bereits in `schema.sql` enthalten sind.

Diese Skripte gehören nicht zur regulären Migrationsreihenfolge und werden bei Neuinstallationen nicht ausgeführt.

### legacy_sessions_to_uuid.sql

Aktualisiert das alte Analytics-Schema der Tabelle `sessions`:

- Ändert den Datentyp von `match_key` von CHAR(64) zu UUID.
- Entfernt `referrer_domain`, `referrer_type` und den zugehörigen Referrer-Constraint.
- Ergänzt `referrer_source` als VARCHAR(30).

**Voraussetzungen:**

- Altes Analytics-Schema vorhanden.
- Tabelle `sessions` enthält keine Datensätze.
- Datenbanksicherung wurde erstellt.

Das Upgrade wird innerhalb einer Transaktion ausgeführt und bricht bei vorhandenen Session-Daten ab.

**Teststatus (23.12.2026):**

- Erfolgreiche Wiederherstellung der Produktionssicherung in einer temporären Testdatenbank.
- Erfolgreiches Upgrade bei leerer Session-Tabelle.
- Vergleich der migrierten Tabellenstruktur mit `pulse_dev`.
- Erfolgreicher Negativtest mit vorhandenen Session-Daten.
- Erhalt der ursprünglichen Daten und Spaltenstruktur nach dem Abbruch bestätigt.