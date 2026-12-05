# Plan: dark mode

Stand: der Code ist noch unverändert. `docs/spec.md` beschreibt bereits das Ziel nach dem Merge. Der Plan folgt `intent.md` und `spec.md`. Die Farben kommen aus den Tokens in `frontend/src/styles.css`.

## Dateien, die sich ändern

**Tokens und Theme**

- `frontend/src/styles.css`: Dark-Werte auf `[data-theme="dark"]`, neue Tokens für Raster (`--color-grid` ist schon da, Dark-Wert fehlt) und Bar-Soft. Light-Werte bleiben unverändert.
- `frontend/src/crm/charts/stageColors.ts`: Hex-Werte entfallen. Die Farben kommen aus den Tokens, damit Recharts im Dark Mode mitgeht.
- `frontend/index.html`: kleines Inline-Skript vor dem ersten Paint setzt `data-theme` aus dem Speicher. Verhindert ein Aufblitzen.
- `frontend/src/main.tsx`: Theme beim Start anwenden, falls das Skript nicht gelaufen ist.

**Neu**

- `frontend/src/lib/theme.ts`: lesen, speichern und anwenden der Auswahl. Fällt auf Light zurück, wenn der Speicher nicht verfügbar ist.
- `frontend/src/components/ThemeToggle.tsx`: Sonne/Mond-Button mit Beschriftung für Screenreader.
- `e2e/theme.spec.ts`: Toggle, Persistenz nach Reload, Default Light.
- `docs/changes/dark-mode/` Screenshots: Dashboard und Pipeline in beiden Modi.

**Eingebunden**

- `frontend/src/components/Shell.tsx`: Toggle rechts neben dem Datum in der Top-Bar.
- `frontend/src/components/Icon.tsx`: Sonne und Mond, falls nicht vorhanden, sonst lucide-react. Keine neue Dependency.
- Sonner-Toaster (Ort in `App.tsx` oder `Shell.tsx` prüfen): Theme-Prop an den Modus koppeln.

**Farbe im Code, je nach Stelle zu prüfen**

- `frontend/src/crm/charts/RevenueChart.tsx`, `DealsWonChart.tsx`, `SalesFunnel.tsx`, `PipelineBand.tsx`, `ChartTooltip.tsx`: Linien, Balken, Raster, Text.
- `frontend/src/crm/board/Column.tsx`, `DealCard.tsx`: Late-Tint, Won-Spalte, Schatten beim Ziehen.
- `frontend/src/crm/StageChip.tsx`, `frontend/src/components/Chip.tsx`: nur prüfen, Tokens sollten schon greifen.

**Tests und Doku**

- Neue Unit-Tests: `lib/theme.test.ts`, `components/ThemeToggle.test.tsx`, Kontrast-Test (siehe Proof).
- `e2e/quality.spec.ts`: Konsolenfehler-Prüfung auch im Dark Mode.
- `docs/STATUS.md`: Änderung festhalten.
- `docs/spec.md`: bereits angepasst. Nach der Umsetzung gegen den Code prüfen.

## Reihenfolge der Arbeit

**Phase 0: Ausgangslage sichern**

1. `npm run check` auf dem Stand vor der Änderung laufen lassen. Das ist die Basislinie.
2. Light-Screenshots von Dashboard und Pipeline machen. Sie dienen später als Vergleich, damit Light unverändert bleibt.

**Phase 1: Tokens und Theme-Logik**

3. Dark-Werte in `styles.css` ergänzen. Light-Werte nicht anfassen.
4. Hex-Werte aus `stageColors.ts` auf Tokens umstellen.
5. `lib/theme.ts` mit Tests schreiben: lesen, speichern, anwenden, Fallback.
6. Inline-Skript in `index.html` und Anwenden in `main.tsx`.

**Phase 2: Toggle**

7. `ThemeToggle` mit Beschriftung und Tastaturbedienung bauen.
8. Toggle in `Shell.tsx` einfügen, neben dem Datum.
9. Sonner-Theme an den Modus koppeln.

**Phase 3: Oberflächen im Dark Mode prüfen und nachziehen**

10. Charts: Linie, Balken, Funnel, Band, Tooltip, Raster.
11. Pipeline: Spalten, Karten, Late-Tint, Won-Spalte, Schatten beim Ziehen.
12. Tabellen, Detailseiten, Timeline, Dialoge, Meldungen, Leerzustände.
13. Jede Seite im Dark Mode durchklicken und gegen den Spec-Abschnitt "Visual design" abgleichen.

**Phase 4: Tests**

14. Unit-Tests ergänzen, bis die Abdeckung von 80 % weiter erfüllt ist.
15. `e2e/theme.spec.ts` schreiben.
16. `e2e/quality.spec.ts` um den Dark Mode erweitern.

