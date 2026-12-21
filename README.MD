# simon42 Dashboard Strategy

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://github.com/hacs/integration)
[![GitHub Release](https://img.shields.io/github/v/release/TheRealSimon42/simon42-dashboard-strategy?style=for-the-badge&color=green)](https://github.com/TheRealSimon42/simon42-dashboard-strategy/releases)
[![GitHub Stars](https://img.shields.io/github/stars/TheRealSimon42/simon42-dashboard-strategy?style=for-the-badge&color=yellow)](https://github.com/TheRealSimon42/simon42-dashboard-strategy/stargazers)
![AI-Assisted](https://img.shields.io/badge/AI--Assisted-blue?style=for-the-badge)
[![License](https://img.shields.io/badge/License-CC_BY--NC--SA_4.0-lightgrey?style=for-the-badge)](LICENSE)

Eine modulare und hochkonfigurierbare Dashboard-Strategy für Home Assistant, die automatisch Views basierend auf Bereichen, Entitäten und deren Zuständen generiert.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Screenshot-simon42-strategy.png" alt="simon42 Dashboard Strategy — Übersicht" width="800" />
</p>

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=TheRealSimon42&repository=simon42-dashboard-strategy&category=plugin)

---

## Video-Anleitung

<p align="center">
  <a href="https://youtu.be/ANR74_6UY2Y">
    <img src="https://i.ytimg.com/vi/ANR74_6UY2Y/maxresdefault.jpg" alt="simon42 Dashboard Strategy 1.4 — Video-Anleitung" width="600" />
  </a>
  <br/>
  <em>Einrichtung, die wichtigsten Einstellungen und alle Neuerungen der Version 1.4 auf YouTube ansehen</em>
</p>

Frühere Videos zur Strategy:
- [Das große Strategy-Update (April 2026)](https://youtu.be/XU7DfQrfJ2w)
- [Die Strategy-Vorstellung für Einsteiger](https://youtu.be/Bc1dQFP1HNM)

---

## Unterstütze dieses Projekt

Wenn dir die simon42 Dashboard Strategy hilft, unterstütze die Weiterentwicklung:

<p align="center">
  <a href="https://youtube.com/@simon42/join">
    <img src="https://img.shields.io/badge/YouTube-Kanalmitglied_werden-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube Kanalmitglied werden" />
  </a>
  <br/>
  <em>Bevorzugte Unterstützung: Werde Kanalmitglied auf YouTube!</em>
  <br/><br/>
  <a href="https://www.buymeacoffee.com/simon42official">
    <img src="https://img.shields.io/badge/Buy_Me_A_Coffee-Spende_einen_Kaffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black" alt="Buy Me A Coffee" />
  </a>
</p>

---

## Features

- **Grafischer Konfigurator** — Keine YAML-Kenntnisse erforderlich, Drag & Drop für Bereiche
- **Automatische Raum-Erkennung** — Nutzt Home Assistant Areas, Devices & Floors
- **Spezialisierte Views** — Lichter, Rollos, Sicherheit, Batterien, Klima — jeweils mit Status-Gruppierung; in der Lichter-, Rollo- und Klima-Ansicht wechseln die Kacheln bei einem Statuswechsel live die Gruppe (Klima ab v1.6.0)
- **Zusammenfassungskarten** — Einzeln ein-/ausschaltbar für Lichter, Rollos, Sicherheit, Batterien und Klima
- **Abschnitts-Reihenfolge** — Sections der Übersicht per Drag & Drop sortieren *(ab v1.3.5)*
- **Zusätzliche Sections** — Pflanzen, Agenda, To-dos, Personen, Staubsauger, Wartung — alle opt-in, mit Auto-Hide *(ab v1.4.0)*
- **Bedingte Sichtbarkeit** — Sections und Raum-Views nur bei bestimmtem Entity-Zustand anzeigen (z.B. Agenda nur an Werktagen) *(ab v1.4.0)*
- **Header-Badges** — Optionale Live-Badges: Stromverbrauch, nicht verfügbare Entitäten, Now Playing, Sonnenstand, anstehende Updates *(ab v1.4.0)*
- **Etagen-Gruppierung** — Bereiche, Lichter und Rollos optional nach Etagen gliedern
- **Favoriten** — Beliebige Entitäten als Kacheln auf der Übersicht anpinnen
- **Alarm-Panel** — Optionale Alarmanlage neben der Uhr
- **Granulare Filterung** — Per Label (`no-dboard` fürs Dashboard, `no_security` für die Sicherheits-Ansicht, `no_seclog` fürs Sicherheits-Logbuch), pro Bereich, pro Domain, pro Entity
- **Teiloffene Rollos** — Optionale dritte Gruppe (Offen / Teiloffen / Geschlossen) mit Live-Übergängen
- **Alert-Icons** — Optionale Alert-Badges auf Bereichskarten (Bewegung, Feuchtigkeit, Rauch, Wärme u.a.)
- **Rauch-, Gas- & Hitzemelder** — In der Sicherheits-Übersicht, im Security-Summary-Count und als Badges in Raum-Views
- **Wetter flexibel** — Wetter-Entität wählbar, Darstellung umschaltbar (Forecast täglich/stündlich, Tile, eigene Karte), eigene Außensensoren als Inline-Zeile *(ab v1.4.0)*
- **Sicherheits-Ansicht im HA-Style** — Alle Bereiche untereinander (nach Etagen), Aktivitäts-Verlauf (24h-Logbuch) als Seitenleiste oder Section, Kameras opt-in *(ab v1.4.0)*
- **Kamera-Ansicht (CCTV, experimentell)** — Opt-in View mit allen Kameras: Scheinwerfer-Steuerung, PTZ-Steuerkreuz und Aufnahmen-Link (Reolink), LLM Vision Ereignis-Timelines *(ab v1.4.0)*
- **Pollenflug-Karte (DWD)** — Aktuelle Pollenbelastung unter der Wetterkarte, automatisch erkannt via HACS-Integration *(ab v1.4.0)*
- **Batch-Aktionen** — Heading-Badges für Gruppensteuerung (alle ein/aus, alle öffnen/schließen)
- **Automationen & Skripte in Räumen** — Bereichs-zugeordnete Automationen und Skripte in Raum-Views anzeigen
- **Raum-Blöcke sortierbar** — Reihenfolge der automatisch erzeugten Blöcke (Kameras, Lichter, Klima, …) pro Raum per Drag & Drop *(ab v1.4.0)*
- **USV- & Energie-Blöcke in Räumen** — opt-in: erkannte USVs mit Akku-Gauge, Energie-/Wasser-/Gas-Sensoren als eigener Block *(ab v1.4.0)*
- **Kamera-Karte mit Live-Toggle** — opt-in: Raum-Kameras starten als Standbild, Live-Stream per Play/Stopp-Button *(ab v1.4.0)*
- **Räume in der Navigation pinnen** — einzelne Raum-Views bleiben als Tab sichtbar, auch wenn Raum-Views sonst Subviews sind *(ab v1.4.0)*
- **Nicht verfügbare Entitäten ausblenden** — opt-in: Karten und Badges mit `unavailable`/`unknown` verschwinden dynamisch *(ab v1.4.0)*
- **Eigene Karten** — Beliebige Karten via YAML auf der Übersicht einbinden, Ziel-Section frei wählbar
- **Eigene Sections** — Komplette eigene Section-Blöcke auf der Übersicht deklarieren, frei positionierbar *(ab v1.4.0)*
- **Eigene Badges** — Beliebige Badges via YAML im Header (neben Personen-Chips), per Drag & Drop sortierbar
- **Custom Views** — Eigene Dashboard-Views mit beliebigen Cards via YAML
- **Reaktive Updates** — Echtzeit-Aktualisierung via LitElement Custom Cards
- **Mehrsprachig** — Deutsch, Englisch, Russisch, Ungarisch und Polnisch, automatische Erkennung aus HA-Einstellungen, Fallback auf Englisch
- **Performance-optimiert** — Code-Split Bundles, Registry-Caching, Tile-Card-Pooling

> **Versions-Hinweis:** Features ohne Vermerk sind seit v1.3.x oder länger enthalten. Neuere Features tragen ein *(ab vX.Y)* — die vollständige Zuordnung aller Optionen steht in der [Konfigurationsreferenz](#alle-optionen-referenz).

## Installation

### HACS (empfohlen)

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=TheRealSimon42&repository=simon42-dashboard-strategy&category=plugin)

<details>
<summary>Alternative zum Button</summary>

1. Gehe zu HACS → **Custom repositories**
2. Füge das Repository hinzu: `https://github.com/TheRealSimon42/simon42-dashboard-strategy`
3. Lade die "Simon42 Dashboard Strategy" herunter
4. Klicke nach dem Download in HACS auf die Meldung "Neu laden", um die Installation abzuschließen

</details>

### Manuelle Installation

<details>
<summary>Manuelle Installationsschritte</summary>

1. Kopiere alle Dateien aus `dist/` nach `/config/www/simon42-strategy/`
2. Füge in `configuration.yaml` hinzu:

```yaml
lovelace:
  mode: storage
  resources:
    - url: /local/simon42-strategy/simon42-dashboard-strategy.js
      type: module
```

3. Starte Home Assistant neu

</details>

## Voraussetzungen

Die Strategy generiert das Dashboard automatisch aus deiner Home Assistant Konfiguration. Damit alles korrekt angezeigt wird:

**Bereiche & Etagen einrichten** — Lege in Home Assistant unter **Einstellungen → Bereiche & Zonen** deine Räume an und weise sie optional Etagen zu. Geräte müssen einem Bereich zugeordnet sein, damit sie im Dashboard erscheinen.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Etagen-und-Bereiche.gif" alt="Etagen und Bereiche in Home Assistant einrichten" width="800" />
</p>

**Geräte zuweisen** — Weise deine Geräte (Lampen, Sensoren, Rollos etc.) in den HA-Einstellungen einem Bereich zu. Die Strategy erkennt automatisch, welche Entitäten in welchem Raum sind.

**Temperatur & Feuchtigkeit** — Die Bereichskarten auf der Übersicht zeigen Temperatur und Feuchtigkeit nur an, wenn du die Sensoren in den **Home Assistant Bereichseinstellungen** explizit zugewiesen hast (**Einstellungen → Bereiche → Bereich bearbeiten → Temperatur-Sensor / Feuchtigkeits-Sensor**). Diese Einstellung findest du in Home Assistant selbst, nicht im Strategy-Editor. Eine automatische Erkennung würde bei manchen Setups falsche Sensoren anzeigen (z.B. Drucker-Temperatur im Büro). HA's eigene Home Strategy macht es genauso. In den **Raum-Detail-Views** hingegen werden Sensoren automatisch als Badges erkannt — unerwünschte Badges können über das Label `no-dboard` oder den Strategy-Editor ausgeblendet werden.

**Unerwünschte Entitäten ausblenden** — Nicht jede Entität soll im Dashboard auftauchen. Es gibt drei Wege:

- **Entität nicht sichtbar schalten** (empfohlen) — Setze eine Entität in den HA-Einstellungen auf **"Nicht sichtbar"**. Diese Entitäten werden von allen auto-generierten Strategies ausgeblendet — nicht nur von dieser, sondern auch von HA's eigenen Strategies. Das ist der sauberste Weg, um Entitäten aus automatischen Dashboards zu entfernen.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Entitaet-auf-nicht-sichtbar-stellen-via-entity-config.gif" alt="Entität auf nicht sichtbar stellen" width="800" />
</p>

- **Label `no-dboard`** — Erstelle in Home Assistant unter **Einstellungen → Labels** ein Label `no-dboard` und weise es Entitäten zu. Die Entität wird aus allen simon42-Strategy-Dashboards global ausgeblendet, bleibt aber in anderen (manuellen) Dashboards sichtbar.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/no-dboard-label.png" alt="Label no-dboard in Home Assistant erstellen" width="800" />
</p>

- **Label `no_security`** — Entitäten mit diesem Label verschwinden nur aus der **Sicherheits-Ansicht** (beide Layouts samt Aktivitäts-Verlauf) und werden in der **Sicherheits-Kachel** auf der Übersicht nicht mitgezählt. In den Raum-Ansichten und allen anderen Ansichten bleiben sie sichtbar — z.B. für Innentür-Kontakte, die im Raum nützlich, für die Sicherheit aber irrelevant sind.

- **Im Strategy-Editor ausblenden** — Über das Konfigurationsmenü der Strategy können einzelne Entitäten pro Bereich und Domain individuell ein- und ausgeblendet werden. Das betrifft nur diese eine Strategy-Ansicht.

Mehr zur Filterung findest du im Abschnitt [Entity-Filterung](#entity-filterung).

## Dashboard erstellen

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/simon42-Strategy-Download-DashboardAnlegen-StrategyCodeEinfugen.gif" alt="Dashboard erstellen — Schritt für Schritt" width="800" />
</p>

1. **Einstellungen** → **Dashboards** → **Dashboard hinzufügen**
2. **Neues Dashboard von Grund auf**, Name vergeben
3. Dashboard öffnen → **Edit-Modus** (oben rechts)
4. **Drei Punkte** (⋮) → **Raw-Konfigurationseditor**
5. Einfügen:

```yaml
strategy:
  type: custom:simon42-dashboard

```

6. Speichern (oben rechts)

Nun muss der Raw-Editor verlassen werden. Dafür gibt es zwei Wege:

- **Weg A:** Links in der Seitenleiste auf einen anderen Bereich klicken, danach wieder auf das neu angelegte Dashboard wechseln.
- **Weg B:** Im Editor, 1× auf das **X** oben links klicken → erneut auf das **X** oben links klicken → oben rechts auf **Fertig** klicken.
  > **Wichtig:** Dabei nichts an den Views verändern — einfach nur den Editor verlassen. Änderungen an Views würden die Strategy-Kontrolle aufheben.

Anschließend öffnet sich über das **Stift-Icon** oben rechts in dem Strategy-Dashboard der grafische Editor 🎉


## Konfiguration

Alle Einstellungen lassen sich bequem über den **grafischen Editor** vornehmen (Stift-Icon → Drei Punkte → Dashboard bearbeiten). Die folgenden Abschnitte dokumentieren die verfügbaren Optionen.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Editor-oeffnen.gif" alt="Editor öffnen" width="800" />
</p>

### Übersicht

Die Hauptseite des Dashboards zeigt eine Übersicht mit folgenden Bereichen:

**Uhr & Alarm** — Die Uhr wird standardmäßig angezeigt. Optional kann eine Alarmanlage daneben eingeblendet werden.

**Größe der Uhr** *(ab v1.6.0)* — `clock_size` stellt die Uhr auf `small` (Standard, wie bisher), `medium` oder `large` — die Größen der HA-Uhrzeit-Karte. Einstellbar im Editor unter „Übersicht“, sobald die Uhr eingeschaltet ist.

**Steuer-Kacheln** *(ab v1.6.0)* — Optional erscheinen Schalter (`switch`) oder Helfer (`input_boolean`) als Kacheln in der Reihe von Uhr und Alarm, z.B. der Schalter der HACS-Integration [Presence Simulation](https://github.com/slashback100/presence_simulation) oder ein Gäste-Modus. Tippen schaltet um, langes Drücken öffnet die Details. Sind es zusammen mit Uhr und Alarm genau drei Kacheln, teilen sie sich eine Reihe (nur mit kleiner Uhr, eine mittlere oder große Uhr passt nicht in ein Drittel); sonst sind alle halb breit, eine einzelne Kachel volle Breite. Im Editor unter „Übersicht → Steuer-Kacheln“; ohne Auswahl bleibt die Übersicht wie bisher. Andere Bereiche (z.B. Schlösser) werden bewusst nicht angezeigt, damit ein Tippen nichts Sicherheitsrelevantes schaltet.

```yaml
strategy:
  type: custom:simon42-dashboard
  control_entities:
    - switch.presence_simulation
    - input_boolean.gaeste_modus
```

**Haus-Modus** *(ab v1.4.0)* — Optional erscheint direkt über dem Uhr/Alarm-Block ein Dropdown (Tile-Karte mit nativem `select-options`-Feature), das einen selbst angelegten `input_select`- oder `select`-Helfer anzeigt und schaltet — auch dann, wenn keine Alarmanlage konfiguriert ist. Die Strategy legt den Helfer **nicht** selbst an; du definierst die Modi selbst (Einstellungen → Geräte & Dienste → Helfer → Auswahl). Beispiel-Helfer `input_select.hausmodus` mit den Optionen „Smart Home", „Gast" und „Babysitter":

```yaml
strategy:
  type: custom:simon42-dashboard
  house_mode_entity: input_select.hausmodus
```

Automations-Idee: Anwesenheits-Automationen zusätzlich auf den Modus bedingen — z.B. laufen Abwesenheits-Aktionen nur, wenn `input_select.hausmodus` auf „Smart Home" steht. Ist ein Babysitter im Haus (Modus „Babysitter"), bleiben sie aus, obwohl die Bewohner weg sind.

**Zusammenfassungen** — Kacheln die den Status aller Lichter, Rollos, Sicherheits-Entitäten, Batterien und Klimageräte zusammenfassen. Jede Zusammenfassung kann einzeln ein- oder ausgeschaltet werden. Das Layout ist als 2-Spalten-Grid (Standard) oder 4-Spalten-Reihe konfigurierbar. Für Rollos kann optional eine **Teiloffen-Gruppe** aktiviert werden, die Rollos mit Position zwischen 1-99% separat anzeigt — inkl. Live-Übergängen während des Fahrens.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Klima-Zusammenfassung.gif" alt="Klima-Zusammenfassung aktivieren" width="800" />
</p>

**Batterie-Optionen** — Mobile-App-Batterien (Smartphones, Tablets) können ausgeblendet werden. Die Schwellwerte für die Statusgruppen (Kritisch / Niedrig / Gut) sind frei einstellbar. Nicht erreichbare Sensoren werden automatisch als kritisch eingestuft.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Batterie-Schwellwerte-und-MobileAppBatt.gif" alt="Batterie-Schwellwerte und Mobile-App-Batterien" width="800" />
</p>

**Info-Karten** — Optionale Wetter- und Energie-Karten auf der Übersicht.

**Abschnitts-Reihenfolge** *(ab v1.3.5)* — Alle Sections der Übersicht lassen sich im Editor per Drag & Drop sortieren. Abschaltbare Sections haben direkt im Panel einen Ein/Aus-Toggle. Leere Sections werden automatisch ausgeblendet.

**Zusätzliche Sections** *(ab v1.4.0)* — Sechs optionale Sections für die Übersicht, alle standardmäßig aus und mit Auto-Hide (erscheinen nur, wenn passende Entitäten existieren):

| Section | Inhalt |
|---------|--------|
| Pflanzen | Alle `plant.*`-Entitäten als Kacheln |
| Agenda | Anstehende Kalender-Termine (Kalender wählbar) |
| To-dos | Einträge aus `todo.*`-Listen (Listen wählbar) |
| Personen | Personen-Karten mit Anwesenheit |
| Staubsauger | Saugroboter & Mähroboter mit Status |
| Wartung | Anstehende Updates & niedrige Batterien auf einen Blick |

Ihre Überschriften lassen sich wie die der übrigen Sections einzeln ausblenden *(ab v1.6.0)* — im Editor unter „Abschnitts-Überschriften ausblenden“ oder per YAML, z.B. `hidden_section_headings: [vacuums]`. Die Karten der Section bleiben dabei stehen.

**Bedingte Sichtbarkeit** *(ab v1.4.0)* — Jede Section (und jede Raum-View) kann an einen Entity-Zustand geknüpft werden. Beispiel: Agenda nur an Werktagen anzeigen:

```yaml
strategy:
  type: custom:simon42-dashboard
  section_visibility:
    agenda:
      entity: binary_sensor.workday_sensor
      state: "on"
```

**Header-Badges** *(ab v1.4.0)* — Optionale Live-Badges neben den Personen-Chips: aktueller Stromverbrauch (Sensor wählbar), Anzahl nicht verfügbarer Entitäten, gerade spielende Medien, Sonnenauf-/-untergang und anstehende Updates. Alle standardmäßig aus, alle mit Auto-Hide. Die Personen-Chips selbst sind konfigurierbar (Layout mit/ohne Status und Zeitangabe) oder komplett abschaltbar — z.B. um sie durch eigene Badges zu ersetzen.

**Favoriten** — Beliebige Entitäten, die als Kacheln unter den Zusammenfassungen erscheinen. Im Editor per Dropdown hinzufügen.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Favoriten-entity-hinzufügen.gif" alt="Favoriten hinzufügen" width="800" />
</p>

**Design: Theme & Hintergrundbild** *(ab v1.4.0)* — Im Editor-Panel „Design" (ganz unten) lassen sich ein Theme und ein Hintergrundbild für das gesamte Dashboard festlegen. Beides wird über die nativen View-Eigenschaften `theme` und `background` auf alle generierten Views gestempelt — Custom Views mit eigenem Theme/Hintergrund im YAML behalten ihre Einstellung. Beim Hintergrundbild sind Deckkraft und „beim Scrollen fixiert" direkt im Editor einstellbar; Größe, Ausrichtung und Wiederholung folgen sinnvollen Defaults und bleiben über den YAML-Schlüssel `background` (HA-View-Schema) anpassbar.

**Bereichsbild als Hintergrund der Raum-Ansicht** *(ab v1.6.0, opt-in)* — `area_picture_background_in_rooms: true` (Editor: Design → „Bereichsbild als Hintergrund der Raum-Ansicht“) zeigt in jeder Raum-Ansicht das Bild, das in Home Assistant unter Einstellungen → Bereiche beim Bereich hinterlegt ist, als Hintergrund. Die übrigen Einstellungen des globalen Hintergrunds (Deckkraft, fixiert, Größe, Ausrichtung) gelten mit, nur das Bild kommt vom Bereich; per YAML geht das auch ohne globales Bild, etwa `background: { opacity: 40 }` für dezente Raumbilder. Bereiche ohne Bild und alle anderen Ansichten bleiben wie bisher (globaler Hintergrund oder keiner). Standard aus.

**Nicht verfügbare Entitäten ausblenden** *(ab v1.4.0)* — Mit `hide_unavailable_entities` (Toggle im Editor) verschwinden generierte Karten und Badges dynamisch, solange ihre Entität `unavailable` oder `unknown` ist — inklusive Sections, deren Karten komplett betroffen sind, und passend nachgeführter Zusammenfassungs-Zähler. Sobald die Entität zurückkommt, erscheint alles wieder von selbst. Eigene Inhalte (`custom_cards`, `custom_sections`, `custom_views`) bleiben unangetastet.

**Kompakte Anordnung der Abschnitte** *(ab v1.4.0)* — `dense_section_placement` füllt Lücken im Raster aller generierten Ansichten auf (dichte Anordnung). Abschnitte können dadurch von der konfigurierten Reihenfolge abweichen — deshalb opt-in.

**Spaltenanzahl der Übersicht** *(ab v1.6.0)* — `overview_max_columns` legt fest, wie viele Abschnitte die Übersicht höchstens nebeneinander zeigt (1–10, Standard 3 wie bisher). Auf großen Wandtablets nutzen 4 oder 5 Spalten die Breite besser aus; HA zeigt nie mehr Spalten, als auf den Bildschirm passen. Einstellbar im Editor unter „Übersicht". Gilt nur für die Übersicht, nicht für Raum- und Zusammenfassungs-Ansichten.

### Bereiche & Räume

**Etagen-Gruppierung** — Bereiche können nach Etagen gegliedert werden. Jede Etage bekommt eine eigene Section mit Überschrift.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Bereiche-nach-Etagen-Gliedern.gif" alt="Bereiche nach Etagen gliedern" width="800" />
</p>

**Alert-Icons** — Optional können Alert-Icons auf den Bereichskarten angezeigt werden. Wenn aktiviert, zeigen die Karten ein oranges Icon, sobald ein relevanter Binärsensor im Bereich aktiv ist (z.B. Bewegung, Feuchtigkeit, Rauch, Wärme).

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Alert-Icons-Area-Card-Aktivieren.gif" alt="Alert-Icons auf Bereichskarten aktivieren" width="800" />
</p>

**Schlösser in Räumen** — Optional können Schlösser (z.B. Nuki) in den Raum-Views angezeigt werden. Unabhängig davon erscheinen sie immer in der Sicherheits-Übersicht.

**Bereichssortierung** — Wahlweise die Reihenfolge aus Home Assistant verwenden oder im Editor per Drag & Drop festlegen.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Home-Assistant-Bereichs-Sortierung-verwenden.gif" alt="HA-Bereichssortierung verwenden" width="800" />
</p>

**Bereichs-Verwaltung** — Bereiche ein-/ausblenden, Reihenfolge anpassen, Entitäten pro Bereich und Domain filtern — alles im Editor.

**Was bewirkt „Bereich ausblenden"?** — Ein ausgeblendeter Bereich (`areas_display.hidden`) verliert nur seine Bereichskarte auf der Übersicht und seine Raum-Ansicht. Seine Entitäten bleiben überall sonst erhalten: Die Lichter-, Rollo- und Klima-Ansicht listen sie weiterhin (in der gruppierten Darstellung unter ihrer eigenen Bereichs-Überschrift, nur ohne Link in die nicht vorhandene Raum-Ansicht), die Zähler der Zusammenfassungs-Kacheln rechnen sie mit, und die Sicherheits-Ansicht zeigt Schlösser und Kontakte daraus ebenfalls. So lässt sich z.B. die Abstellkammer von der Übersicht nehmen, ohne dass ihr vergessenes Licht aus der Lichter-Zusammenfassung verschwindet. Wer die Bereiche wirklich komplett heraushalten will, hat dafür zwei getrennte Opt-in-Optionen: `hide_hidden_areas_in_summaries` (Lichter, Rollos, Klima samt Zählern) und `hide_hidden_areas_in_security` (Sicherheits-Ansicht samt Kamera-Karten). Wer einzelne Entitäten überall loswerden will, nimmt das Label `no_dboard` oder den Bereichs-Editor.

**Raum-Pins** — Spezielle Entitäten die in ihren zugeordneten Räumen ganz oben erscheinen. Ideal für Entitäten die nicht automatisch erkannt werden (z.B. Wetterstationen).

**Eigene Sections in Räumen** *(ab v1.4.0)* — Analog zu den eigenen Sections auf der Übersicht lassen sich auch in jeder Raum-Ansicht eigene Section-Blöcke einfügen: im Editor beim jeweiligen Bereich („Eigene Sections in diesem Raum"), mit komplettem Section-Code als YAML (siehe [Eigene Sections](#eigene-sections-ab-v140)) und wählbarer Position — **oberhalb** oder **unterhalb** der automatisch erzeugten Sections. Damit lassen sich z.B. spezielle Karten aus HACS (Versatile Thermostat, Saugroboter-Karten, …) direkt im Raum unterbringen. Tipp: Wer die Standard-Kachel einer Entität ersetzen will, blendet sie in der Domain-Gruppe des Raums aus und fügt die eigene Karte als Section hinzu.

**Automationen & Skripte** — Optional können dem Bereich zugeordnete Automationen und Skripte in den Raum-Views angezeigt werden. Beide Optionen sind separat aktivierbar und standardmäßig aus.

**Fenster- & Türkontakte** — Fensterkontakte und Türkontakte erscheinen als Badges in den Raum-Views (standardmäßig an, per zwei getrennten Toggles im Editor abschaltbar). Generische Öffnungskontakte (`device_class: opening`) zählen dabei als Fensterkontakte *(ab v1.4.2)* — ausgenommen Relais-Geräte, die neben dem Kontakt einen Schalter haben (z.B. Shelly-/SONOFF-Relais mit Eingangskontakt): deren `opening`-Sensor spiegelt nur den Relais-Eingang und bleibt wie in der Sicherheits-Ansicht außen vor. Absolute Luftfeuchtigkeit (z.B. von der Thermal Comfort Integration, `g/m³`) wird automatisch als Badge erkannt.

**Mehrere Sensoren eines Typs** *(ab v1.5.1)* — Hat ein Raum mehrere Sensoren desselben Typs (z.B. zwei Präsenzmelder oder zwei Helligkeitssensoren), zeigt die Raum-View standardmäßig nur den ersten als Badge, damit volle Räume übersichtlich bleiben. Im Strategy-Editor (Bereich → Badges) ist genau das angehakt, was angezeigt wird: Hakst du weitere Sensoren an, erscheinen sie zusätzlich als Badge.

**Kameras in Räumen** *(ab v1.4.0)* — Kameras in den Raum-Views sind standardmäßig an und können per Toggle deaktiviert werden. Optional (`camera_live_toggle`) startet die Kamera-Karte als Standbild und wechselt erst per **Play/Stopp-Button** in den Live-Stream — das spart Bandbreite und Last auf Wandtablets; Kameras ohne Standbild-Unterstützung (z.B. Aqara) starten dabei automatisch im Live-Modus. Standardmäßig verhalten sich die Kameras wie gewohnt (automatisch aktualisierte Vorschau).

**Szenen an der Lichtgruppe** *(ab v1.6.0, opt-in)* — Mit `light_group_scene_chips_in_rooms: true` (Editor: Bereiche → „Szenen als Chips an der Lichtgruppe“) hängen die Szenen einer Lichtgruppe als kleine Schaltflächen direkt unter ihrer Licht-Kachel in der Raum-Ansicht, statt nur im gemeinsamen Szenen-Block des Raums; ein Tipp aktiviert die Szene. Das wirkt mit und ohne `nested_light_groups`. Bei HA-Szenen (UI/YAML) müssen alle Lichter aus dem Attribut `entity_id` der Szene zur Gruppe gehören. Als Mitglieder zählen die Gruppe selbst und die Lichter oder Untergruppen in `entity_id` bzw. `group_entities` (etwa bei Zigbee2MQTT). Bei Hue-Szenen muss `group_name` der Szene genau mit dem `friendly_name` der Lichtgruppe übereinstimmen. Wenn du die Gruppe nur in Home Assistant umbenennst, können ihre Hue-Chips deshalb verschwinden. Passt eine Szene zu mehreren Lichtern der Karte (z.B. Raum-Gruppe, Sofa-Gruppe und Sofa-Lampe), erscheint sie nur einmal, am genauesten passenden Licht; bei gleicher Mitgliederliste an der Gruppe. Szenen erscheinen nur an Gruppen, die Farbtemperatur können — bei rein dimmbaren Lampen sähe jede Szene gleich aus. Was mit `no_dboard` ausgeblendet ist, bekommt auch keinen Chip; kuratiert wird also dort, wo die Szenen entstehen (Hue-App, Szenen-Editor). Die Lichter-Ansicht bleibt unverändert. Der Szenen-Block bleibt standardmäßig stehen, weil Szenen rein dimmbarer Gruppen sonst unsichtbar wären; wer alle Szenen als Chips sieht, kann ihn mit `show_scenes_section_in_rooms: false` abschalten. Ohne beide Optionen sieht die Raum-Ansicht aus wie bisher.

**Reihenfolge der Raum-Blöcke** *(ab v1.4.0)* — Die automatisch erzeugten Blöcke einer Raum-Ansicht (Kameras, Lichter, Schlösser, Klima, Rollos, Medien, Szenen, Sonstiges, …) lassen sich pro Raum per Drag & Drop sortieren: im Editor beim jeweiligen Bereich unter „Reihenfolge der Raum-Blöcke". In der Config landet das als `areas_options.{bereich}.stacks_order`. Nicht vorhandene Blöcke werden als inaktive Chips angezeigt; `room_pins_first` wird weiterhin berücksichtigt, solange keine eigene Reihenfolge gesetzt ist.

**Schalter & Steckdosen nur anzeigen** *(ab v1.6.0)* — `switches_read_only_in_rooms: true` (Editor: Bereiche → „Schalter & Steckdosen in Raum-Ansichten nicht schaltbar“) lässt Schalter und smarte Steckdosen in den Raum-Ansichten nur ihren Status zeigen: Tippen, auch aufs Icon, und Halten schalten nichts und öffnen keinen Detail-Dialog. Gedacht gegen versehentliches Ausschalten von NAS, Kühlschrank & Co. am Wandtablet. Das ist reine Anzeige, kein Zugriffsschutz: Über die Suche, andere Ansichten oder die Einstellungen lässt sich das Gerät weiterhin schalten. Standard aus, also alles wie bisher.

**Tasten** *(ab v1.6.0, opt-in)* — `show_buttons_in_rooms: true` (Editor: Bereiche → „Tasten in Raum-Ansichten anzeigen“) zeigt die Tasten-Entitäten eines Bereichs (`button`, `input_button`), etwa die Tasten einer Infrarot-Fernbedienung, als eigenen Block „Tasten“ in der Raum-Ansicht. Tippen auf die Kachel drückt die Taste (`button.press` bzw. `input_button.press`), Halten öffnet den Detail-Dialog. Konfigurations- und Diagnose-Tasten (Neustart, Identifizieren, Firmware …) bleiben wie alle Konfigurations-Entitäten draußen. Einzelne Tasten lassen sich im Bereichs-Editor in der Gruppe „Tasten“ ausblenden, der Block lässt sich über „Reihenfolge der Raum-Blöcke“ verschieben. Standard aus, also alles wie bisher.

**Lautstärkeregler für Medien** *(ab v1.6.0, opt-in)* — `show_media_volume_in_rooms: true` (Editor: Bereiche → „Lautstärkeregler bei Media-Playern in Raum-Ansichten“) gibt den Media-Player-Kacheln im Block „Medien“ zusätzlich das HA-Kachel-Feature `media-player-volume-slider`, etwa für smarte Lautsprecher. Nur Player, die ihre Lautstärke setzen können (`volume_set`) und eine aktuelle Lautstärke melden (`volume_level`), bekommen den Regler – ein Apple TV, das den Ton per HDMI durchreicht, bekäme sonst einen leeren Balken. Haben sie auch Wiedergabetasten, stehen beide unter der Kachel, die dann die volle Breite des Blocks einnimmt. Standard aus, also alles wie bisher.

**USV-Block** *(ab v1.4.0, opt-in)* — `show_ups_in_rooms` zeigt pro erkannter USV einen eigenen Block mit Akku-Gauge (Schwellwerte folgen den Batterie-Einstellungen) und den zugehörigen Sensoren. Die Erkennung ist bewusst konservativ: dedizierte USV-Integrationen (NUT, apcupsd) oder Geräte mit „USV"/„UPS" im Namen. Einzelne Sensoren lassen sich über die USV-Gruppe im Bereichs-Editor ausblenden.

**Energie-Block** *(ab v1.4.0, opt-in)* — `show_energy_in_rooms` zeigt die Leistungs-, Energie-, Wasser- und Gas-Sensoren eines Bereichs als eigenen Block in der Raum-Ansicht.

**Räume in der Navigation pinnen** *(ab v1.4.0)* — Sind Raum-Views als Subviews konfiguriert (`show_room_views: false`), lassen sich einzelne Räume per Pin-Button in der Bereichsliste des Editors trotzdem dauerhaft in der oberen Navigation halten (`areas_display.nav_items`).

**Eigene Reihenfolge der Tabs** *(ab v1.6.0)* — Standardmäßig folgen auf die Übersicht die Zusammenfassungs-Views (Lichter, Rollos, Sicherheit, …), danach die Räume und am Ende eigene Views. Im Editor unter „Ansichten → Reihenfolge der Tabs" lassen sich alle Ansichten einzeln per Drag & Drop sortieren — z.B. das Wohnzimmer direkt hinter die Übersicht und die Lichter ans Ende. In der Config landet das als Liste von View-Pfaden:

```yaml
views_order:
  - wohnzimmer      # Bereichs-ID
  - schreibtisch
  - lights          # Summary-Views: lights, covers, security, batteries, climate, maintenance, cameras
  - mein-garten     # Pfad einer eigenen View
```

Regeln: Die Übersicht bleibt als Startseite immer der erste Tab. Views, die nicht in der Liste stehen (z.B. ein neu angelegter Raum), folgen in ihrer Standard-Reihenfolge hinter den gelisteten — wie bei `sections_order`. Eine Teil-Liste wie `[wohnzimmer]` holt also nur das Wohnzimmer nach vorne. Unbekannte Pfade (gelöschter Raum) werden ignoriert. `views_order` hat Vorrang vor der Position eigener Views (`after_view`); das Umbenennen oder Löschen einer eigenen View im Editor zieht die Liste automatisch nach. Subviews (ohne `show_summary_views`/`show_room_views`) sind im Editor markiert — ihre Position wirkt sich erst aus, sobald sie einen Tab bekommen. „Standard-Reihenfolge wiederherstellen" entfernt `views_order` wieder.

**Aktivitäts-Verlauf in der Sicherheits-Ansicht** *(ab v1.4.0)* — Wie im Home Assistant Security-Panel zeigt ein 24-Stunden-Logbuch die Aktivität aller Sicherheits-Entitäten und Personen. Die Darstellung folgt dem Layout der Ansicht: Im **Kategorien-Modus** (Standard) erscheint der Verlauf als normale Section an erster Stelle (per Checkbox alternativ ans Ende). Im **HA-Style-Modus** (`group_security_by_areas`) stehen alle Bereiche wie im Home Assistant Security-Panel untereinander — nach Etagen gruppiert, Bereichs-Überschriften führen in die Raum-Ansicht — und der Verlauf hängt als Seitenleiste rechts daneben (eigener Tab auf schmalen Bildschirmen). Entitäten mit dem Label **`no_seclog`** bleiben in der Ansicht sichtbar, tauchen aber nicht im Verlauf auf — z.B. innenliegende Türkontakte, deren Historie dort nur Rauschen wäre. Standardmäßig an; entfällt automatisch, wenn die Logbuch-Integration nicht geladen ist, und lässt sich per `show_security_activity: false` abschalten. Einzelne Kameras lassen sich zusätzlich für die **Sicherheits- und Kamera-Ansicht** abwählen (`hidden_cameras`, Checkboxen im Editor) — die Raum-Ansichten bleiben davon unberührt.

**Offene zuerst in der Bereichs-Sicherheits-Ansicht** *(ab v1.6.0, opt-in)* — Im Bereichs-Layout (`group_security_by_areas`) sieht man auf dem Handy nicht auf einen Blick, was gerade offen ist. Mit `security_open_first: true` (Editor: Zusammenfassungen → unter „Sicherheits-Ansicht nach Bereichen gliedern“ → „Offene zuerst anzeigen“) steht oben ein Abschnitt „Offen / aktiv“: alle gerade entriegelten Schlösser, offenen Türen, Tore, Fenster und ausgelösten Melder, nach Bereichen sortiert. Die Bereichs-Blöcke darunter behalten die geschlossenen. Als offen zählt, was auch die Sicherheits-Kachel zählt (Schloss `unlocked`, Abdeckung `open`, Sensor `on`). Die Aufteilung folgt live jeder Zustandsänderung; ist nichts offen, entfällt der Abschnitt. Im Kategorien-Layout ohne Wirkung, dort sind offen und geschlossen ohnehin getrennt.

**Sicherheits-Ansicht zeigt auch ausgeblendete Bereiche** *(ab v1.4.0)* — Bereiche, die auf der Übersicht ausgeblendet sind (`areas_display.hidden`), erscheinen trotzdem in der Sicherheits-Ansicht: Ein Schloss im ausgeblendeten Treppenhaus bleibt sichtbar — in beiden Layouts, samt Kameras. Im Bereichs-Layout werden solche Bereiche als normale Bereichs-Abschnitte einsortiert (ohne Link in die nicht vorhandene Raum-Ansicht). Wer das alte Verhalten möchte, setzt `hide_hidden_areas_in_security: true` (Checkbox im Editor) — dann werden ausgeblendete Bereiche konsequent aus beiden Sicherheits-Layouts und den Kamera-Karten (Sicherheits- und Kamera-Ansicht) gefiltert. Übersicht und Raum-Ansichten bleiben von der Option unberührt.

**Verschachtelte Rollo-Gruppen** *(ab v1.6.0, opt-in)* — Rollo-Gruppen (Gruppen-Helfer oder Gruppen einer Integration wie Zigbee2MQTT) stehen in der Rollo-Ansicht standardmäßig flach neben ihren Mitgliedern, jedes Rollo also doppelt. Mit `nested_cover_groups: true` (Editor: Zusammenfassungen → Rollos → „Verschachtelte Rollo-Gruppen anzeigen“) erscheint die Gruppe wie bei `nested_light_groups` als aufklappbarer Block mit ihren Mitgliedern darunter, eingeklappt beim Öffnen. Verschachtelt wird innerhalb einer Statusgruppe: Ist ein Mitglied anders auf als die Gruppe, steht es in seiner eigenen Gruppe (z.B. „Geschlossen“, auch über `covers_closed_position`) wie bisher einzeln; mit `group_covers_by_state: false` stehen alle Mitglieder unter ihrer Gruppe. Gilt für die Rollo-Ansicht samt Markisen und Fenstern; Raum-Ansichten bleiben unverändert.

**Ausgeblendete Bereiche aus den Zusammenfassungen heraushalten** *(ab v1.4.2, opt-in)* — Standardmäßig zählen und listen die Lichter-, Rollo- und Klima-Ansicht (und ihre Zusammenfassungs-Kacheln) auch Entitäten aus Bereichen, die auf der Übersicht ausgeblendet sind — in der nach Bereichen gruppierten Lichter-/Rollo-/Klima-Ansicht stehen sie unter ihrer eigenen Bereichs-Überschrift, ohne Link in die nicht vorhandene Raum-Ansicht (wie in der Sicherheits-Ansicht). Mit `hide_hidden_areas_in_summaries: true` (Checkbox im Editor unter „Zusammenfassungen") bleiben diese Bereiche konsequent draußen: in der flachen und der gruppierten Lichter-/Rollo-Ansicht, in der Klima-Ansicht und in den drei Zählern. Die Sicherheits-Ansicht hat ihre eigene Option (`hide_hidden_areas_in_security`); Batterien und Wartung filtern nie nach Bereich — eine leere Batterie in der Abstellkammer bleibt eine leere Batterie.

**Kameras in der Sicherheits-Ansicht** *(ab v1.4.0)* — Mit `show_cameras_in_security` erscheinen die Kameras als kompakte Standbild-Karten in der Sicherheits-Ansicht — dem Vorbild von Home Assistants Security-Panel folgend (dort gehören Kameras zu Alarm, Schlössern und Kontakten). Die Sicherheits-Ansicht erfasst außerdem dieselben Melder-Klassen wie HAs Panel — inklusive Sicherheitsstatus-Sensoren (`safety`, z.B. von Versatile Thermostat), Manipulations- (`tamper`) und CO-Meldern. Einzelne Kameras blendet man wie gewohnt aus (Label `no-dboard` oder die Kamera-Gruppe im Bereichs-Editor — wirkt überall).

**Kamera-Ansicht (CCTV)** *(ab v1.4.0, **experimentell** — Details können sich noch ändern)* — Eine eigene Ansicht (`/cameras`, opt-in via `show_camera_view`) mit einem Block pro Kamera-**Gerät**:

- **Kamerabild** — bei mehreren Streams pro Gerät (Reolink: Klar-/Standardauflösung) wird automatisch die Standardauflösung gewählt (bandbreitenschonend). Kein Live-Zwang: Standbilder mit Klick für Live-Stream.
- **Scheinwerfer** — hat das Kamera-Gerät ein Licht, erscheint darunter eine Kachel (mit Helligkeitsregler, wenn unterstützt).
- **PTZ-Steuerkreuz** — bei Reolink-PTZ-Kameras werden die Steuer-Buttons (Auf/Ab/Links/Rechts/Stopp, Zoom, Kalibrieren, Startposition) automatisch erkannt und als Steuerkreuz gerendert. Es erscheinen nur Buttons, die das Gerät wirklich hat.
- **Aufnahmen** — bei Reolink-Kameras führt ein Button direkt zu den Aufnahmen der Kamera im HA-Medienbrowser (bei NVRs mit mehreren Kanälen zur Reolink-Übersicht, falls der Kanal nicht eindeutig zuordenbar ist).
- **Ereignis-Timelines** *(separater Toggle `show_camera_events`, Standard aus)* — mit [LLM Vision](https://llmvision.org) samt Timeline-Karte lassen sich drei Timelines (Personen / Tiere / Fahrzeuge) am Ende der Ansicht einblenden. **Hinweis:** Die llmvision-card fragt ihre Ereignisse bei jeder Zustandsänderung neu ab — auf Systemen mit vielen Entitäten kann das spürbare Last erzeugen, daher bewusst opt-in.

Einzelne Kameras lassen sich wie üblich ausblenden (Label `no-dboard` oder Bereichs-Editor).

**Raum-Sichtbarkeit** *(ab v1.4.0)* — Einzelne Raum-Views (inkl. Navigations-Tab) können an einen Entity-Zustand geknüpft werden (`room_visibility`) — z.B. Gästezimmer nur bei aktiviertem Gäste-Modus. Die Bereichskarte auf der Übersicht bleibt davon unberührt.

**Sichtbarkeit pro Benutzer** *(ab v1.4.0)* — Im Editor-Panel „View-Sichtbarkeit" legst du pro View und pro Übersichts-Section (z.B. Wetter, Energie, eigene Sections) fest, welche HA-Benutzer sie sehen (`view_visible_users` / `section_visible_users`). Versteckt werden der Navigations-Tab, die zugehörigen Einstiegspunkte auf der Übersicht (Zusammenfassungs-Kacheln, Bereichskarten samt Überschriften) bzw. die Section selbst — ausgewertet zur Laufzeit pro angemeldetem Benutzer.

> ⚠️ **Das ist kein echter Zugriffsschutz.** Views bleiben über ihre URL erreichbar — die Regeln steuern nur die Anzeige. Nach Änderungen an den Regeln die Browser-Seite neu laden.

> 💡 **Es tauchen nicht alle Benutzer auf?** Der Picker listet nur Personen, deren Person-Eintrag mit einem HA-Benutzerkonto verknüpft ist. Das HA-UI kann beim Aktivieren von „Anmeldung erlauben" nur ein *neues* Konto anlegen — ein *bestehendes* Konto verknüpfst du nachträglich per WebSocket-Call (als Admin in der Browser-Konsole auf einem HA-Tab):
> ```js
> const hass = document.querySelector("home-assistant").hass;
> const users = await hass.callWS({type: "config/auth/list"});
> console.table(users.map(u => ({id: u.id, name: u.name, username: u.username})));
> const persons = await hass.callWS({type: "person/list"});
> const p = persons.storage.find(p => p.id === "DEINE_PERSON_ID");
> // WICHTIG: device_trackers immer mitschicken — sonst leert HA die Geräteliste der Person!
> await hass.callWS({type: "person/update", person_id: p.id,
>   user_id: "USER_ID_AUS_DER_TABELLE", device_trackers: p.device_trackers});
> ```

**Ansichten** — Summary-Views (Lichter, Rollos, etc.) und Raum-Views können optional in der oberen Navigation angezeigt werden.

**Lichter nach Etagen** — In der Lichter-View können Lichter nach Etagen gruppiert werden, mit Ein-/Ausschalt-Button pro Etage.

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Lichter-nach-Etagen-Gliedern.gif" alt="Lichter nach Etagen gliedern" width="800" />
</p>

### Erweiterte Funktionen

#### Eigene Karten
Beliebige Lovelace-Karten via YAML zur Übersicht hinzufügen. Die Karten erscheinen in einer eigenen Section zwischen den Zusammenfassungen und den Bereichen. Überschrift und Icon der Section sind frei wählbar.

**Tipp:** Erstelle die Karte zuerst in einem normalen Dashboard, kopiere den YAML-Code und füge ihn im Editor ein.

```yaml
# Beispiel: Markdown-Karte
type: markdown
content: "Willkommen zuhause!"
```

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Eigene-Karten-hinzufugen.gif" alt="Eigene Karten hinzufügen" width="800" />
</p>

**Position in der Ziel-Section** *(ab v1.6.0)* — Karten, die per `target_section` in einer eingebauten Section landen, stehen standardmäßig unter deren Inhalt. Mit `position: top` stehen sie stattdessen am Anfang der Section direkt unter der Überschrift; in der Übersichts-Section nach Uhr, Haus-Modus und Suche, **vor** den Zusammenfassungen. Im Editor als Auswahl „Position“ unter „Zeige in“. Ohne `position` (oder mit `bottom`) bleibt alles wie bisher. Für die Section „Eigene Karten“ und eigene Sections gilt die Reihenfolge der Einträge.

```yaml
strategy:
  type: custom:simon42-dashboard
  custom_cards:
    - target_section: overview
      position: top        # vor den Zusammenfassungen statt darunter
      parsed_config:
        type: markdown
        content: "Status-Überblick"
```

#### Eigene Sections *(ab v1.4.0)*

Komplette eigene Section-Blöcke auf der Übersicht — die Lücke zwischen „Karte in bestehende Section einfügen" (Eigene Karten) und „ganze View anlegen" (Custom Views). Jede eigene Section hat einen Key und den **kompletten Section-Code als YAML** — exakt das, was der Raw-Editor eines beliebigen Dashboards für eine Section anzeigt. Einfach kopieren und einfügen:

```yaml
# Ins YAML-Feld der eigenen Section (Editor → Eigene Sections):
type: grid
cards:
  - type: heading
    heading: Guten Morgen
    icon: mdi:weather-sunrise
  - type: markdown
    content: "Kaffee ist fertig!"
```

Weil der Section-Code 1:1 durchgereicht wird, funktionieren auch alle **Section-Optionen von Home Assistant** — z.B. `visibility:` (die Section verschwindet zur Laufzeit mitsamt Überschrift, sobald die Bedingung nicht erfüllt ist) oder `column_span:`. Die Überschrift ist eine normale `heading`-Karte im YAML — ob und wie es eine gibt, entscheidest du. Wer nur eine einzelne Karte oder eine Kartenliste einfügt (ohne `type: grid`-Wrapper), bekommt sie automatisch in eine Section verpackt — kein Paste schlägt fehl. *(Bis v1.4.0-beta.11 nahm das Feld nur Karten plus separate Überschrift/Icon-Felder — solche Bestands-Configs funktionieren unverändert weiter.)*

Der `key` verhält sich wie eine eingebaute Section:

- **Positionierbar** — erscheint im Abschnitts-Reihenfolge-Panel (Drag & Drop) bzw. in `sections_order`
- **Ziel für eigene Karten** — als `target_section` wählbar (Dropdown im Editor)
- **Bedingte Sichtbarkeit** — funktioniert in `section_visibility` (z.B. Routine-Section nur an Werktagen); zustandsabhängiges Ein-/Ausblenden zur Laufzeit geht direkt im Section-YAML über HAs `visibility:`
- **Auto-Hide** — ohne Karten wird die Section nicht gerendert

**Key-Regeln:** Keys, die mit eingebauten Sections kollidieren (`overview`, `areas`, `weather`, …), werden verworfen; bei doppelten Keys gewinnt der erste Eintrag. Empfehlung: ein persönliches Präfix wie `my_` verwenden — sollte eine spätere Version eine gleichnamige eingebaute Section einführen, behält deine eigene Section Vorrang (Config-Stabilität geht vor neuem Feature).

#### Eigene Badges

Beliebige Badges via YAML zum Header der Übersicht hinzufügen — sie erscheinen neben den Personen-Chips.
Im Editor lassen sie sich über das Griff-Symbol per Drag & Drop in die gewünschte Reihenfolge ziehen.

```yaml
# Beispiel: Sonnen-Badge
type: entity
show_name: false
show_state: true
show_icon: true
entity: sun.sun
```

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Custom-Badges-hinzufugen.gif" alt="Eigene Badges hinzufügen" width="800" />
</p>

#### Wetter & Energie anpassen *(ab v1.4.0)*

**Wetter-Entität & Darstellung** — Im Editor (unterhalb der Wetter-Section im Reihenfolge-Panel) lässt sich die Wetter-Entität explizit auswählen (Standard: automatische Erkennung) und die Darstellung umschalten: Forecast täglich (Standard), stündlich, zweimal täglich, kompakte Tile-Karte oder „keine eingebaute Karte" für komplett eigene Gestaltung.

Die `weather`- und `energy`-Sections der Übersicht akzeptieren `custom_cards` über `target_section` (siehe Eigene Karten). Standardmäßig erscheinen die eingefügten Karten unterhalb der eingebauten Karte. Wer die Section komplett selbst gestalten möchte, unterdrückt die eingebaute Karte — die Section (Überschrift + Slot für eigene Karten) bleibt erhalten. So lässt sich z.B. die Energie-Karte durch eine eigene ersetzen (power-flow-card-plus & Co.):

```yaml
strategy:
  type: custom:simon42-dashboard
  weather_presentation: none            # keine eingebaute Wetter-Karte
  show_energy_distribution_card: false  # eingebaute energy-distribution-Karte ausblenden
  custom_cards:
    - target_section: weather
      parsed_config:
        type: custom:clock-weather-card
        entity: weather.openweathermap
    - target_section: energy
      parsed_config:
        type: custom:power-flow-card-plus
        # ... deine Energiekarten-Konfiguration
```

Für eine kompakte Live-Anzeige eigener Außen-Sensoren (Temperatur, Luftfeuchte, Wind, …) gibt es `weather_sensors`. Die Einträge werden als Icon + Wert + Einheit oben in der Wetter-Section gerendert — ohne zusätzliche Card-Chrome. Ideal als Ergänzung zur Forecast-Karte oder als alleinige Anzeige bei `show_weather_forecast_card: false`.

```yaml
strategy:
  type: custom:simon42-dashboard
  weather_sensors:
    - entity: sensor.outdoor_temperature
      icon: mdi:thermometer
      unit: "°C"
      round: 1
    - entity: sensor.outdoor_humidity
      icon: mdi:water-percent
      unit: "%"
    - entity: sensor.wind_speed
      icon: mdi:weather-windy
      unit: "km/h"
      round: 1
    - entity: sensor.rain_rate
      icon: mdi:weather-rainy
      unit: "mm/h"
      round: 1
      hide_when: zero_or_off   # nur anzeigen, wenn es tatsächlich regnet
```

Pro Eintrag:
- `entity` — Sensor-Entity-ID (Pflicht; Format `domain.object_id`)
- `icon` — MDI-Icon (Standard: `mdi:gauge`)
- `unit` — angehängte Einheit als Text (z.B. `°C`, `km/h`)
- `round` — Anzahl Nachkommastellen für numerische Werte; weglassen für rohen Zustand
- `hide_when` — `zero_or_off` blendet den Eintrag live aus, solange sein Wert `0` oder `off` ist (z.B. Regenmenge nur bei Regen); mit `round` zählt der gerundete Anzeigewert, also verschwindet auch `0.04` bei `round: 1`. Sind alle Einträge ausgeblendet, verschwindet die ganze Zeile. Im Editor als Checkbox „Bei 0 oder „aus“ ausblenden“ pro Sensor. Ohne die Option bleibt der Sensor wie bisher immer sichtbar (ab v1.4.2)

#### Custom Views

Eigene Dashboard-Views mit beliebigen Cards erstellen. Jede Custom View benötigt einen Titel, Pfad und Icon. Der YAML-Code definiert den Inhalt der View.

```yaml
# Beispiel: View mit Sections-Layout
type: sections
sections:
  - type: grid
    cards:
      - type: markdown
        content: "Meine eigene View"
```

<p align="center">
  <img src="https://raw.githubusercontent.com/TheRealSimon42/simon42-dashboard-strategy/main/assets/Custom-View-hinzufugen.gif" alt="Custom View hinzufügen" width="800" />
</p>

**Reihenfolge** *(ab v1.6.0)* — Im Editor lassen sich die Custom Views über das Griff-Symbol per Drag & Drop in die gewünschte Reihenfolge ziehen. Die Tabs folgen dieser Reihenfolge, auch wenn unter „Reihenfolge der Tabs" eine eigene Sortierung (`views_order`) gespeichert ist: Die Custom Views tauschen dann nur untereinander die Plätze, alle anderen Tabs bleiben, wo sie sind. Ohne `views_order` gilt weiterhin die eingestellte Position (`after_view`); die Listen-Reihenfolge entscheidet dann zwischen Views mit derselben Position. Soll eine Custom View hinter einer anderen Custom View stehen, muss sie auch in der Liste nach ihr kommen.

**Views aus anderen Dashboards referenzieren** *(ab v1.4.0)* — Statt YAML zu kopieren, kann eine Custom View auch eine View aus einem anderen Dashboard **per Referenz** einbinden (Button „View aus Dashboard referenzieren"). Die View wird bei jedem Laden live aus dem Quell-Dashboard übernommen — Änderungen dort erscheinen automatisch auch im Simon42-Dashboard, ganz ohne Copy & Paste. Dashboard und View werden per Dropdown gewählt; Titel und Pfad werden automatisch vorbefüllt und bleiben anpassbar.

Zu wissen:
- Dashboards, die selbst von einer Strategy generiert werden (auch dieses), können nicht referenziert werden — sie haben keine gespeicherten Views.
- **Icon** *(ab v1.6.0)* — Bleibt das Icon-Feld leer, übernimmt die View live das Icon der referenzierten View; hat die keins, das Sidebar-Icon des Quell-Dashboards (das Standard-Dashboard „Übersicht“ hat keins). Erst wenn beide fehlen, gilt wie bisher `mdi:link-variant`. Ein eigenes Icon hat immer Vorrang. Der Editor füllt das Icon deshalb nicht mehr vor, sondern zeigt das übernommene als Platzhalter.
- Wird die referenzierte View oder das Quell-Dashboard gelöscht, zeigt die View eine verständliche Fehlerkarte statt eines Fehlers — die Referenz lässt sich dann im Editor korrigieren.
- Die Sichtbarkeit der referenzierten View folgt dem Simon42-Dashboard: Wer dieses Dashboard sehen darf, sieht auch die referenzierte View — unabhängig von der Sichtbarkeit des Quell-Dashboards.

### Entity-Filterung

Entitäten können auf mehreren Ebenen gefiltert werden:

| Methode | Ebene | Beschreibung |
|---------|-------|-------------|
| Nicht sichtbar schalten | Global | Entität wird aus allen auto-generierten Strategies ausgeblendet |
| Label `no-dboard` | Global | Entität wird nur aus simon42-Strategy-Dashboards ausgeblendet |
| Label `no_security` | Sicherheit | Entität fehlt in Sicherheits-Ansicht und Sicherheits-Kachel, bleibt in Raum-Ansichten |
| `groups_options.hidden` | Pro Bereich | Entität nur in bestimmtem Bereich ausblenden |
| Entity Registry | Automatisch | Hidden/Disabled Entities werden ignoriert |
| Entity Category | Automatisch | Config/Diagnostic Entities werden ignoriert |

### Alle Optionen (Referenz)

Die Spalte **Seit** gibt an, ab welcher Version die Option verfügbar ist. „—" bedeutet: seit v1.3.x oder länger.

<details>
<summary>Vollständige Konfigurationsreferenz aufklappen</summary>

**Übersicht & Zusammenfassungen**

| Option | Typ | Standard | Seit | Beschreibung |
|--------|-----|----------|------|-------------|
| `show_clock_card` | boolean | `true` | — | Uhr auf der Übersicht |
| `clock_size` | `small` \| `medium` \| `large` | `small` | v1.6.0 | Größe der Uhr auf der Übersicht (Werte der HA-Uhrzeit-Karte) |
| `alarm_entity` | string | — | — | Alarm-Panel Entity neben der Uhr |
| `control_entities` | list | — | v1.6.0 | `switch`-/`input_boolean`-Entitäten als Kacheln in der Reihe von Uhr und Alarm; Tippen schaltet um |
| `house_mode_entity` | string | — | v1.4.0 | `input_select`/`select`-Helfer als Dropdown-Tile direkt über dem Uhr/Alarm-Block |
| `show_search_card` | boolean | `false` | — | Such-Karte auf der Übersicht |
| `search_card_variant` | `custom` \| `tip` | `custom` | v1.4.0 | `custom` benötigt custom:search-card aus HACS; `tip` ist ein HA-nativer Hinweis auf die globale Suche |
| `show_light_summary` | boolean | `true` | — | Lichter-Zusammenfassung |
| `show_light_view` | boolean | `false` | v1.4.0 | Licht-Unterseite (/lights) auch ohne Licht-Zusammenfassung bereitstellen |
| `show_covers_summary` | boolean | `true` | — | Rollo-Zusammenfassung |
| `show_covers_view` | boolean | `false` | v1.4.0 | Rollo-Unterseite (/covers) auch ohne Rollo-Zusammenfassung bereitstellen |
| `show_partially_open_covers` | boolean | `false` | — | Teiloffene Rollos separat anzeigen |
| `covers_closed_position` | number | — | v1.6.0 | Rollos gelten schon ab dieser Position als geschlossen (HA-Position: 0 = ganz zu, 100 = ganz offen). Beispiel `12`: ein Rollo, das zu 88 % heruntergefahren ist, zählt in Rollo-Zusammenfassung und Rollo-Ansicht als geschlossen. Ohne Wert (oder `0`) entscheidet wie bisher der HA-Zustand. Markisen und Fenster sind ausgenommen |
| `show_security_summary` | boolean | `true` | — | Sicherheits-Zusammenfassung. Ab v1.6.0 zeigt die Kachel „Sicherheitsstatus nicht überprüfbar“, wenn Zustände fehlen, unklar sind oder keine überwachten Entitäten vorhanden sind. Bekannte offene Kontakte und aktive Meldungen haben Vorrang. Auch CO-, Sicherheits-, Manipulations- und Schloss-Sensoren zählen mit. |
| `show_security_view` | boolean | `false` | v1.4.0 | Sicherheits-Unterseite (/security) auch ohne Sicherheits-Zusammenfassung bereitstellen |
| `show_cameras_in_security` | boolean | `false` | v1.4.0 | Kameras als kompakte Karten in der Sicherheits-Ansicht (Überschrift verlinkt zur Kamera-Ansicht, falls aktiviert) |
| `group_security_by_areas` | boolean | `false` | v1.4.0 | HA-Style-Layout: alle Bereiche untereinander (nach Etagen), Aktivität als Seitenleiste |
| `security_open_first` | boolean | `false` | v1.6.0 | Nur mit `group_security_by_areas`: oben ein Abschnitt „Offen / aktiv“ mit allem gerade Offenen nach Bereichen; die Bereichs-Blöcke darunter behalten die geschlossenen |
| `hide_hidden_areas_in_security` | boolean | `false` | v1.4.0 | Ausgeblendete Bereiche (`areas_display.hidden`) auch aus der Sicherheits-Ansicht und den Kamera-Karten filtern; standardmäßig zeigt die Sicherheits-Ansicht alles |
| `hide_hidden_areas_in_summaries` | boolean | `false` | v1.4.2 | Ausgeblendete Bereiche auch aus Lichter-, Rollo- und Klima-Ansicht sowie deren Zusammenfassungs-Zählern filtern; standardmäßig bleiben ihre Entitäten dort drin |
| `show_security_activity` | boolean | `true` | v1.4.0 | Aktivitäts-Verlauf (24h-Logbuch) in der Sicherheits-Ansicht; entfällt automatisch ohne Logbuch-Integration |
| `security_activity_position` | `start` \| `end` | `start` | v1.4.0 | Aktivitäts-Section an erster (Standard) oder letzter Stelle (nur Kategorien-Modus) |
| `hidden_cameras` | string[] | `[]` | v1.4.0 | Kameras aus Sicherheits- UND Kamera-Ansicht ausblenden (Checkboxen im Editor; Raum-Ansichten unberührt) |
| `show_climate_summary` | boolean | `false` | — | Klima-Zusammenfassung |
| `show_climate_view` | boolean | `false` | v1.4.0 | Klima-Unterseite (/climate) auch ohne Klima-Zusammenfassung bereitstellen |
| `group_climate_by_areas` | boolean | `false` | v1.6.0 | Klimageräte innerhalb jedes Status-Abschnitts (Heizen/Kühlen/Bereitschaft/Aus) nach Bereichen gruppieren |
| `show_battery_summary` | boolean | `true` | — | Batterie-Zusammenfassung |
| `show_battery_view` | boolean | `false` | v1.4.0 | Batterie-Unterseite (/batteries) auch ohne Batterie-Zusammenfassung bereitstellen |
| `show_maintenance_summary` | boolean | `false` | v1.4.0 | Wartungs-Kachel + Wartungsseite (/maintenance): anstehende Updates, nicht verfügbare Geräte, kritische Batterien, HA-Reparaturen (eingebaute Karte, HA ≥ 2026.3) |
| `maintenance_visible_users` | string[] | `[]` | v1.4.0 | HA-Benutzer-IDs, die Wartungs-Kachel und Navigations-Tab sehen (leer = alle). Reine Anzeigelogik, kein Zugriffsschutz: die Seite bleibt per URL erreichbar |
| `show_maintenance_activity` | boolean | `true` | v1.4.0 | Logbuch (24 h) in der Seitenleiste der Wartungsseite, beschränkt auf die dort gezeigten Entitäten; blendet sich ohne Logbuch-Integration oder ohne Befunde aus |
| `show_video_tips` | boolean | `true` | v1.4.0 | „Expertentipps" in der Seitenleiste der Wartungsseite: passende simon42-Videos zu installierten Integrationen (statische Liste im Bundle, kein Abruf zur Laufzeit) |
| `maintenance_ignored_entities` | string[] | `[]` | v1.4.2 | Entitäten, die auf der Wartungsseite und in der Wartungs-Kachel nicht als „nicht verfügbar" zählen — z.B. bewusst stromlose Geräte (Suchfeld im Editor). Anstehende Updates und kritische Batterien bleiben unberührt; die Wartungsseite zeigt „N ignoriert" |
| `maintenance_ignored_devices` | string[] | `[]` | v1.4.2 | Wie `maintenance_ignored_entities`, aber für ganze Geräte inkl. aller ihrer Entitäten (Geräte-IDs; Suchfeld im Editor) |
| `hide_maintenance_summary_when_ok` | boolean | `false` | v1.4.2 | Wartungs-Kachel (`show_maintenance_summary`) ausblenden, solange nichts ansteht — erscheint beim ersten Eintrag automatisch wieder. Nachbar-Kacheln füllen die Zeile auf; steht die Kachel allein in ihrer Zeile, verschwindet die Zeile komplett |
| `show_camera_view` | boolean | `false` | v1.4.0 | **Experimentell:** Kamera-Ansicht (/cameras) mit Scheinwerfer, PTZ-Steuerung und Aufnahmen-Link (siehe unten) |
| `show_camera_events` | boolean | `false` | v1.4.0 | LLM Vision Ereignis-Timelines in der Kamera-Ansicht (Last-Hinweis siehe unten) |
| `summaries_columns` | 2 \| 4 | `2` | — | Spalten-Layout der Zusammenfassungen |
| `favorite_entities` | string[] | `[]` | — | Favoriten-Entitäten auf der Übersicht |
| `favorites_show_state` | boolean | `false` | — | Zustand auf Favoriten-Kacheln anzeigen; bei Szenen hat diese Option keinen Einfluss |
| `favorites_hide_last_changed` | boolean | `false` | — | Separaten Zeitstempel „Zuletzt geändert" auf Favoriten ausblenden; bei Szenen steuert diese Option den Zeitpunkt der letzten Ausführung |
| `light_favorite_entities` | string[] | `[]` | v1.4.0 | Schnellzugriffs-Reihe für Lieblingslampen auf der Übersicht |
| `hide_unavailable_entities` | boolean | `false` | v1.4.0 | Karten/Badges mit `unavailable`/`unknown` dynamisch ausblenden — gilt für alle generierten Ansichten, eigene Inhalte bleiben unberührt |
| `theme` | string | — | v1.4.0 | Theme-Name, der auf alle Views gestempelt wird (native View-Eigenschaft `theme`) |
| `background` | object | — | v1.4.0 | Hintergrundbild für alle Views im HA-View-Schema (`image`, `opacity`, `attachment`, `size`, `alignment`, `repeat`) |
| `area_picture_background_in_rooms` | boolean | `false` | v1.6.0 | Bereichsbild (HA-Bereichs-Einstellungen) als Hintergrund der jeweiligen Raum-Ansicht; übernimmt die übrigen `background`-Optionen. Bereiche ohne Bild behalten den globalen Hintergrund |
| `dense_section_placement` | boolean | `false` | v1.4.0 | Lücken im Raster aller generierten Ansichten auffüllen (Abschnitte können von der konfigurierten Reihenfolge abweichen) |
| `overview_max_columns` | number (1–10) | `3` | v1.6.0 | Höchstzahl der Abschnitts-Spalten der Übersicht (`max_columns` der Übersichts-View) |

**Sections & Reihenfolge**

| Option | Typ | Standard | Seit | Beschreibung |
|--------|-----|----------|------|-------------|
| `sections_order` | string[] | Standard-Reihenfolge | v1.3.5 | Reihenfolge der Übersichts-Sections (im Editor per Drag & Drop) |
| `hidden_section_headings` | string[] | `[]` | v1.4.0 | Überschriften einzelner Sections ausblenden (Checkboxen im Editor unter „Abschnitts-Überschriften ausblenden“). Mögliche Werte: `overview`, `summaries`, `favorites`, `custom_cards`, `areas`, `areas_other`, `weather`, `energy`; ab v1.6.0 auch die Zusatz-Sections `plants`, `agenda`, `todos`, `persons`, `vacuums`, `maintenance` |
| `section_visibility` | object | `{}` | v1.4.0 | Sections nur bei bestimmtem Entity-Zustand anzeigen (siehe oben) |
| `show_weather` | boolean | `true` | — | Wetter-Section |
| `weather_entity` | string | auto | v1.4.0 | Explizite Wetter-Entität (Standard: automatische Erkennung) |
| `weather_presentation` | string | `forecast_daily` | v1.4.0 | Darstellung: `forecast_daily`, `forecast_hourly`, `forecast_twice_daily`, `tile`, `none` |
| `show_weather_forecast_card` | boolean | `true` | v1.4.0 | Legacy — durch `weather_presentation` abgelöst, wird weiter berücksichtigt |
| `show_pollen_card` | boolean | `false` | v1.4.0 | DWD-Pollenflug-Karte unter der Wetterkarte (benötigt die HACS-Integration DWD Pollenflug; Toggle erscheint nur, wenn sie installiert ist) |
| `weather_sensors` | object[] | `[]` | v1.4.0 | Inline Icon+Wert-Zeile oben in der Wetter-Section (siehe oben); pro Eintrag optional `hide_when: zero_or_off` (ab v1.4.2) |
| `show_energy` | boolean | `true` | — | Energie-Section |
| `show_energy_distribution_card` | boolean | `true` | v1.4.0 | Eingebaute `energy-distribution`-Karte. Auf `false` für komplett eigene Energie-Section |
| `energy_link_dashboard` | boolean | `true` | v1.3.5 | Energie-Karte verlinkt auf das HA-Energie-Dashboard |
| `show_plants_section` | boolean | `false` | v1.4.0 | Pflanzen-Section (Auto-Hide ohne `plant.*`-Entitäten) |
| `show_agenda_section` | boolean | `false` | v1.4.0 | Agenda-Section mit Kalender-Terminen |
| `agenda_calendar_entities` | string[] | alle | v1.4.0 | Kalender für die Agenda einschränken (im Strategy Editor per Checkbox) |
| `show_todos_section` | boolean | `false` | v1.4.0 | To-do-Section |
| `todos_entities` | string[] | alle | v1.4.0 | To-do-Listen einschränken |
| `hide_completed_todos` | boolean | `false` | v1.4.2 | Erledigte Einträge in den generierten To-do-Karten ausblenden |
| `show_persons_section` | boolean | `false` | v1.4.0 | Personen-Section |
| `show_vacuums_section` | boolean | `false` | v1.4.0 | Staubsauger-/Mähroboter-Section |
| `show_maintenance_section` | boolean | `false` | v1.4.0 | Wartungs-Section (Updates + niedrige Batterien) |

**Header-Badges**

| Option | Typ | Standard | Seit | Beschreibung |
|--------|-----|----------|------|-------------|
| `show_person_badges` | boolean | `true` | v1.4.0 | Personen-Chips im Header (auf `false` z.B. für eigene Badges) |
| `person_badge_layout` | string | `with_state` | v1.4.0 | `minimal`, `with_state` oder `with_state_and_time` |
| `power_badge_entity` | string | — | v1.4.0 | Live-Badge mit aktuellem Stromverbrauch (Sensor wählbar) |
| `show_unavailable_alert_badge` | boolean | `false` | v1.4.0 | Badge mit Anzahl nicht verfügbarer Entitäten (Auto-Hide bei 0) |
| `show_now_playing_badge` | boolean | `false` | v1.4.0 | Badge für gerade spielende Medien (Auto-Hide) |
| `show_sun_badge` | boolean | `false` | v1.4.0 | Sonnenauf-/-untergangs-Badge (benötigt `sun.sun`) |
| `show_updates_badge` | boolean | `false` | v1.4.0 | Badge mit Anzahl anstehender Updates (Auto-Hide bei 0) |
| `custom_badges` | object[] | `[]` | — | Eigene Badges im Header via YAML |

**Batterien**

| Option | Typ | Standard | Seit | Beschreibung |
|--------|-----|----------|------|-------------|
| `hide_mobile_app_batteries` | boolean | `false` | — | Mobile-App-Batterien ausblenden |
| `hide_battery_notes_entities` | boolean | `false` | v1.4.0 | Hilfs-Entitäten der Battery-Notes-Integration ausblenden |
| `battery_ignored_entities` | string[] | `[]` | v1.6.0 | Sperrliste: Batterie-Entitäten, die weder in der Batterie-Übersicht/-Zusammenfassung noch bei den kritischen Batterien der Wartung auftauchen (Suchfeld im Editor) |
| `battery_ignored_devices` | string[] | `[]` | v1.6.0 | Wie `battery_ignored_entities`, aber für ganze Geräte inkl. ihrer Untergeräte (Geräte-IDs; Suchfeld im Editor) |
| `battery_critical_threshold` | number | `20` | — | Schwellwert für kritische Batterien (%) |
| `battery_low_threshold` | number | `50` | — | Schwellwert für niedrige Batterien (%) |
| `show_area_in_battery_view` | boolean | `false` | v1.4.0 | Bereichsnamen in der Batterie-View anzeigen |
| `group_batteries_by_areas` | boolean | `false` | v1.4.0 | Batterien innerhalb jedes Status-Abschnitts (Kritisch/Niedrig/Gut) nach Bereichen gruppieren |
| `unavailable_batteries_bucket` | `critical` \| `good` | `good` | v1.4.0 | Einordnung nicht erreichbarer Batterie-Sensoren |

**Bereiche & Räume**

**Bereichsfotos** *(ab v1.4.0)* — Mit `area_display_type: picture` (Dropdown im Editor) zeigen die Bereichskarten der Übersicht das in Home Assistant hinterlegte Bereichsfoto (Einstellungen → Bereiche → Bereich bearbeiten → Bild). Bereiche ohne Foto bleiben automatisch kompakt, und pro Bereich lässt sich die globale Einstellung überschreiben (`areas_options.{id}.display_type`, Dropdown im aufgeklappten Bereich).

| Option | Typ | Standard | Seit | Beschreibung |
|--------|-----|----------|------|-------------|
| `group_by_floors` | boolean | `false` | — | Bereiche nach Etagen gliedern |
| `area_display_type` | `compact` \| `picture` | `compact` | v1.4.0 | Standarddarstellung der Bereichskarten; ohne Bereichsfoto fällt `picture` auf `compact` zurück |
| `show_alerts_on_areas` | boolean | `false` | — | Alert-Icons auf Bereichskarten |
| `show_window_alerts_on_areas` | boolean | `false` | v1.4.0 | Offene Fenster als Alert-Icon auf Bereichskarten |
| `show_switches_on_areas` | boolean | `false` | — | Schalter-Control auf Bereichskarten |
| `use_default_area_sort` | boolean | `false` | — | HA-Sortierung für Bereiche verwenden |
| `areas_display.hidden` | string[] | `[]` | — | Ausgeblendete Bereiche |
| `areas_display.order` | string[] | `[]` | — | Reihenfolge der Bereiche |
| `areas_options` | object | `{}` | — | Entity-Filterung pro Bereich |
| `areas_options.{id}.display_type` | `compact` \| `picture` | globaler Wert | v1.4.0 | Überschreibt die Darstellung für eine einzelne Bereichskarte |
| `areas_options.{id}.custom_sections` | object[] | `[]` | v1.4.0 | Eigene Section-Blöcke in der Raum-Ansicht (kompletter Section-Code, `position: top\|bottom` — siehe oben) |
| `areas_options.{id}.stacks_order` | string[] | Standard-Reihenfolge | v1.4.0 | Reihenfolge der automatisch erzeugten Raum-Blöcke (im Editor per Drag & Drop) |
| `areas_display.nav_items` | string[] | `[]` | v1.4.0 | Raum-Views, die trotz Subview-Modus in der Navigation bleiben (Pin-Button im Editor) |
| `show_ups_in_rooms` | boolean | `false` | v1.4.0 | USV-Block pro erkannter USV (NUT/apcupsd oder „USV"/„UPS" im Gerätenamen) |
| `show_energy_in_rooms` | boolean | `false` | v1.4.0 | Energie-Block (Leistung/Energie/Wasser/Gas-Sensoren) in Raum-Views |
| `room_pin_entities` | string[] | `[]` | — | Raum-Pin Entitäten |
| `room_pins_first` | boolean | `false` | v1.3.5 | Raum-Pins ganz oben statt unten im Raum anzeigen |
| `room_pins_show_state` | boolean | `false` | — | Zustand auf Raum-Pin-Kacheln anzeigen; bei Szenen hat diese Option keinen Einfluss |
| `room_pins_hide_last_changed` | boolean | `false` | — | Separaten Zeitstempel „Zuletzt geändert" auf Raum-Pins ausblenden; bei Szenen steuert diese Option den Zeitpunkt der letzten Ausführung |
| `show_locks_in_rooms` | boolean | `false` | — | Schlösser in Raum-Views |
| `show_cover_controls_in_rooms` | boolean | `true` | v1.4.0 | Hoch/Stopp/Runter-Sammel-Buttons an den Rollo- und Vorhang-Überschriften in Raum-Views (Fenster/Türen/Garagentore ausgenommen) |
| `show_scenes_section_in_rooms` | boolean | `true` | v1.6.0 | Eigener Szenen-Block in Raum-Views; abschaltbar, wenn die Szenen schon als Chips an ihrer Lichtgruppe hängen |
| `show_switches_section_in_rooms` | boolean | `false` | v1.4.0 | Schalter & smarte Steckdosen als eigener Abschnitt „Schalter & Steckdosen“ statt unter „Sonstiges“ |
| `switches_read_only_in_rooms` | boolean | `false` | v1.6.0 | Schalter & smarte Steckdosen in den Raum-Ansichten nur anzeigen: Status bleibt sichtbar, Tippen (auch aufs Icon) und Halten tun nichts und öffnen keinen Detail-Dialog (`tap_action`/`icon_tap_action`/`hold_action: none`). Reine Anzeige, kein Zugriffsschutz — über Suche, andere Ansichten oder Einstellungen bleibt das Gerät schaltbar. Gilt unter „Sonstiges“ und im eigenen Abschnitt |
| `show_buttons_in_rooms` | boolean | `false` | v1.6.0 | Tasten-Entitäten (`button`, `input_button`, z. B. IR-Fernbedienungen) als eigener Block „Tasten“ in Raum-Views; Tippen drückt die Taste, Halten öffnet den Detail-Dialog. Konfigurations-/Diagnose-Tasten bleiben draußen |
| `show_media_volume_in_rooms` | boolean | `false` | v1.6.0 | Lautstärkeregler (`media-player-volume-slider`) auf den Media-Player-Kacheln in Raum-Views, nur bei Playern mit `volume_set` und gemeldetem `volume_level`; zusammen mit den Wiedergabetasten unter einer Kachel in voller Breite |
| `show_automations_in_rooms` | boolean | `false` | — | Automationen in Raum-Views |
| `show_scripts_in_rooms` | boolean | `false` | — | Skripte in Raum-Views |
| `show_cameras_in_rooms` | boolean | `true` | v1.4.0 | Kamera-Streams in Raum-Views |
| `camera_live_toggle` | boolean | `false` | v1.4.0 | Raum-Kameras als Standbild mit Play/Stopp-Button statt automatischer Vorschau |
| `show_window_contacts_in_rooms` | boolean | `true` | v1.3.5 | Fensterkontakte (`device_class: window`, ab v1.4.2 auch `opening`) als Badges in Raum-Views |
| `show_door_contacts_in_rooms` | boolean | `true` | v1.3.5 | Türkontakte als Badges in Raum-Views |
| `show_garage_door_contacts_in_rooms` | boolean | `false` | v1.5.0 | Garagentor-Kontakte (`device_class: garage_door`) als Badges in Raum-Views (opt-in) |
| `hide_unavailable_in_rooms` | boolean | `true` | v1.4.0 | Entitäten mit Status `unavailable` beim Aufbau der Raum-Views auslassen (nur Raum-Views, Raum-Pins ausgenommen, wirkt nach dem Neuladen). `unknown` blendet nur `hide_unavailable_entities` aus, das auch in Raum-Views gilt |
| `room_visibility` | object | `{}` | v1.4.0 | Raum-Views nur bei bestimmtem Entity-Zustand anzeigen |
| `security_extra_entities` | string[] | `[]` | v1.4.0 | Zusätzliche Entitäten für die Sicherheits-View (z.B. Backofen) |

**Views & Navigation**

| Option | Typ | Standard | Seit | Beschreibung |
|--------|-----|----------|------|-------------|
| `show_summary_views` | boolean | `false` | — | Summary-Views in Navigation |
| `show_room_views` | boolean | `false` | — | Raum-Views in Navigation |
| `views_order` | string[] | — | v1.6.0 | Eigene Tab-Reihenfolge als Liste von View-Pfaden (Summary-Views, Bereichs-IDs, Pfade eigener Views). Übersicht bleibt vorne, nicht gelistete Views folgen in Standard-Reihenfolge dahinter. Hat Vorrang vor `after_view` (siehe oben) |
| `group_lights_by_floors` | boolean | `false` | — | Lichter nach Etagen gruppieren |
| `group_lights_by_areas` | boolean | `false` | v1.4.0 | Lichter nach Bereichen gruppieren |
| `nested_light_groups` | boolean | `false` | v1.3.5 | Verschachtelte Lichtgruppen aufklappbar rendern |
| `nested_light_groups_collapsed_in_rooms` | boolean | `false` | v1.6.0 | Verschachtelte Lichtgruppen auch in Raum-Views eingeklappt starten (wie in der Lichter-View). Wirkt nur mit `nested_light_groups`; der Auf-/Zuklapp-Zustand wird nicht gespeichert |
| `light_group_scene_chips_in_rooms` | boolean | `false` | v1.6.0 | Szenen einer Lichtgruppe als Schaltflächen direkt unter ihr in Raum-Views (nur farbtemperaturfähige Gruppen, Zuordnung über Integrations-Daten, wirkt auch ohne `nested_light_groups`) |
| `lights_sort_by` | `last_changed` \| `name` | `last_changed` | v1.4.0 | Lichter alphabetisch statt nach letzter Änderung sortieren |
| `group_covers_by_floors` | boolean | `false` | v1.4.0 | Rollos nach Etagen gruppieren |
| `group_covers_by_areas` | boolean | `false` | v1.4.0 | Rollos nach Bereichen gruppieren |
| `group_covers_by_state` | boolean | `true` | v1.6.0 | Rollos nach offen/geschlossen (und teiloffen) gruppieren. `false` zeigt alle Rollos einer Art (Rollos, Markisen, Fenster) in einer gemeinsamen Liste mit Sammel-Buttons zum Öffnen und Schließen; Etagen- und Bereichsgruppierung bleiben, `show_partially_open_covers` wirkt dann nicht |
| `nested_cover_groups` | boolean | `false` | v1.6.0 | Rollo-Gruppen in der Rollo-View aufklappbar mit ihren Mitgliedern darunter rendern statt flach daneben (wie `nested_light_groups`) |
| `view_visible_users` | object | `{}` | v1.4.0 | Views (Tab + Übersichts-Einstiege) nur für bestimmte HA-Benutzer anzeigen (siehe oben) |
| `section_visible_users` | object | `{}` | v1.4.0 | Übersichts-Sections nur für bestimmte HA-Benutzer anzeigen (siehe oben) |

**Eigene Inhalte**

| Option | Typ | Standard | Seit | Beschreibung |
|--------|-----|----------|------|-------------|
| `custom_cards` | object[] | `[]` | — | Eigene Karten via YAML; `target_section` wählt die Ziel-Section (Dropdown im Editor ab v1.4.0). Ist die Ziel-Section leer (z.B. keine sichtbaren To-do-Listen), bleibt sie ab v1.4.1 als Anker mit Überschrift stehen, damit die zugewiesenen Karten nicht verschwinden; per Schalter deaktivierte Sections bleiben samt Karten ausgeblendet. Ab v1.6.0 setzt `position: top` die Karte an den Anfang einer eingebauten Section (Übersicht: vor die Zusammenfassungen); Standard `bottom` wie bisher |
| `custom_cards_heading` | string | `"Eigene Karten"` | — | Überschrift der Custom Cards Section |
| `custom_cards_icon` | string | `"mdi:cards"` | — | Icon der Custom Cards Section |
| `custom_sections` | object[] | `[]` | v1.4.0 | Eigene Section-Blöcke auf der Übersicht (Key + kompletter Section-Code als YAML — siehe oben) |
| `custom_views` | object[] | `[]` | — | Eigene Views via YAML oder als Referenz auf eine View eines anderen Dashboards (`ref_dashboard` + `ref_view`, ab v1.4.0). Mit `after_view` (ab v1.4.0) lässt sich die View hinter einer beliebigen generierten View einsortieren — z.B. zwischen zwei Räumen (Wert = View-Pfad, etwa die Bereichs-ID; Dropdown im Editor). Ohne `after_view` erscheint sie wie bisher am Ende. Ein gesetztes `views_order` (ab v1.6.0) hat Vorrang |

</details>

## Fehlerbehebung

| Problem | Lösung |
|---------|---------|
| Dashboard zeigt alte Version | **Hard-Refresh:** `Cmd+Shift+R` (Mac) / `Ctrl+Shift+R` (Windows) |
| Änderungen werden nicht übernommen | In einem **Incognito-/Privat-Fenster** testen — wenn das Problem dort nicht auftritt, ist es ein Browser-Cache-Problem |
| Welche Version ist installiert? | Browser-Konsole öffnen (F12) → Meldung `Simon42 Dashboard Strategy vX.Y.Z loaded` suchen |
| Strategy-Timeout auf langsamen Verbindungen | Normal bei Slow 4G — HA hat ein festes 5-Sekunden-Limit für Custom Elements. Bei normalen Verbindungen kein Problem |

<details>
<summary>Migration von manueller Installation zu HACS</summary>

Wenn du die Strategy vorher **manuell installiert** hattest (ohne HACS) und jetzt auf HACS umsteigen willst, kann es zu einem Fehler kommen:

> `Error: Failed to execute 'define' on 'CustomElementRegistry': the name "simon42-summary-card" has already been used`

Das passiert, wenn die alte Resource-URL noch registriert ist und die JS-Datei dadurch doppelt geladen wird. So behebst du das:

1. Manuell kopierte Dateien im Ordner `www` löschen (alles inklusive des Ordners `simon42-strategy` kann weg)
2. Alte Resource entfernen: **Einstellungen → Dashboards → Drei Punkte (⋮) → Ressourcen** — die alte URL (ohne `hacsfiles` im Pfad) löschen
3. Home Assistant neu starten
4. HACS-Repo über den Button oben hinzufügen und installieren
5. Home Assistant neu starten
6. Browser-Cache leeren (`Cmd+Shift+R` / `Ctrl+Shift+R`)

</details>

## Sprache / Language

Die Strategy erkennt automatisch die Sprache aus deinen Home Assistant Einstellungen (**Einstellungen → Allgemein → Sprache**). Aktuell unterstützt:

| Sprache | Status |
|---------|--------|
| 🇩🇪 Deutsch | Vollständig |
| 🇬🇧 English | Vollständig |
| 🇭🇺 Magyar | Vollständig *(ab v1.4.2)* |
| 🇵🇱 Polski | Vollständig *(ab v1.4.2)* |
| 🇷🇺 Русский | Vollständig *(ab v1.3.5)* |
| 🇸🇰 Slovenčina | Vollständig *(ab v1.5.1)* |
| 🇸🇦 العربية | Vollständig |

**Weitere Sprachen hinzufügen:** Erstelle eine neue Datei `src/translations/<code>.json` (z.B. `fr.json`) nach dem Muster von `en.json`, registriere sie in `src/utils/localize.ts` und `scripts/lint-translations.mjs` und öffne einen Pull Request. Führe anschließend `node scripts/lint-translations.mjs`, Tests und Build aus.

## Contributing

Issues und Pull Requests sind willkommen! Bitte teste PRs gründlich in einem lokalen HA-Setup.

**Neue Übersichts-Section beisteuern?** Seit v1.4.0 sind die Sections registry-getrieben: Builder-Datei in `src/sections/` anlegen, einen Eintrag in `src/sections/section-registry.ts` ergänzen, den Builder in `views/OverviewViewStrategy.ts` verdrahten, Übersetzungen ergänzen — Editor-Panel, Toggle, Dropdown und Sortierung kommen automatisch. Das vollständige Rezept steht in der [CLAUDE.md](CLAUDE.md#adding-a-new-overview-section).

**Mit KI-Unterstützung entwickeln?** Das Repo bringt einen Entwicklungs-Skill mit: [`.claude/skills/strategy-dev/SKILL.md`](.claude/skills/strategy-dev/SKILL.md) destilliert die Arbeitsweise, mit der diese Strategy entwickelt wird — Architektur-Leitplanken, Kreuzauswirkungs-Check, Qualitäts-Gates und die typischen Fallen. Wer mit [Claude Code](https://claude.com/claude-code) im Repo arbeitet, bekommt den Skill automatisch geladen; bei anderen KI-Tools die Datei (zusammen mit der [CLAUDE.md](CLAUDE.md)) einfach als Kontext mitgeben. Die Nutzung ist optional — sie hilft aber, dass KI-generierte PRs den Qualitätsmaßstäben des Projekts entsprechen.

<details>
<summary>Architektur</summary>

### Code-Split Bundles

**TypeScript** (ES2020, strict) → **Webpack** → Code-Split Chunks:

| Chunk | Größe | Inhalt |
|-------|-------|--------|
| main | ~6 KB | Entry Point, Custom Element Registrierung |
| lit | ~16 KB | Lit Framework (shared) |
| core | ~125 KB | Registry, Utils, Translations, Overview, Custom Cards |
| views | ~24 KB | Lichter, Rollos, Sicherheit, Batterien, Klima, Raum-Detail |
| editor | ~145 KB | Konfigurations-UI (nur bei Bedarf geladen) |

### Performance-Design

Die Strategy folgt denselben Patterns wie HA's offizielle Home- und Areas-Strategien:

- **Pre-filtered Area-Controls:** Area-Cards bekommen nur Controls die im Raum tatsächlich existieren, nicht pauschal alle.
- **Pre-resolved Views:** Alle Views werden in `generate()` vollständig aufgelöst statt als Strategy-Stubs zurückgegeben.
- **Eager Chunk Loading:** JS-Chunks werden sofort beim Laden des Entry-Points gestartet, nicht erst wenn `generate()` aufgerufen wird.
- **Reaktive Custom Cards:** LitElement mit `willUpdate()` — nur relevante State-Änderungen lösen Re-Renders aus.
- **Tile-Card-Pooling:** DOM-Elemente werden wiederverwendet statt neu erstellt.

</details>

## Lizenz

**Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)**

- **Teilen & Bearbeiten** erlaubt
- **Namensnennung** erforderlich
- **Nicht kommerziell** — Für kommerzielle Nutzung: **[Kontaktformular](https://www.simon42.com/contact/)**
- **Weitergabe unter gleichen Bedingungen**

Siehe LICENSE-Datei für vollständige Details.

## Credits

- Home Assistant Community
- [js-yaml](https://github.com/nodeca/js-yaml) (MIT) — YAML-Parser
- **Claude** (Anthropic) — Co-Entwickler und Nachtschicht-Begleiter

## Support

- **[GitHub Issues](https://github.com/TheRealSimon42/simon42-dashboard-strategy/issues)**
- **[simon42 Community](https://community.simon42.com/)**

---

**Entwickelt mit Leidenschaft für die Home Assistant Community**
