# Intent: dark mode

## Problem

Accountable hat nur einen light mode und mache preferrieren einen dark-mode.

## Proposed outcome

Dark-mode mit einem Toggle auf jeder seite über alle sections.

## Constraints

- Light mode bleibt default der app. Speichere die auswahl.
- Light mode soll unverändert bleiben bis auf das Toggle
- Farbein bleiben als tokens an einer stelle mit keinen verrückten overrides
- beachte contrast rules in spec.md
- Charts, Dialoge und Nachrichten folgen auch dem Dark-mode
- Keine neuen dependencies ausser es macht wirklich sinn. dann rücksprache halten.

## Not in this change

- Dark-mode des Endgeräts folgen
- Phone layout

## Success criteria

1. npm run check erfolgreich.
2. Neuer E2E test, der prüft, dass das toggle funktioniert und die auswahl nach einem reload übernimmt.
3. Screenshot von dem dashboard und der pipeline mit beiden modes in docs/changes/dark-mode/ abgelegt

## Decisions

- **Toggle:** Icon-Button (Sonne/Mond) in der Top-Bar, rechts neben dem Datum, auf jeder Seite gleich.
- **Spec:** `docs/spec.md` wird im selben Change angepasst. Dark Mode fliegt aus "Not built", N3 und "Visual design" gelten für beide Modi, und die Dark-Tokens kommen in die Farbtabelle.
- **Farben:** Der Agent schlägt die Dark-Farben vor. Brand-Farben für Stages und Charts bleiben. Kontrast wird gegen die Regeln in `spec.md` geprüft und in den Tokens dokumentiert.
