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