**Phase 5: Abschluss**

17. Screenshots beider Modi für Dashboard und Pipeline in `docs/changes/dark-mode/` ablegen.
18. Light-Screenshots mit der Basislinie vergleichen. Abweichungen sind ein Fehler, außer sie stammen vom Toggle selbst.
19. `docs/STATUS.md` aktualisieren.
20. `npm run check` bis zum Grünwerden laufen lassen.

## Risiken

- **Tailwind-Tokens:** Wird `@theme inline` verwendet oder sind Werte fest eingebacken, greifen die Dark-Overrides nicht. Vor allem prüfen, ob die Utilities `var(--color-*)` referenzieren.
- **Recharts und SVG:** Farben als Attribute mit `var()` funktionieren nicht überall. Im Zweifel die Farbe zur Laufzeit aus dem Theme lesen oder über CSS-Klassen setzen. Das ist die größte technische Unsicherheit.
- **Flackern:** Ohne das Inline-Skript startet die Seite kurz im Light Mode. Das Skript muss vor dem ersten Paint laufen.
- **Light darf sich nicht ändern:** Ein Token, das versehentlich zentral umbenannt wird, verändert Light. Der Screenshot-Vergleich aus Phase 0 fängt das ab.
- **Kontrast:** Die Dark-Werte sind gemessen, aber nicht aus dem Brand-Skill. Muted ink, Panel, Late-Tint und Raster sind eigene Vorschläge. Sie müssen im Browser geprüft werden, nicht nur auf dem Papier.
- **Won:** Die Abweichung (Sea Mist statt Midnight) betrifft mehrere Stellen. Jede muss auf Sea Mist umgestellt werden, sonst verschwindet Won im Dark Mode.
- **Speicher nicht verfügbar:** Private Fenster oder blockierter Speicher dürfen die App nicht stören. Es gilt Light.
- **Neue Abhängigkeiten:** Keine. Falls doch eine nötig wäre, vorher nachfragen.
- **Komplexität:** Max. 15 pro Funktion. Der Toggle und das Theme bleiben klein.
- **Screenshots:** Die Beispieldaten hängen am Tagesdatum. Für stabile Bilder die Zeit einfrieren oder den Stand mit Datum dokumentieren.
- **Zeitaufwand:** Ein weiterer E2E-Test verlängert `npm test` nur wenig. Der Stress-Test bleibt unberührt.

## Proof

**Unit-Tests (Vitest)**

- `lib/theme.test.ts`: Default ist Light. Gespeicherte Auswahl wird gelesen. Wahl wird gespeichert. Anwenden setzt `data-theme`. Speicher wirft einen Fehler: Light, ohne Absturz.
- `components/ThemeToggle.test.tsx`: Beschriftung wechselt zwischen "Switch to dark mode" und "Switch to light mode". Klick wechselt den Modus. Per Tastatur bedienbar.
- `styles` Kontrast-Test: liest die Token-Werte beider Modi aus `styles.css` und prüft die Paare aus `spec.md`. Mindestens 4,5:1 für Text, 3:1 für Fokusring. Das hält Spec und CSS zusammen.
- `crm/charts/stageColors` oder Chart-Tests: Won im Dark Mode ist Sea Mist, nicht Midnight.
- Bestehende Tests bleiben grün, besonders `layout.test.ts`, `Dashboard.test.tsx` und `Pipeline.test.tsx`.

**End-to-End (Playwright), `e2e/theme.spec.ts`**

- Erster Besuch: Light, `data-theme` ist nicht "dark".
- Toggle klicken: Dark, Seite bleibt auf derselben Adresse.
- Nach Reload: Dark bleibt.
- Auf jeder Section (Dashboard, Organizations, Contacts, Deals, Pipeline) ist der Toggle vorhanden und wirkt.
- Dialog öffnen (z. B. Add deal) im Dark Mode: Dialog folgt dem Modus.
- Toggle per Tastatur: Fokus und Enter wechseln den Modus.

**End-to-End, bestehende Tests erweitert**

- `e2e/quality.spec.ts`: keine Konsolenfehler im Dark Mode auf allen Sections.
- Die bestehenden Tests laufen unverändert in Light, so ist der Light-Default belegt.

**Manuelle Prüfung und Screenshots**

- Dashboard und Pipeline in beiden Modi unter `docs/changes/dark-mode/` abgelegt (Success criterion 3).
- Light-Screenshots gegen die Basislinie aus Phase 0 vergleichen: keine Abweichung außer dem Toggle.
- Jede Section im Dark Mode mit der Spec abgleichen, besonders Won, Late, Charts und Dialoge.

**Gesamtprüfung**

- `npm run check` läuft grün (Success criterion 1).
