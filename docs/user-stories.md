# Ideen als User Stories

Stand 22.12.2026 · Grundlage: Branch `feature/zwischenstand`, der auf `main` aufbaut (Datenbank unverändert bis Migration 016) · In der echten App ist die Migration 016 seit dem 22.12.2026 eingespielt · Neu am 22.12.2026: auf der Seite „Vergleichen“ der Zwischenstand, die Historie je Song (damit ist E13 erledigt, das aus dem Zwischenstand entstanden war) und, auf Wunsch und ohne eigene Story, Vorschläge für andere Sterne auch dann, wenn ein Song fast alles gewinnt oder verliert, und die Auswahl, welche Stufen gerade verglichen werden · Ebenfalls am 22.12.2026: Reinhören in den Top 5 und Top 5 für Monat, Quartal und Jahr (auf Wunsch, ohne eigene Story); F3 ist damit erledigt, F1 und F2 sind kleiner geworden, siehe [Prüfungen vom 22.12.2026](#prüfungen-vom-22122026) · Neu am 25.11.2026: die Top 5 der Woche mit Honorable Mentions und daraus Block F, siehe [Prüfungen vom 25.11.2026](#prüfungen-vom-25112026) · Umgesetzt und deshalb entfernt: A1–A7, A9, A13, A15 und A16 (je ein Commit, inzwischen in `main`) sowie E3 (Branch `feature/vergleichen`), E6 (Branch `feature/stimmungsfeld`) und E8 (Branch `feature/merkmale`). Dabei neu entstanden: A18–A21, B6 und C9, siehe auch [Prüfungen vom 21.11.2026](#prüfungen-vom-21112026), aus E3 die Fünferrunde E12, siehe [Prüfungen vom 24.11.2026](#prüfungen-vom-24112026); was E6 aufgeworfen hat, steht dort und bei E7, B1, B3 und E10, was E8 aufgeworfen hat, dort und bei B4, B6, D2, D3, E9 und E11. Neu am 23.11.2026: Block E „Bewerten und Einordnen“ aus dem [Befund vom 23.11.2026](#befund-vom-23112026).

Die Stories sind nach Bereichen gruppiert, der Schwerpunkt liegt auf **Song hinzufügen**. Jede Story hat eine Priorität (hoch / mittel / niedrig) und eine grobe Größe:

- **S**: ein überschaubarer Schritt, meist nur Oberfläche oder ein Endpunkt
- **M**: mehrere Teile (Oberfläche, API, eventuell Migration, Tests)
- **L**: eigener kleiner Arbeitsablauf mit Verarbeitung im Hintergrund

## Überblick

| ID | Story | Priorität | Größe |
|---|---|---|---|
| | **Song hinzufügen** | | |
| A8 | Bessere Trefferliste der Online-Suche | mittel | S–M |
| A10 | Viele Songs auf einmal: Textliste oder CSV | mittel | L |
| A11 | Album oder Interpret durchgehen | mittel | M |
| A12 | Beim Anlegen direkt in Playlists legen | mittel | S |
| A14 | YouTube-Importe aus dem iTunes-Katalog vervollständigen | mittel | M |
| A17 | Apple-Music-Playlist per Link übernehmen | mittel | M |
| A18 | YouTube-Links: Rückfall über die Suche von YouTube Music (Entscheidung offen) | niedrig | S–M |
| A19 | Entwurf eines neuen Songs fortsetzen | niedrig | S |
| A20 | Aus anderen Apps direkt in die Merkliste teilen | niedrig | M |
| A21 | Tonart und „Explicit“ für vorhandene Songs nachtragen | mittel | S–M |
| | **Bibliothek pflegen** | | |
| B1 | Schnell nachpflegen, Song für Song | hoch | M |
| B2 | Kategorie „Mitsingen“ in die neue Skala überführen | hoch | S |
| B3 | Mehr Filter, Sortierungen und Spalten in der Songliste | mittel | M |
| B4 | Mehrere Songs auf einmal bearbeiten | mittel | M |
| B5 | Playlists eines Songs sehen, Song zu Playlist hinzufügen | mittel | S |
| B6 | Genre-Erkennung: Stimmungs-Tags nicht als Genre werten | mittel | S |
| | **Playlists und Generator** | | |
| C1 | Tempo (BPM) im Generator | mittel | S |
| C2 | Songs im Vorschlag festhalten | mittel | S |
| C3 | Mehr Abwechslung zwischen Playlists | mittel | S |
| C4 | Playlist ausgehend von einem Song | mittel | M |
| C5 | Playlist per Ziehen umsortieren | mittel | S |
| C6 | Energie- und Tempoverlauf einer Playlist | niedrig | S |
| C7 | Playlist auffrischen, Verknüpfung behalten | niedrig | S |
| C8 | Intelligente Playlists | niedrig | M–L |
| C9 | Harmonische Übergänge nach Tonart | niedrig | M |
| | **Kategorien, Auswertung, Betrieb** | | |
| D1 | Sicherung aus der App und automatisch | hoch | M |
| D2 | Kategorien innerhalb einer Art sortieren | niedrig | S |
| D3 | Kategorien zusammenführen | niedrig | S |
| D4 | Auswertung anklickbar | mittel | S |
| D5 | Nur neue „Mag ich“-Videos zeigen | niedrig | S |
| D6 | Zugriff aus dem Heimnetz absichern | niedrig | S |
| | **Bewerten und Einordnen** | | |
| E1 | Generator: Songs mit vielen Kategorien nicht bevorzugen | hoch | S |
| E2 | Sternstufen als Verhalten, mit Beispielsongs | hoch | S |
| E4 | Pause für abgenutzte Songs | mittel | S |
| E5 | Nachbewerten: Bewertungen aktuell halten | mittel | M |
| E7 | Stimmung vorschätzen, Stimmungs-Kategorien ablösen | hoch | M |
| E9 | Anlässe als Regel oder handverlesene Liste | mittel | M |
| E10 | Ähnliche Songs im Dialog als Vorlage | mittel | S–M |
| E11 | Kategorien prüfen und Auffälligkeiten zeigen | mittel | M |
| E12 | Fünferrunde: fünf Songs einer Stufe auf einmal ordnen | niedrig | S–M |
| | **Top 5** | | |
| F1 | Top 5 am Stück abspielen, als Playlist behalten, teilen | mittel | S |
| F2 | Dauerbrenner: Bestenliste über alle Wochen | niedrig | S |

## Empfohlene Reihenfolge

1. **Vor dem nächsten Update der echten App:** D1 (Sicherung). Live ist seit dem 22.12.2026 die Migration 016 eingespielt; Zwischenstand, Historie, die neuen Vorschläge und die Auswahl der Stufen bringen keine weitere mit.
2. **Schnelle Gewinne:** B2, C1, B6 und A21, dazu E1 und E2. Klein, sofort spürbar; A21 füllt die neuen Angaben aus A15 für alle vorhandenen Songs, E1 hält Songs mit vielen Kategorien aus fast jeder Playlist heraus, E2 macht die Sterne eindeutiger.
3. **Bibliothek vollständig machen:** B1 (Mitsingen und Sprache fehlen allen bisherigen Songs). Dieselben Karten nutzen später E5 und E7.
4. **Einordnen neu aufstellen:** Als Nächstes E7: Das Stimmungsfeld (E6) ist da, aber erst 34 der 130 Songs haben eine Stimmung (Stand 21.12.2026), und die Stimmungs-Kategorien sollen abgelöst werden. E8 ist umgesetzt; dazu passen jetzt D3 („wütend“ und „agressiv“) und E9 (nach C1). E10 und E11 runden ab.
5. **Bewertung über die Zeit:** E4 und E5 (E3 ist umgesetzt); E12, wenn das Vergleichen zu lange dauert.
6. Danach nach Lust und Laune: A10 mit A17, A11, A8, B3/B4, C2 bis C5; für die Top 5 zuerst F1, F2, wenn ein paar Wochen zusammengekommen sind.
7. **Entscheidung offen:** A18 (inoffizielle Schnittstelle von YouTube Music). Zu E6 entschieden am 24.11.2026: Die Skala löst die Stimmungs-Kategorien ab (mit E7).

## Für alle Stories

- **Online-Dienste:** Wie bei Tempo und Genres wird nur ein Treffer übernommen, bei dem Titel und Interpret passen (Regeln in `backend/src/services/songMatching.ts`, für Dubletten gespiegelt in `frontend/src/lib/songMatching.ts`), und nur in leere Felder. Selbst eingetragene Werte bleiben. Jeder neue Dienst kommt in den README-Abschnitt „Was nach außen geht“. Fällt ein Dienst aus, funktioniert alles andere weiter.
- **Datenbank:** Neue Spalten oder Tabellen kommen als neue Migration; die nächste freie Nummer ist 017.
- **Platz innerhalb einer Stufe:** Seit E3 liefert `GET /api/comparisons/ranking` für jeden Song Platz, Größe der Stufe, die Sterne samt Platz (`rankedRating`, wie der Generator rechnet), die Bilanz (`won`, `drawn`, `lost`) und Vorschläge für andere Sterne; in der Oberfläche hält ihn `useRankingBySong`. Songs mit demselben Stand haben genau dieselbe `strength` und teilen sich die Plätze `place` bis `placeTo`. Die Rangliste über beliebige Songs, auch die ohne Sterne, baut `standingsOf` in `frontend/src/lib/standings.ts`.
- **Einzelne Vergleiche:** `GET /api/comparisons?songId=…` liefert alle Vergleiche eines Songs (`useComparisonsOf`), `PATCH /api/comparisons/:id` ändert eine Antwort, die danach wie eine von heute zählt. Wie ein Vergleich aus Sicht eines der beiden Songs ausging, rechnen `outcomeOf`, `resultFor` und `opponentOf` in `frontend/src/lib/ranking.ts`. Ansehen und ändern lassen sie sich im `ComparisonHistoryDialog`, der sich von überall öffnen lässt.
- **Auswahl nach Stufen:** Die Knöpfe „Alle“, „5 ★“ … „Ohne Sterne“ sind `LevelChips`, die Regeln dazu stehen in `frontend/src/lib/levels.ts`: im Zwischenstand eine Stufe, beim Vergleichen mehrere (`toggleLevel`, gemerkt im Browser unter `vergleichen.stufen`). `GET /api/comparisons/next?levels=5,4,unrated` liefert dann nur Paare daraus. Songs ohne Sterne treten immer gegen welche mit Sternen an.
- **Reinhören in Listen:** `SongPreviewButton` und `SongPreviewVideo` brauchen dieselbe Kennung `spot`, sobald ein Song mehrfach auf der Seite stehen kann, etwa in einem Dialog über einer Liste. Sonst öffnet sich das YouTube-Video an allen Stellen.
- **Stimmungsfeld:** Seit E6 hat jeder Song eine Stimmung (`mood`, 1 düster bis 5 euphorisch, darf fehlen). Die neun Bereiche („fröhlich“: Stimmung 4–5 bei Energie 3 …) stehen mit Namen und Grenzen nur in `frontend/src/lib/moodField.ts` (`MOOD_REGIONS`, `regionOf`, `regionCriteria`, `regionOfCriteria`). Das Feld im Song-Dialog ist `MoodField`, das Wärmefeld der Auswertung `HeatGrid` in `charts.tsx`; beide lassen sich wiederverwenden.
- **Arten der Kategorien:** Seit E8 hat jede Kategorie eine Art (`kind`: `feature` Merkmal, `occasion` Anlass, `mood` Stimmung), eine Beschreibung und bis zu drei Beispielsongs (`exampleSongIds`). Gruppieren, Mitzählen und die Höchstzahl stehen in `frontend/src/lib/categoryKinds.ts`, die Anzeige nach Art in `CategoryGroups`. Einstellungen der App liegen in der Tabelle `settings` (`GET`/`PATCH /api/settings`, bisher die Höchstzahl der Merkmale).
- **Navigation:** Mit „Top 5“ hat sie acht Punkte. Unter 520 px Breite, also auf Handys, steht sie in zwei Reihen zu je vier Punkten (ohne Logo), darüber in einer Zeile. Ein neunter Punkt bräche dieses Raster; neue Seiten wie das Nachbewerten (E5) besser von vorhandenen Seiten aus öffnen. Mehrere Ansichten einer Seite, jede mit eigener Adresse, schaltet `ViewTabs` um (Top 5, Vergleichen).
- **Top 5:** Tabelle `top5_songs` mit dem Montag der Woche und der Position (1 bis 5 die Top 5, 6 bis 15 die Honorable Mentions); `GET /api/top5` liefert alle Wochen, `PUT /api/top5/:week` ersetzt eine. Monat, Quartal und Jahr rechnet die Oberfläche aus den Wochen (`frontend/src/lib/top5Periods.ts`, Kalender in `periods.ts` und `weeks.ts`); nur Anpassungen von Hand stehen in `top5_period_songs` (`GET /api/top5/periods`, `PUT /api/top5/periods/:kind/:start`). Rangliste, Bewegungen und Auswahl stehen in `frontend/src/lib/top5.ts`, die gemeinsame Oberfläche in `Top5Ranking` und `Top5Parts`.
- **Reinhören:** `SongPreviewButton` und `SongPreviewVideo` machen aus jeder Liste mit Songs der Bibliothek eine zum Anhören: Hörprobe von Apple, sonst YouTube. Was gerade läuft, hält `frontend/src/lib/preview.ts` fest; Listen rufen beim Verlassen `stopPreview` auf.
- **Aufträge über die ganze Bibliothek:** `LibraryJobs` mit `/api/jobs` (seit A5 und A7) übernimmt Fortschritt, Anhalten und die Fundliste; die Oberfläche hält `useLibraryJob`. Für A10, A14 und A21 wiederverwenden.
- **Tests:** API-Tests laufen nur gegen die Test-Datenbank des getrennten Stacks (`-p musiktest`, Port 5433), nie gegen die echte Bibliothek auf Port 8090.

---

## A · Song hinzufügen

### A8 · Bessere Trefferliste der Online-Suche

Priorität mittel · Größe S–M

> Als Nutzer möchte ich in der Trefferliste schneller die richtige Fassung finden, damit ich nicht versehentlich Karaoke-, Cover- oder Sampler-Versionen übernehme.

**Akzeptanzkriterien**

1. Die Suche startet von selbst, sobald man kurz (etwa 400 ms) nicht tippt und mindestens drei Zeichen eingegeben hat. Enter sucht weiterhin sofort.
2. Mit den Pfeiltasten wählt man einen Treffer, Enter übernimmt ihn.
3. Treffer tragen weitere Kennzeichen neben „Schon in deiner Bibliothek“: „Sampler“, „Live“, „Remix“, „Explicit“.
4. Karaoke-, Tribute- und Cover-Fassungen („Karaoke“, „Originally Performed by“, „Made Famous by“, Interpret passt nicht zur Suche) rutschen ans Ende.
5. Unter der Liste lädt „Mehr Treffer“ weitere (heute fest 12).

**Hinweise zur Umsetzung**

- Die iTunes-Antwort enthält schon `collectionArtistName` (bei Samplern „Various Artists“), `trackId` und `collectionId`; `mapItunesTrack` übernimmt sie bisher nicht. „Explicit“ bringt der Treffer seit A15 als `explicit` mit.
- `isOtherVersion` aus `songMatching.ts` erkennt Remix, slowed usw. bereits.
- Die iTunes-API erlaubt nur etwa 20 Anfragen pro Minute. Deshalb die Verzögerung beim Tippen und keine Suche pro Tastendruck.

### A10 · Viele Songs auf einmal: Textliste oder CSV

Priorität mittel · Größe L

> Als Nutzer möchte ich eine Liste von Songs (aus einer Notiz, einer Tabelle oder einem Export) auf einmal übernehmen, damit ich größere Mengen nicht einzeln suchen und anlegen muss.

**Akzeptanzkriterien**

1. Neben „Song hinzufügen“ gibt es **„Mehrere hinzufügen“**.
2. **Textliste:** ein Song pro Zeile. Erkannt werden „Interpret – Titel“, „Interpret - Titel“, „Titel von Interpret“, „Titel by Interpret“, Tabulator-getrennte Spalten und Links (wie im Suchfeld des Song-Dialogs).
3. **CSV:** Die eigene Exportdatei der App wird vollständig wieder eingelesen (Kategorien über ihren Namen, Bewertung, Energie, Mitsingen, Tonart, Explicit, Sprache, Links, Notizen). Bei fremden CSV-Dateien ordnet man die Spalten einmal zu (Titel, Interpret, Album …).
4. Die App sucht jede Zeile im iTunes-Katalog und zeigt eine Prüfliste wie beim YouTube-Import: Eingabezeile, bester Treffer (Cover, Titel, Interpret, Album, Jahr) und ein Status: **eindeutig** (angehakt), **unsicher** (Auswahl unter mehreren Treffern), **nicht gefunden** (so übernehmen oder weglassen), **schon in der Bibliothek** (nicht angehakt).
5. Gemeinsame Kategorien für alle neuen Songs sind wählbar, wie beim YouTube-Import.
6. „23 Songs übernehmen“ legt die Songs an. Tempo, Genres, Jahr und YouTube-Links (wie im Song-Dialog über Wikidata und MusicBrainz) werden im Hintergrund nachgetragen.
7. Danach führt **„Jetzt einordnen“** direkt in B1, und zwar nur mit diesen Songs.
8. Bis zu 200 Zeilen pro Durchgang. Die Suche zeigt ihren Fortschritt, und man darf die Seite währenddessen verlassen.

**Hinweise zur Umsetzung**

- Wegen der iTunes-Grenze (etwa 20 Anfragen pro Minute) als Auftrag im Backend mit Fortschritt (`LibraryJobs`, `/api/jobs`). 200 Zeilen dauern damit rund 10 Minuten. Links in der Liste erkennt `parseMusicLink` (`linkLookup.ts`).
- Die Prüfliste des YouTube-Imports (`YoutubeImportPage.tsx`) sollte ein gemeinsamer Baustein werden, damit A10 und A11 dieselbe Oberfläche nutzen.
- **Apple-Music-Playlists, geprüft am 20.11.2026:** Die Apple-Music-App für Windows kann keine Playlists exportieren. Apples Anleitung für die Windows-App hat dazu kein Kapitel, Nutzer in der Apple Community bestätigen das, und iTunes verwaltet neben den neuen Apps nur noch Podcasts und Hörbücher. Den Export als Textdatei gibt es nur noch in der Musik-App auf dem Mac („Ablage → Mediathek → Playlist exportieren“). Unter Windows ist A17 der bessere Weg (Playlist über ihren Teilen-Link übernehmen).
- Der CSV-Import sollte außerdem Dateien von Fremddiensten wie TuneMyMusic („Apple Music to File“) verstehen. Dafür braucht der Dienst allerdings Zugriff auf das Apple-Music-Konto; kostenlos laut einem Testbericht bis 500 Songs.

### A11 · Album oder Interpret durchgehen

Priorität mittel · Größe M

> Als Nutzer möchte ich von einem Treffer aus das ganze Album oder die bekanntesten Songs des Interpreten sehen und mehrere auf einmal übernehmen, damit ich ein Lieblingsalbum in einem Schritt erfasse.

**Akzeptanzkriterien**

1. In der Trefferliste und auf der Karte der Schnellerfassung gibt es „Ganzes Album“ und „Mehr von diesem Interpreten“.
2. „Ganzes Album“ zeigt die Titelliste (Nummer, Titel, Dauer). Songs, die schon in der Bibliothek sind, sind markiert und nicht wählbar.
3. „Mehr von diesem Interpreten“ zeigt seine bekanntesten Songs aus dem Katalog, ebenfalls mit Markierung.
4. Mehrfachauswahl, gemeinsame Kategorien und Übernahme wie in A10. Der gerade bearbeitete Song wird mit seinen Eingaben normal gespeichert.

**Hinweise zur Umsetzung**

- iTunes: `lookup?id=<collectionId>&entity=song` liefert die Titelliste; Songs eines Interpreten über `search?term=…&entity=song&attribute=artistTerm`.

### A12 · Beim Anlegen direkt in Playlists legen

Priorität mittel · Größe S

> Als Nutzer möchte ich einen neuen Song schon im Dialog einer oder mehreren Playlists hinzufügen, damit ich nicht danach zur Playlist wechseln und ihn dort suchen muss.

**Akzeptanzkriterien**

1. Im Dialog gibt es „Zu Playlists hinzufügen“ mit einer Auswahl der gespeicherten Playlists (zuletzt geänderte zuerst, mit Suchfeld).
2. Beim Speichern wird der Song ans Ende jeder gewählten Playlist gehängt.
3. Bei „Speichern & weiterer Song“ bleibt die Auswahl für den nächsten Song stehen. So lässt sich eine Playlist in einem Rutsch füllen.
4. Beim Bearbeiten zeigt dieselbe Stelle, in welchen Playlists der Song schon ist (siehe B5).
5. Ist eine Playlist mit YouTube verknüpft, steht dabei: „Kommt beim nächsten Abgleich auf YouTube“.

**Hinweise zur Umsetzung**

- Statt die ganze Songliste der Playlist per `PUT` zu ersetzen, besser ein Endpunkt zum Anhängen (`POST /api/playlists/:id/songs`) oder `playlistIds` beim Speichern des Songs in derselben Transaktion.

### A14 · YouTube-Importe aus dem iTunes-Katalog vervollständigen

Priorität mittel · Größe M

> Als Nutzer möchte ich, dass aus YouTube übernommene Songs automatisch Album, Jahr, Cover und Apple-Music-Link bekommen, damit sie genauso vollständig sind wie von Hand angelegte.

**Heute:** Übernommene Videos bekommen Titel, Interpret, Dauer des Videos, YouTube-Link und das Vorschaubild des Videos als Cover. Tempo und Genres werden nachgetragen, Album, Jahr und Apple-Music-Link bleiben leer.

**Akzeptanzkriterien**

1. Nach einem YouTube-Import sucht die App im Hintergrund jeden neuen Song im iTunes-Katalog und übernimmt einen Treffer nur, wenn Titel und Interpret passen. Bei mehreren gewinnt die passendere Dauer.
2. Gefüllt werden nur leere Felder: Album, Jahr, Apple-Music-Link. Das Cover wird ersetzt, solange es noch das YouTube-Vorschaubild ist (16:9 mit Rändern), sonst nicht.
3. Die Dauer bleibt, wie sie ist; sie wird nur gefüllt, wenn sie fehlt.
4. Im Song-Dialog eines vorhandenen Songs gibt es **„Angaben online ergänzen“**. Die Aktion zeigt, was sich ändern würde (vorher → nachher), und übernimmt erst nach Bestätigung.
5. Für die vorhandene Bibliothek gibt es die einmalige Aktion „Fehlende Angaben aus dem Katalog ergänzen“ mit Fortschritt.

**Hinweise zur Umsetzung**

- Gleiches Muster wie Tempo und Genres (`SongQueue`), Pause wegen der iTunes-Grenze etwa 3 Sekunden; die einmalige Aktion als Auftrag über `/api/jobs`.
- Ein neuer Apple-Music-Link bringt Hörprobe (A9) und „Explicit“ (A15) mit; das Jahr der Erstveröffentlichung (A7) kommt schon mit den Genres.

### A17 · Apple-Music-Playlist per Link übernehmen

Priorität mittel · Größe M

> Als Nutzer von Apple Music möchte ich eine meiner Playlists über ihren Teilen-Link in die App holen, damit ich bestehende Playlists nicht Song für Song nachbauen muss, auch unter Windows, wo die Apple-Music-App keine Playlists exportieren kann.

**Geprüft am 20.11.2026:** Die öffentliche Seite einer geteilten Playlist enthält die Songliste samt Apple-Track-IDs. Bei Apples eigenen Playlists stehen sie als strukturierte Daten in der Seite (`application/ld+json`, Typ `MusicPlaylist`), bei eigenen Playlists (`pl.u-…`) in den eingebetteten Seitendaten (`serialized-server-data`, Songs mit `storeAdamID`). Eine einzige iTunes-Abfrage mit allen IDs liefert dann die vollständigen Angaben: 100 IDs ergaben 100 Songs in gut einer Sekunde. Grenze: Bei Apples Playlist „10 Jahre Apple Music: Top Songs“ (laut Apple 500 Songs) enthielt die Seite nur 300.

**Akzeptanzkriterien**

1. „Mehrere hinzufügen“ (A10) und das Suchfeld im Song-Dialog erkennen Links der Form `music.apple.com/<land>/playlist/<name>/pl.…`. Heute antwortet das Suchfeld darauf mit „Ganze Playlists lassen sich hier noch nicht übernehmen“ (`parseMusicLink` in `linkLookup.ts` erkennt sie schon).
2. Die App liest Name und Songs der Playlist und zeigt die Prüfliste aus A10: jeder Song mit Cover, Titel, Interpret, Album und Jahr. Songs, die schon in der Bibliothek sind, sind markiert und nicht angehakt.
3. Die Option **„Auch als Playlist anlegen“** ist vorausgewählt. Sie legt in der App eine Playlist mit demselben Namen und derselben Reihenfolge an, mit den neuen und den schon vorhandenen Songs.
4. Gemeinsame Kategorien für die neuen Songs sind wählbar. Tempo, Genres und YouTube-Links (über Wikidata und MusicBrainz) werden im Hintergrund ergänzt.
5. Enthält die Seite genau 300 Songs, weist die App darauf hin, dass längere Playlists abgeschnitten sein können.
6. Bei einer nicht geteilten Playlist oder einem kaputten Link erklärt die App, was zu tun ist: „Diese Playlist ist nicht öffentlich. In Apple Music ‚Teilen → Link kopieren‘ wählen.“
7. Ausbaustufe: Die App merkt sich den Link an der Playlist. „Mit Apple Music abgleichen“ holt später nur neue Songs dazu.

**Hinweise zur Umsetzung**

- Die Seite mit gewöhnlichem Browser-User-Agent abrufen. Die IDs am besten unabhängig vom Seitenaufbau einsammeln: alle Song-Links der Seite (`/song/<name>/<ID>` und `/album/<name>/<ID>?i=<ID>`) in ihrer Reihenfolge, doppelte weg. Das klappt für beide Seitenformen und übersteht kleinere Umbauten besser als das Auslesen bestimmter JSON-Felder.
- Danach `https://itunes.apple.com/lookup?id=<ID1>,<ID2>,…&country=<ITUNES_COUNTRY>` in Paketen zu 100 IDs (getestet); `mapItunesTrack` passt.
- Eine offizielle Schnittstelle ist das nicht (die verlangt die kostenpflichtige Entwickler-Mitgliedschaft). Wie bei songbpm.com kann eine Änderung der Seite das Einlesen stoppen; dann sagt die App das und verweist auf die Textliste (A10).
- README „Was nach außen geht“: Der Playlist-Link geht an Apple.
- Offizielle Alternative für die ganze Mediathek ist die Datenkopie unter privacy.apple.com. Sie enthält laut älteren Beschreibungen „Apple Music Library Tracks“ und „Apple Music Library Playlists“ als JSON, dauert aber bis zu sieben Tage, und ihr Aufbau ist nicht dokumentiert. Erst mit einem echten Export prüfen, bevor man dafür einen Import baut.

### A18 · YouTube-Links: Rückfall über die Suche von YouTube Music

Priorität niedrig · Größe S–M · **Entscheidung offen**

> Als Nutzer möchte ich, dass die App auch für weniger bekannte Songs einen YouTube-Link findet, damit ich nicht von Hand suchen muss, wenn Wikidata und MusicBrainz nichts wissen.

**Heute:** Seit A5 sucht der Song-Dialog (wie auch „Fehlende YouTube-Links ergänzen“ auf der Seite „YouTube“) bei Wikidata und MusicBrainz. Beide kennen vor allem bekannte Songs. Der in A5 geplante dritte Weg über die Suche von YouTube Music fehlt: Beim Entwickeln am 21.11.2026 wurde der Zugriff auf diese inoffizielle Schnittstelle (`youtubei/v1/search`) nicht freigegeben, ihre Antworten sind deshalb ungeprüft.

**Akzeptanzkriterien**

1. Finden Wikidata und MusicBrainz nichts, fragt die App die Suche von YouTube Music (Filter „Songs“).
2. Übernommen wird nur ein Treffer, bei dem Titel, Interpret und Fassung passen (`sameSong` aus `songMatching.ts`) und die Dauer höchstens 5 Sekunden abweicht, wenn sie bekannt ist.
3. Wie bei den anderen Quellen: Prüfung über oEmbed, Quelle unter dem Feld („gefunden über YouTube Music“), nur leere Felder.
4. Abschaltbar mit `YOUTUBE_MUSIC_SEARCH=off` in der `.env`; dann gelten nur die offiziellen Quellen.

**Hinweise zur Umsetzung**

- Vorher entscheiden: Automatisierter Zugriff ist in den YouTube-Nutzungsbedingungen nicht vorgesehen, und die Schnittstelle kann sich jederzeit ändern (siehe Prüfungen vom 20.11.2026). Der Standard sollte deshalb eher „aus“ sein.
- Als dritte Quelle in `YoutubeLinkService` (`backend/src/services/youtubeLinks.ts`) nach `#fromMusicBrainz` einhängen; die Antwort tolerant auswerten wie bei songbpm.com.
- README „Was nach außen geht“ ergänzen.

### A19 · Entwurf eines neuen Songs fortsetzen

Priorität niedrig · Größe S

> Als Nutzer möchte ich nach einem versehentlichen „Verwerfen“ oder einem Neuladen der Seite meinen halb ausgefüllten Song wiederfinden, damit keine Einordnung verloren geht.

**Heute:** Seit A2 fragt der Dialog vor dem Schließen nach („Änderungen verwerfen?“). Lädt die Seite neu oder war „Verwerfen“ zu schnell geklickt, ist der Entwurf weg. (War als Ausbaustufe von A2 notiert.)

**Akzeptanzkriterien**

1. Solange „Song hinzufügen“ ungespeicherte Angaben hat, liegt der Entwurf im `sessionStorage` des Browsers, nicht auf dem Server.
2. Beim nächsten Öffnen von „Song hinzufügen“ erscheint „Entwurf von eben fortsetzen? „Hurt“ von Johnny Cash, vor 3 Minuten“ mit „Fortsetzen“ und „Verwerfen“.
3. Nach dem Speichern ist der Entwurf weg; Entwürfe älter als ein Tag verfallen.
4. Das Bearbeiten vorhandener Songs bleibt außen vor.

**Hinweise zur Umsetzung**

- `FormState` in `SongFormDialog.tsx` lässt sich direkt speichern; `sameForm` entscheidet schon heute, ob es ungespeicherte Angaben gibt.

### A20 · Aus anderen Apps direkt in die Merkliste teilen

Priorität niedrig · Größe M

> Als Nutzer möchte ich einen Song am Handy direkt aus Apple Music, YouTube oder Shazam über „Teilen“ an die App schicken, damit ich ihn nicht erst kopieren und in die Merkliste einfügen muss.

**Heute:** Die Merkliste (A13) nimmt Text und Links über ein Eingabefeld an; vom Handy erreichbar ist sie mit `WEB_BIND=0.0.0.0`. (War als Ausbaustufe von A13 notiert.)

**Akzeptanzkriterien**

1. Die App lässt sich als Web-App auf dem Startbildschirm installieren (Manifest, Symbol, Name „Musik“).
2. Im „Teilen“-Menü der anderen Apps erscheint „Musik“; der geteilte Link oder Text landet als Eintrag in der Merkliste, mit kurzer Bestätigung „Vorgemerkt“.
3. Ohne Installation bleibt alles wie heute.

**Hinweise zur Umsetzung**

- Web Share Target (`share_target` im Manifest) und Service Worker setzen HTTPS voraus. Im Heimnetz (`http://192.168.…`) geht das nur mit einem lokalen Reverse-Proxy samt Zertifikat; vorher D6 (Passwort) umsetzen.
- Den Endpunkt gibt es schon: `POST /api/merkliste`.

### A21 · Tonart und „Explicit“ für vorhandene Songs nachtragen

Priorität mittel · Größe S–M

> Als Nutzer möchte ich, dass auch meine schon erfassten Songs eine Tonart und die Angabe zu expliziten Texten bekommen, damit „Ohne explizite Texte“ im Generator für die ganze Bibliothek gilt.

**Heute:** Seit A15 kommen Tonart (songbpm.com) und „Explicit“ (Apple) beim Anlegen im Dialog mit. Allen Songs aus der Zeit davor fehlen beide Angaben; „Ohne explizite Texte“ lässt sie deshalb drin.

**Akzeptanzkriterien**

1. Eine Aktion „Fehlende Angaben nachtragen“ (etwa bei „Vollständigkeit der Angaben“ in der Auswertung) geht die Bibliothek im Hintergrund durch, mit Fortschritt und Anhalten.
2. „Explicit“ kommt über die Track-ID aus dem gespeicherten Apple-Music-Link (eine iTunes-Abfrage für bis zu 100 Songs), die Tonart von songbpm.com (eine Anfrage pro Song, mit Pausen).
3. Gefüllt werden nur leere Angaben; eine Zusammenfassung nennt, was ergänzt wurde.
4. „Vollständigkeit der Angaben“ zeigt auch Tonart und „Explicit“.

**Hinweise zur Umsetzung**

- `LibraryJobs` und `/api/jobs` (A5, A7) übernehmen Fortschritt und Anhalten; `lookupItunes` (A4) nimmt bis zu 100 Track-IDs je Abfrage.
- Die iTunes-Suche liefert bei expliziten Songs meist die entschärfte Fassung („cleaned“); sie zählt als explizit (siehe Prüfungen vom 21.11.2026). Für den Lookup per Track-ID gilt dasselbe.

---

## B · Bibliothek pflegen

### B1 · Schnell nachpflegen, Song für Song

Priorität hoch · Größe M

> Als Nutzer möchte ich fehlende Angaben in einem Rutsch nachtragen, Song für Song und mit der Tastatur, damit meine Bibliothek schnell vollständig ist und der Generator besser trifft.

**Heute:** Allen Songs aus der Zeit vor dem Mitsingen-Feld fehlt diese Angabe, seit E6 allen Songs auch die Stimmung; aus YouTube übernommene Songs haben weder Bewertung noch Energie. Nachtragen heißt für jeden Song: Dialog öffnen, nach unten scrollen, klicken, speichern, schließen.

**Akzeptanzkriterien**

1. Einstieg über „Nachpflegen“ auf der Songliste, über jede Zeile von „Vollständigkeit der Angaben“ in der Auswertung („Mitsingen nachpflegen – 183 Songs“) und nach einem Sammelimport (A10).
2. Vorab wählt man, was ergänzt werden soll (Mitsingen, Stimmung, Energie, Bewertung, Sprache, Kategorien; mehrere möglich) und für welche Songs: alle, denen eine dieser Angaben fehlt, oder die aktuelle Auswahl der Songliste.
3. Für jeden Song gibt es eine Karte: großes Cover, Titel, Interpret, Jahr, Genres, Tempo, vorhandene Kategorien und Reinhören direkt in der Karte (`PreviewButton` und `YoutubeEmbed` aus A9).
4. Tastatur: **1–5** setzt die aktive Skala, **Tab** wechselt zur nächsten, **Enter** speichert und geht weiter, **→** überspringt, **←** geht zurück, **Esc** beendet.
5. Jede Karte wird sofort gespeichert; wer abbricht, verliert nichts.
6. Der Fortschritt steht als „37 von 183“ mit Balken da, am Ende eine Zusammenfassung („179 ergänzt, 4 übersprungen“).
7. Die Reihenfolge ist wählbar: nach Interpret (ähnliche Songs hintereinander, das hilft beim einheitlichen Einschätzen) oder zufällig.
8. Die Karte zeigt die Vorschläge aus ähnlichen Songs (`librarySuggestions` aus A6) und den Sprach-Vorschlag (`suggestLanguage` aus A16).

**Hinweise zur Umsetzung**

- Ein `PATCH /api/songs/:id`, das nur die geänderten Felder schreibt, ist hier sicherer als das vollständige `PUT`: Es überschreibt nichts, wenn im Hintergrund gerade Tempo oder Genres nachgetragen werden. Seit E3 gibt es ihn, bisher nur für die Bewertung (`songPatchSchema`); B1 erweitert ihn um Energie, Stimmung, Mitsingen, Sprache und Kategorien.
- Für Stimmung und Energie gehört das Stimmungsfeld auf die Karte (`MoodField` aus E6, setzt beides mit einem Klick). Seine Pfeiltasten und Enter wirken, solange es den Fokus hat; die Tasten der Karte (1–5, Tab, Enter, Pfeile) müssen das berücksichtigen. E5 (Nachbewerten) und E7 (Stimmung bestätigen) nutzen dieselben Karten.

### B2 · Kategorie „Mitsingen“ in die neue Skala überführen

Priorität hoch · Größe S

> Als Nutzer möchte ich die alte Kategorie „Mitsingen“ in die neue Mitsingen-Skala überführen, damit ich nicht zwei Angaben für dasselbe pflege und meine bisherige Einordnung nicht verloren geht.

**Heute:** Migration 005 hat die Start-Kategorie „Mitsingen“ („Laut mitsingen, der Text sitzt“) angelegt, seit Migration 008 gibt es die Skala von 1 bis 5. Stand 23.11.2026 haben alle 56 Songs mit der Kategorie schon einen Wert auf der Skala; zu übertragen gibt es also nichts mehr, offen ist nur, ob die Kategorie bleibt (Kriterium 4). Bei 16 Songs widersprechen sich beide Angaben: 12 mit der Kategorie stehen auf der Skala bei 3 oder darunter, 4 mit Stufe 5 tragen die Kategorie nicht.

**Akzeptanzkriterien**

1. Gibt es die Kategorie „Mitsingen“ noch und hängt sie an Songs, bietet die Kategorien-Seite (oder einmalig ein Hinweis auf der Songliste) an: „23 Songs mit der Kategorie ‚Mitsingen‘ auf die Mitsingen-Skala übertragen?“
2. Die Stufe ist wählbar; vorgeschlagen wird 5 „lauthals mitsingen“, passend zur Beschreibung der Kategorie.
3. Übertragen wird nur auf Songs, die noch keinen Mitsingen-Wert haben; vorhandene Werte bleiben.
4. Danach ist wählbar, ob die Kategorie bleibt oder gelöscht wird. Beim Löschen werden gespeicherte Generator-Kriterien, die die Kategorie verlangen, auf „Mitsingen ab Stufe X“ umgestellt, damit „Mit diesen Kriterien neu erzeugen“ weiter funktioniert.
5. Eine Zusammenfassung nennt, was geändert wurde.

**Hinweise zur Umsetzung**

- Bewusst als Aktion in der App statt als Migration: Die Kategorie kann umbenannt, umgedeutet oder gelöscht worden sein, und die Stufe soll der Nutzer wählen.

### B3 · Mehr Filter, Sortierungen und Spalten in der Songliste

Priorität mittel · Größe M

> Als Nutzer möchte ich die Songliste nach allen gepflegten Angaben filtern und sortieren, damit ich gezielt Songs finde („alle Rocksongs der 90er mit 5 Sternen“) und Lücken sehe.

**Heute:** Es gibt die Freitextsuche, Kategorien, „ohne Kategorie“, die Sprache (seit A16, auch „ohne Angabe“) und acht Sortierungen. Energie, Stimmung, Mitsingen, Tempo und Genres sind in der Liste weder zu sehen noch zu filtern.

**Akzeptanzkriterien**

1. Ein aufklappbarer Bereich „Weitere Filter“ bietet: Genre (Haupt- und Untergenres wie im Generator), Mindestbewertung, Energie von–bis, Stimmung von–bis (auch per Bereich wie im Generator), Mitsingen von–bis, Jahr bzw. Jahrzehnt, Tempo von–bis, Link vorhanden oder fehlt je Plattform und „Angabe fehlt“ (Bewertung, Energie, Stimmung, Mitsingen, Genre, Dauer, Jahr).
2. Aktive Filter stehen als entfernbare Chips über der Liste; „Filter zurücksetzen“ leert alle.
3. Alle Filter stehen in der Adresse (wie heute `?kategorie=`), damit Zurück-Taste, Lesezeichen und Links aus der Auswertung (D4) funktionieren.
4. Neue Sortierungen: Energie, Stimmung, Mitsingen, Tempo, zuletzt bearbeitet.
5. Über „Spalten“ lassen sich Energie, Stimmung, Mitsingen, Tempo, Jahr und Genres einblenden; der Browser merkt sich die Wahl.
6. Bewertung, Energie, Stimmung und Mitsingen lassen sich in diesen Spalten direkt anklicken und ändern, ohne den Dialog zu öffnen.
7. „Als Playlist speichern“ legt aus der gefilterten Liste eine Playlist an, in der angezeigten Reihenfolge.

### B4 · Mehrere Songs auf einmal bearbeiten

Priorität mittel · Größe M

> Als Nutzer möchte ich mehrere Songs auswählen und gemeinsam ändern, damit ich etwa allen Songs eines Albums die Kategorie „Roadtrip“ gebe, ohne jeden einzeln zu öffnen.

**Akzeptanzkriterien**

1. Jede Zeile hat ein Auswahlkästchen; dazu „alle sichtbaren auswählen“ und Umschalt-Klick für Bereiche.
2. Bei einer Auswahl erscheint eine Aktionsleiste: Kategorie hinzufügen, Kategorie entfernen, Genre hinzufügen, Bewertung / Energie / Mitsingen setzen, zu Playlist hinzufügen, löschen.
3. Geändert wird nur das gewählte Feld, alles andere bleibt.
4. Löschen fragt nach und nennt die Zahl der Songs und der betroffenen Playlists.
5. Nach dem Ändern erscheint „12 Songs geändert“ mit „Rückgängig“ für einige Sekunden.
6. Die Auswahl bleibt beim Filtern erhalten und ist als Zahl sichtbar („12 ausgewählt“).

**Hinweise zur Umsetzung**

- Ein Endpunkt für Sammeländerungen in einer Transaktion, etwa `PATCH /api/songs` mit `{ ids, changes }`.
- Die Höchstzahl der Merkmale je Song (seit E8) prüft bisher nur der Song-Dialog. „Kategorie hinzufügen“ sollte bei einem Merkmal Songs auslassen, die schon die Höchstzahl tragen, und sie nennen.

### B5 · Playlists eines Songs sehen, Song zu Playlist hinzufügen

Priorität mittel · Größe S

> Als Nutzer möchte ich sehen, in welchen Playlists ein Song steckt, und ihn direkt aus der Songliste einer Playlist hinzufügen, damit ich nicht zwischen den Seiten hin- und herspringen muss.

**Akzeptanzkriterien**

1. Der Dialog „Song bearbeiten“ zeigt „In Playlists: Sommer 2026, Roadtrip“ mit Links zu den Playlists.
2. In der Songliste gibt es je Zeile „Zu Playlist hinzufügen …“ (Auswahl wie in A12).
3. Die Rückfrage beim Löschen eines Songs nennt die betroffenen Playlists und hebt mit YouTube verknüpfte hervor.

### B6 · Genre-Erkennung: Stimmungs-Tags nicht als Genre werten

Priorität mittel · Größe S

> Als Nutzer möchte ich, dass die automatisch übernommenen Genres stimmen, damit Filter, Generator und Auswertung nach Genre nicht danebenliegen.

**Heute:** Beim Testen am 21.11.2026 brachte MusicBrainz für „Wonderwall“ von Oasis „Romantic Music“ (Hauptgenre Klassik) und für „Folsom Prison Blues“ von Johnny Cash „Klassik“ neben Country. Ursache im ersten Fall: Die Genre-Liste führt „romantic“ als andere Schreibweise von „Romantic Music“ (die Epoche der Klassik), MusicBrainz-Nutzer taggen damit aber die Stimmung.

**Akzeptanzkriterien**

1. Tags, die meist eine Stimmung oder Wertung meinen („romantic“, „classic“, „chill“, „epic“ …), führen nicht mehr zu einem Genre.
2. Ein Hauptgenre, das nur wenige Stimmen trägt und nicht zu den übrigen passt (Klassik neben Rock oder Country), wird höchstens vorgeschlagen, nicht übernommen.
3. Tests mit beiden Beispielen.

**Hinweise zur Umsetzung**

- Die anderen Schreibweisen stehen in `genre_aliases` (Migration 006); Änderungen kommen als neue Migration. Die Auswahl steckt in `chooseGenres` in `genreLookup.ts`.
- Woher „Klassik“ bei „Folsom Prison Blues“ kommt, ist noch offen (vermutlich ein Tag wie „classic“ oder „classical“).
- Bereits übernommene Genres ändert das nicht; dafür eignet sich B4 (mehrere Songs auf einmal bearbeiten).
- Auch Mehrzahl und Varianten gehören dazu: Beim Umwandeln von „Filmmusik“ (E8) trug ein Song schon „Soundtracks“, das die Genre-Liste nicht als „Soundtrack“ kennt; er hat jetzt beide. „soundtracks“ gehört als andere Schreibweise zu „Soundtrack“.
- Die aussortierten Stimmungs-Tags müssen nicht verloren gehen: E7 kann sie als weitere Quelle für den Startwert der Stimmung nutzen (seit E6 eine Skala).

---

## C · Playlists und Generator

### C1 · Tempo (BPM) im Generator

Priorität mittel · Größe S

> Als Nutzer möchte ich Playlists nach Tempo zusammenstellen, damit zum Beispiel eine Laufplaylist zu meinem Schritt passt. Das Tempo wird ja schon automatisch gepflegt.

**Heute:** Das Tempo wird beim Anlegen nachgeschlagen, der Generator verwendet es aber nicht.

**Akzeptanzkriterien**

1. Neuer Filter „Tempo (BPM) von–bis“. Songs ohne Tempo erfüllen einen gesetzten Bereich nicht, wie bei der Energie.
2. Option „halbes und doppeltes Tempo mitzählen“: Ein Song mit 85 BPM passt dann zu 160–180, weil man beim Laufen auf jeden zweiten Schlag tritt.
3. Schnellwahl-Knöpfe, etwa „Gehen 100–120“, „Joggen 150–165“, „Laufen 165–180“.
4. Neue Reihenfolge „Tempo aufsteigend“.
5. Die Beschreibung der Kriterien nennt das Tempo („Tempo 160–180 BPM“), gespeicherte Playlists merken es sich.
6. Die Auswertung zeigt eine Verteilung nach Tempo in 10er-Schritten.

**Hinweise zur Umsetzung**

- `bpm` in `GeneratorSong`, `bpmMin`, `bpmMax` und `bpmHalfDouble` in den Kriterien (Schema, `describeCriteria`), Tests in `generator.test.ts`. Gespeicherte Kriterien ohne die neuen Felder müssen weiter gelten, wie beim Mitsingen.

### C2 · Songs im Vorschlag festhalten

Priorität mittel · Größe S

> Als Nutzer möchte ich einzelne Songs im Vorschlag festhalten, damit „Neu mischen“ nur den Rest austauscht.

**Akzeptanzkriterien**

1. Jeder Song im Vorschlag hat ein Stecknadel-Symbol. Festgehaltene Songs bleiben beim Neu-Mischen und beim Ändern der Kriterien drin.
2. Passt ein festgehaltener Song nicht mehr zu geänderten Kriterien, bleibt er trotzdem und ist mit „passt nicht mehr“ markiert.
3. Festgehaltene Songs zählen zur Ziel-Dauer.
4. „Song hinzufügen“ im Vorschlag (Auswahl wie auf der Playlist-Seite) hält den Song automatisch fest.

**Hinweise zur Umsetzung**

- Analog zu `excludeSongIds`: `pinnedSongIds` in den Kriterien.

### C3 · Mehr Abwechslung zwischen Playlists

Priorität mittel · Größe S

> Als Nutzer möchte ich, dass neue Playlists nicht immer dieselben Songs enthalten, damit auch der Rest meiner Bibliothek zum Zug kommt.

**Akzeptanzkriterien**

1. Option „Abwechslung“ (standardmäßig an): Songs aus Playlists der letzten 14 Tage werden seltener gewählt, je kürzer her, desto seltener, aber nicht ausgeschlossen.
2. Option „ohne Songs aus Playlist …“, etwa um einen zweiten, ergänzenden Teil zu erzeugen.
3. Unter dem Vorschlag steht: „5 Songs waren in den letzten zwei Wochen schon dabei“.

**Hinweise zur Umsetzung**

- Die Bewertung in `generatePlaylist` bekommt einen Abzug; Grundlage sind `playlist_songs` und `playlists.created_at`.

### C4 · Playlist ausgehend von einem Song

Priorität mittel · Größe M

> Als Nutzer möchte ich von einem Song aus „mehr davon“ erzeugen, damit ich ohne Kriterien-Einstellen eine passende Playlist bekomme.

**Akzeptanzkriterien**

1. Im Song-Dialog und in der Songliste gibt es „Playlist von diesem Song aus“.
2. Der Generator öffnet sich vorbelegt: die Kategorien des Songs (eine davon muss passen), Energie ±1, die Hauptgenres des Songs. Alles bleibt änderbar.
3. Der Startsong steht an Position 1 und ist festgehalten (C2).
4. Sortiert wird nach Ähnlichkeit: gemeinsame Kategorien, gemeinsame Untergenres, ähnliches Tempo, ähnliche Energie, gleiches Jahrzehnt.
5. Der Namensvorschlag lautet „Wie ‚Hurt‘“.

**Hinweise zur Umsetzung**

- Seit E6 ist der Abstand im Stimmungsfeld das stärkste Maß für Ähnlichkeit, sobald die Songs eingeordnet sind (E7); zur Vorbelegung passt dann „Stimmung ±1“ neben „Energie ±1“. Die Rangfolge ähnlicher Songs aus E10 lässt sich wiederverwenden.

### C5 · Playlist per Ziehen umsortieren

Priorität mittel · Größe S

> Als Nutzer möchte ich Songs einer Playlist mit Maus oder Finger an eine andere Stelle ziehen, damit ich lange Playlists nicht Schritt für Schritt mit Pfeilen umsortieren muss.

**Akzeptanzkriterien**

1. Jede Zeile hat einen Griff zum Ziehen. Das funktioniert mit Maus und Touch, und die Liste scrollt am Rand mit.
2. Die Pfeile bleiben für Tastatur und Screenreader; dazu kommt „An Position …“.
3. Die neue Reihenfolge wird sofort gespeichert. Bei einer verknüpften YouTube-Playlist steht dabei: „Wird beim nächsten Abgleich übertragen“.
4. Im Vorschlag des Generators geht das genauso.
5. Auf der Seite „Top 5“ ebenfalls, über die Grenze zwischen Platz 5 und den Honorable Mentions hinweg (bisher mit Pfeilen, `insertSong` in `frontend/src/lib/top5.ts` setzt einen Song schon an jede Stelle).

### C6 · Energie- und Tempoverlauf einer Playlist

Priorität niedrig · Größe S

> Als Nutzer möchte ich den Verlauf von Energie und Tempo über eine Playlist sehen, damit ich erkenne, ob der Spannungsbogen stimmt.

**Akzeptanzkriterien**

1. Über der Songliste einer Playlist und im Vorschlag steht ein kleines Liniendiagramm: Energie je Position (1–5), wahlweise das Tempo als zweite Linie. Fehlende Werte bleiben als Lücke.
2. Zeigen auf einen Punkt nennt den Song, ein Klick springt zur Zeile.
3. Daneben stehen Ø Energie, Ø Tempo und wie viele Songs keine Energie-Angabe haben.

### C7 · Playlist auffrischen, Verknüpfung behalten

Priorität niedrig · Größe S

> Als Nutzer möchte ich eine erzeugte Playlist mit ihren Kriterien neu befüllen, ohne eine neue Playlist anzulegen, damit etwa meine „Fokus“-Playlist in YouTube Music jede Woche frisch ist und trotzdem dieselbe bleibt.

**Heute:** „Mit diesen Kriterien neu erzeugen“ führt zum Generator, und der speichert immer als neue Playlist. Eine YouTube-Verknüpfung hängt aber an der alten.

**Akzeptanzkriterien**

1. Beim Speichern aus dem Generator mit Vorlage gibt es zusätzlich „Bestehende Playlist ersetzen“.
2. Name, Beschreibung und YouTube-Verknüpfung bleiben; nur Songs und Reihenfolge ändern sich. Beim nächsten Abgleich zieht YouTube nach.
3. Auf der Playlist-Seite gibt es zusätzlich „Duplizieren“.

### C8 · Intelligente Playlists

Priorität niedrig · Größe M–L

> Als Nutzer möchte ich Playlists, die sich selbst aktualisieren („alle 5-Sterne-Songs“, „in den letzten 30 Tagen hinzugefügt“, „Mitsingen ab 4“), damit ich sie nicht pflegen muss.

**Akzeptanzkriterien**

1. Beim Anlegen wählbar: „Intelligente Playlist“ mit Regeln aus den Filtern des Generators, dazu „hinzugefügt in den letzten N Tagen“, Sortierung und Höchstzahl.
2. Der Inhalt wird beim Öffnen neu berechnet; Liste, Dauer und Export zeigen den aktuellen Stand.
3. Der YouTube-Abgleich überträgt den Stand zum Zeitpunkt des Abgleichs.
4. „In normale Playlist umwandeln“ friert den aktuellen Inhalt ein.

**Hinweise zur Umsetzung**

- Anlässe als Regel (E9) brauchen dieselbe Technik: Regeln aus den Filtern des Generators, geprüft mit `buildFilter`.

### C9 · Harmonische Übergänge nach Tonart

Priorität niedrig · Größe M

> Als Nutzer möchte ich, dass aufeinanderfolgende Songs einer Playlist harmonisch zueinander passen, damit die Übergänge weicher klingen, wie bei einem DJ-Set.

**Heute:** Seit A15 kennt die App die Tonart vieler Songs (von songbpm.com, etwa „A“ oder „C♯/D♭“). Der Generator nutzt sie nicht. (War in A15 als „später denkbar“ notiert.)

**Akzeptanzkriterien**

1. Neue Reihenfolge „Harmonisch“: Aufeinanderfolgende Songs liegen im Quintenzirkel nah beieinander (gleiche Tonart, Quinte, Quarte oder Paralleltonart).
2. Songs ohne Tonart kommen dorthin, wo sie am wenigsten stören; die Beschreibung des Vorschlags nennt ihre Zahl.
3. Gespeicherte Playlists merken sich die Reihenfolge wie die übrigen.

**Hinweise zur Umsetzung**

- songbpm.com unterscheidet Dur und Moll nicht immer erkennbar; Schreibweisen wie „C♯/D♭“ und „Am“ vorher vereinheitlichen (etwa als Camelot-Schlüssel).
- `arrange` in `generator.ts`, neuer Wert in `PLAYLIST_ORDERS` und `ORDER_OPTIONS`.

---

## D · Kategorien, Auswertung, Betrieb

### D1 · Sicherung aus der App und automatisch

Priorität hoch · Größe M

> Als Nutzer möchte ich meine Bibliothek ohne Kommandozeile sichern und wiederherstellen können und zusätzlich automatisch gesichert wissen, damit Monate an Einordnung nie verloren gehen.

**Heute:** Gesichert wird nur mit den `pg_dump`-Befehlen aus dem README, und nur, wenn man daran denkt.

**Akzeptanzkriterien**

1. Eine Seite „Sicherung“ (oder „Einstellungen“) bietet **„Sicherung herunterladen“**: eine JSON-Datei mit Songs, Kategorien, eigenen Genres und Playlists samt Kriterien und Reihenfolge, ohne YouTube-Zugangsdaten. Dateiname etwa `musik-sicherung-2026-11-20.json`.
2. **„Sicherung einspielen“** zeigt erst eine Vorschau (Anzahl Songs, Kategorien, Playlists) und bietet dann „Zusammenführen“ (Vorhandenes bleibt, Neues kommt dazu) oder „Ersetzen“. Ersetzen fragt deutlich nach und legt vorher automatisch eine Sicherung des aktuellen Stands an.
3. **Automatisch:** einmal täglich eine Sicherung in den Ordner `backups/`. Die letzten 14 bleiben, ältere werden gelöscht.
4. Die Seite zeigt „Letzte automatische Sicherung: heute, 3:00 Uhr“ und warnt, wenn die letzte älter als zwei Tage ist.
5. Ein Test spielt eine Sicherung in eine leere Datenbank ein und vergleicht das Ergebnis.

**Hinweise zur Umsetzung**

- Automatisch etwa als zusätzlicher kleiner Dienst in `docker-compose.yml`, der `pg_dump` zeitgesteuert in ein eingebundenes `./backups` schreibt (der Ordner ist schon von Git ausgenommen).
- Die JSON-Sicherung ist unabhängig vom Datenbankschema lesbar und taugt auch für einen Umzug.

### D2 · Kategorien innerhalb einer Art sortieren

Priorität niedrig · Größe S

> Als Nutzer möchte ich die Reihenfolge der Kategorien innerhalb einer Art bestimmen, damit ich bei über 20 Kategorien im Song-Dialog schneller die richtige finde.

**Heute:** Seit E8 stehen die Kategorien in Song-Dialog, Filter der Songliste und Generator nach Art getrennt (Merkmale, Anlässe, Stimmungen), innerhalb einer Art alphabetisch.

**Akzeptanzkriterien**

1. Auf der Seite Kategorien lässt sich die Reihenfolge innerhalb einer Art per Ziehen festlegen, wahlweise automatisch nach Häufigkeit.
2. Song-Dialog, Filter und Generator übernehmen sie.

**Hinweise zur Umsetzung**

- Migration: `categories.position`. Die Gruppen selbst sind die Arten aus E8 (`categories.kind`, `groupByKind` in `frontend/src/lib/categoryKinds.ts`); eigene Gruppennamen braucht es nicht mehr.

### D3 · Kategorien zusammenführen

Priorität niedrig · Größe S

> Als Nutzer möchte ich zwei Kategorien zusammenführen, damit ich Doppelungen („fröhlich“ und „gute Laune“) bereinigen kann, ohne Songs einzeln umzuhängen.

**Akzeptanzkriterien**

1. Auf der Kategorien-Seite gibt es „Zusammenführen mit …“. Alle Songs der einen Kategorie bekommen die andere, danach wird die erste gelöscht.
2. Gespeicherte Generator-Kriterien, die die gelöschte Kategorie nennen, zeigen danach auf die verbliebene.
3. Die Rückfrage nennt die Zahlen („18 Songs, davon 5 schon in beiden“).

**Hinweise zur Umsetzung**

- Kandidaten laut Befund vom 23.11.2026: „wütend“ und „agressiv“; „Roadtrip“ und „Ski“ teilen sich 14 von 15 Songs (ob sie getrennte Listen bleiben, siehe E9).
- Aufbau wie „In Genre umwandeln“ aus E8 (`POST /api/categories/:id/genre`: in einer Transaktion umhängen, dann löschen); dazu kommen die gespeicherten Kriterien aus Kriterium 2 und die Beispielsongs der gelöschten Kategorie.

### D4 · Auswertung anklickbar

Priorität mittel · Größe S (setzt B3 voraus)

> Als Nutzer möchte ich von jedem Balken der Auswertung zu den passenden Songs springen, damit aus einer Erkenntnis direkt eine Handlung wird („Welche 12 Songs sind aus den 70ern?“).

**Akzeptanzkriterien**

1. Ein Klick auf einen Balken (Kategorie, Interpret, Haupt- und Untergenre, Jahrzehnt, Songlänge, Bewertung, Energie, Mitsingen, Sprache, jeweils auch „ohne“) öffnet die Songliste mit genau diesem Filter.
2. Ein Klick auf eine häufige Kategorie-Kombination öffnet die Songs mit beiden Kategorien.
3. Jede Zeile von „Vollständigkeit der Angaben“ verlinkt auf die Songs ohne diese Angabe und auf „Nachpflegen“ (B1). Heute gibt es das nur für Kategorien.

### D5 · Nur neue „Mag ich“-Videos zeigen

Priorität niedrig · Größe S

> Als Nutzer möchte ich beim Übernehmen meiner „Mag ich“-Videos nur sehen, was seit dem letzten Mal neu ist, damit ich nicht jedes Mal dieselben Videos ohne Musik abwähle.

**Akzeptanzkriterien**

1. Videos, die beim Import bewusst nicht übernommen wurden, merkt sich die App und blendet sie beim nächsten Mal aus. „Auch abgelehnte zeigen“ holt sie zurück.
2. Die YouTube-Seite zeigt „12 neue Videos seit dem letzten Import“.

**Hinweise zur Umsetzung**

- Neue Tabelle für abgelehnte Video-IDs. Vorhandene Songs erkennt der Import schon.

### D6 · Zugriff aus dem Heimnetz absichern

Priorität niedrig · Größe S

> Als Nutzer möchte ich die App mit einem Passwort schützen können, wenn ich sie im Heimnetz freigebe (etwa für die Merkliste am Handy), damit nicht jeder im WLAN meine Bibliothek ändern oder über mein YouTube-Konto Playlists anlegen kann.

**Akzeptanzkriterien**

1. Ist in der `.env` ein Passwort gesetzt (etwa `APP_PASSWORD`), fragt die App auf jedem Gerät einmal danach und merkt sich die Anmeldung für 90 Tage.
2. Ohne gesetztes Passwort verhält sich alles wie heute.
3. Das README erklärt, wann das sinnvoll ist (bei `WEB_BIND=0.0.0.0`).

---

## E · Bewerten und Einordnen

Grundlage ist der [Befund vom 23.11.2026](#befund-vom-23112026): Mehr als die Hälfte der Songs hat 4 Sterne, ein Song trägt im Schnitt sechs Kategorien, die häufigsten hängen an zwei Dritteln der neuen Songs, und Lieblingssongs tragen die meisten. Dadurch unterscheiden sich Songs kaum, und Songs mit vielen Kategorien landen in fast jeder Playlist. Die Stories folgen drei Gedanken:

- **Vergleichen statt absolut urteilen:** Beispielsongs an den Skalen, ähnliche Songs im Dialog, ein eigener Modus zum Vergleichen (seit E3 auf der Seite „Vergleichen“, Ausbau in E12).
- **Skalen für Abstufungen, Kategorien nur für Klares:** Die Stimmung ist seit E6 eine Skala wie die Energie, eingeordnet im Stimmungsfeld; mit E7 löst sie die Stimmungs-Kategorien ab. Übrig bleiben wenige Merkmale und die Anlässe.
- **Bewertungen altern:** Abgenutzte Songs pausieren, Bewertungen werden nach einer Weile noch einmal bestätigt.

### E1 · Generator: Songs mit vielen Kategorien nicht bevorzugen

Priorität hoch · Größe S

> Als Nutzer möchte ich, dass ein Song mit 15 Kategorien nicht in jeder Playlist landet, damit eine Playlist nach dem klingt, was ich gewählt habe.

**Heute:** Der Generator wertet, welchen Anteil der gewünschten Kategorien ein Song trägt (`categoryFit` in `generatePlaylist`). Bei „entspannt + gemütlich“ bekommen „These Words“ (4 Kategorien) und „I Will Survive“ (15 Kategorien, darunter Party und Sport) beide die volle Punktzahl; „I Will Survive“ gewinnt dann über die bessere Bewertung.

**Akzeptanzkriterien**

1. Die Passung misst die Überdeckung zwischen den gewünschten Kategorien und denen des Songs: gemeinsame geteilt durch alle zusammen. Im Beispiel kommt „These Words“ auf 0,5, „I Will Survive“ auf 0,13.
2. Ohne den Zufallsanteil gilt: Tragen zwei gleich bewertete Songs dieselben gewünschten Kategorien, steht der mit weniger Kategorien vorn.
3. Ohne den Zufallsanteil gilt auch: Bei gleich vielen Kategorien liegt ein Song, der alle gewünschten trägt, vor einem, der nur einen Teil trägt.
4. Die Filter („eine davon“ / „alle“) bleiben, wie sie sind; es ändert sich nur die Rangfolge der Kandidaten.
5. Derselbe Seed liefert weiterhin dasselbe Ergebnis.

**Hinweise zur Umsetzung**

- Formel: `hits / (wanted.size + song.categoryIds.length - hits)` (Jaccard). Wirkt sie zu streng, ist „Trefferanteil × √(Treffer / Kategorien des Songs)“ die mildere Alternative; mit Tests in `generator.test.ts` entscheiden.
- Der Kommentar zu den Gewichten (der Zufall ist kleiner als der Abstand zwischen „eine von zwei“ und „zwei von zwei“) gilt danach nicht mehr in jedem Fall; die Gewichte prüfen.
- E1 hilft sofort mit den vorhandenen Daten. Mit E7 und der Höchstzahl für Merkmale (seit E8) tragen Songs ohnehin weniger Kategorien.

### E2 · Sternstufen als Verhalten, mit Beispielsongs

Priorität hoch · Größe S

> Als Nutzer möchte ich beim Bewerten wissen, was eine Stufe bedeutet, und sehen, welche meiner Songs schon so bewertet sind, damit ich nicht fast alles auf 4 setze und mein Maßstab über Wochen gleich bleibt.

**Heute:** Die Stufen heißen „geht so“, „ganz gut“, „gut“, „sehr gut“ und „Lieblingssong“. 54 % der Songs haben 4 Sterne, 1 Stern kommt nie vor. Die Songs vom 13.11.2026 haben im Schnitt 3,1 Sterne, die vom 21.11.2026 3,8.

**Akzeptanzkriterien**

1. Die Stufen beschreiben, was man tut, wenn der Song läuft: 1 „skippe ich“, 2 „lass ich laufen“, 3 „freu mich, wenn er kommt“, 4 „mach ich gezielt an“, 5 „kriege ich nie genug von“. Das gilt überall, wo Sterne stehen (Song-Dialog, Generator, Auswertung).
2. Zeigt man im Song-Dialog auf eine Stufe, nennt sie zwei bis drei eigene Songs mit dieser Bewertung, etwa „4 – mach ich gezielt an, wie Rolling in the Deep, Counting Stars“. Bevorzugt werden zuletzt bestätigte Songs (E5), sonst zufällige, die beim erneuten Öffnen dieselben bleiben.
3. Unter den Sternen steht dezent die Verteilung, etwa „Deine Songs: 2 ★ 8 % · 3 ★ 29 % · 4 ★ 54 % · 5 ★ 9 %“, die gewählte Stufe hervorgehoben.
4. Vorhandene Bewertungen bleiben, wie sie sind.

**Hinweise zur Umsetzung**

- `RATING_LABELS` in `ui.tsx`. `ScaleInput` zeigt die Bezeichnung schon neben den Sternen und als `title` an jeder Stufe; für die Beispielsongs braucht es eine optionale Ergänzung je Stufe.
- Dasselbe lohnt sich später für Energie und Mitsingen (Beispielsongs je Stufe).
- Seit E3 hat jeder verglichene Song einen Platz in seiner Stufe (`useRankingBySong`). Typische Beispiele sind Songs aus der Mitte der Stufe, nicht der stärkste oder der schwächste.
- Mit der neuen Bedeutung rutschen manche 4 zu 3 oder 5. Dabei helfen die Vorschläge aus dem Vergleichen (seit E3) und E5.

### E4 · Pause für abgenutzte Songs

Priorität mittel · Größe S

> Als Nutzer möchte ich einen Song, den ich mir gerade übergehört habe, für ein paar Wochen aus neuen Playlists heraushalten, ohne seine Bewertung zu senken, damit er danach von selbst zurückkommt.

**Akzeptanzkriterien**

1. Im Song-Dialog, in der Songliste und im Vorschlag des Generators gibt es „Pause“ für 2, 4 oder 8 Wochen.
2. Pausierte Songs lässt der Generator weg; die Option „auch pausierte Songs“ holt sie zurück. Unter dem Vorschlag steht, wie viele deshalb fehlen.
3. Die Songliste zeigt „Pause bis 21.12.“ und filtert auf Wunsch nach pausierten Songs; „Pause beenden“ hebt die Pause vorzeitig auf.
4. Nach Ablauf zählt der Song ohne weiteres Zutun wieder. Gespeicherte Playlists bleiben unberührt.

**Hinweise zur Umsetzung**

- Migration: `songs.paused_until date`. Pausiert heißt `paused_until > current_date`; ein Auftrag im Hintergrund ist nicht nötig.
- Im Vorschlag sitzt „Pause“ neben dem vorhandenen Entfernen (`excludeSongIds`).
- Verwandt mit C3: Die Abwechslung zwischen Playlists wirkt von selbst, die Pause ist eine bewusste Entscheidung.

### E5 · Nachbewerten: Bewertungen aktuell halten

Priorität mittel · Größe M

> Als Nutzer möchte ich ab und zu gefragt werden, ob eine Bewertung noch stimmt, damit die Sterne meinem heutigen Geschmack folgen und nicht auf dem Stand des Tages bleiben, an dem ich den Song angelegt habe.

**Heute:** Eine Bewertung ändert sich nur, wenn man den Song zufällig öffnet; von 92 Songs wurden 2 nach dem Anlegen noch einmal bearbeitet. Neue Songs bewertet man oft im Schwung (73 an einem Tag).

**Akzeptanzkriterien**

1. Die App merkt sich, wann eine Bewertung gesetzt und wann sie zuletzt bestätigt wurde. Im Song-Dialog steht etwa „bewertet am 21.11.2026“.
2. Fällig ist eine Bewertung, die vier Wochen nach dem Setzen noch nie bestätigt wurde (frische Bewertungen liegen oft daneben), und jede, die seit einem halben Jahr nicht bestätigt wurde.
3. „Nachbewerten (12 fällig)“ auf der Songliste und in der Auswertung startet Karten wie in B1: Cover, Reinhören, die bisherigen Sterne mit Datum und die Beispielsongs aus E2.
4. Tasten: **Enter** „passt noch“, **1–5** neue Sterne, **P** Pause (E4), **→** überspringen, **Esc** beenden. Jede Antwort wird sofort gespeichert.
5. Eine Runde umfasst höchstens 20 Songs, die ältesten zuerst. Am Ende steht eine Zusammenfassung („17 bestätigt, 3 geändert“).
6. Neue Sterne im Song-Dialog zählen als neue Bewertung; Speichern ohne Änderung zählt nicht als Bestätigung.

**Hinweise zur Umsetzung**

- Migration: `songs.rating_set_at` und `songs.rating_checked_at`; vorhandene Bewertungen bekommen das Anlegedatum. Damit werden bis zum 19.12.2026 alle bisherigen Songs fällig, deshalb die Runden zu je 20.
- Die Karten teilen sich den Aufbau mit B1 und E7; wer zuerst kommt, baut sie. `PATCH /api/songs/:id` (seit E3, bisher nur für die Bewertung) passt auch hier.
- Schlägt das Vergleichen für einen Song andere Sterne vor (E3), gehört er mit in die Runde, der Vorschlag steht auf der Karte. Ohne Vorschlag genügt die Bestätigung.
- Die Reihenfolge aus dem Vergleichen bleibt beim Bestätigen unberührt; ändern sich die Sterne, zählt der Song ab dann in der neuen Stufe.
- Ausbaustufe: Verlauf jeder Bewertung und in der Auswertung „Wie sich dein Geschmack verändert hat“.

### E7 · Stimmung vorschätzen, Stimmungs-Kategorien ablösen

Priorität hoch · Größe M · E6 ist umgesetzt; entschieden am 24.11.2026: Die Skala löst die Stimmungs-Kategorien ab.

> Als Nutzer möchte ich meine vorhandenen Songs nicht von vorn einordnen, sondern eine Schätzung aus meinen bisherigen Kategorien bestätigen, damit der Umstieg aufs Stimmungsfeld schnell geht und nichts von meiner Einordnung verloren geht.

**Heute:** Seit E6 gibt es die Skala „Stimmung“ und das Stimmungsfeld, aber nach dem Update hat noch kein Song eine Stimmung (in der Kopie vom 24.11.2026: 0 von 92). Bis dahin bleibt das Feld leer, und ein Stimmungsfilter im Generator lässt alle Songs außen vor (der Hinweis darunter nennt die Zahl).

**Akzeptanzkriterien**

1. Für jeden Song ohne Stimmung schätzt die App einen Startwert aus seinen Kategorien: Ausgangswert 3, „fröhlich“ +1, „entspannt“, „gemütlich“ und „romantisch“ je +0,5, „melancholisch“, „wütend“ und „agressiv“ je −1, „nachdenklich“ −0,5; gerundet und auf 2–4 begrenzt (die äußeren Stufen vergibt man selbst). Songs ohne eine dieser Kategorien bekommen keinen Startwert. „Fröhlich“ und „melancholisch“ zusammen ergeben 3, also „bittersüß“.
2. Vorher zeigt die App die Zuordnung und das Ergebnis als Feld („so lägen deine Songs“). Kategorien, die es nicht mehr gibt, fallen weg.
3. Bestätigen geht auf zwei Wegen: im großen Feld, in dem man Songs von Kästchen zu Kästchen zieht, oder Song für Song als Karten wie in B1 mit vorgewähltem Startwert. Gespeichert wird nur, was man bestätigt.
4. Danach bietet die Kategorien-Seite an, die Stimmungs-Kategorien einzeln zu löschen („fröhlich“, „melancholisch“, „entspannt“, „gemütlich“, „aufpushend“, „wütend“, „agressiv“, „nachdenklich“). Gespeicherte Generator-Kriterien, die eine davon verlangen, stellt die App auf den passenden Bereich des Feldes um (wie in B2).
5. Eine Zusammenfassung nennt, was geändert wurde.

**Hinweise zur Umsetzung**

- Wie B2 bewusst als Aktion in der App statt als Migration: Kategorien können umbenannt sein, und bestätigen soll der Nutzer.
- Bis zum Löschen bleiben die alten Kategorien wirksam; der Generator kann beides zugleich.
- Welche Kategorien Stimmungen sind, steht seit E8 an der Kategorie selbst (`kind = 'mood'`, einmal bestätigt unter „Arten prüfen“). Startwerte und das Löschen in Kriterium 4 können sich darauf stützen statt auf Namen; die Gewichte aus Kriterium 1 bleiben eine Liste nach Namen.
- Die Bereiche samt Namen stehen seit E6 in `frontend/src/lib/moodField.ts`; die Zuordnung der Kategorien zu Startwerten gehört dazu. Das große Feld zum Ziehen kann auf `MoodField` aufbauen, die Umstellung gespeicherter Generator-Kriterien auf `regionCriteria`.
- Solange die Kategorien bestehen, heißen sechs Bereiche wie Kategorien („fröhlich“, „melancholisch“, „entspannt“, „aufpushend“, „wütend“, „nachdenklich“). Im Generator stehen die Bereiche deshalb unter „Stimmung“, die Kategorien oben; nach dem Löschen ist die Doppelung weg.
- Optional als weitere Quelle für den Startwert: Stimmungs-Tags von MusicBrainz wie „sad“, „happy“ oder „chill“, die B6 aus den Genres heraushält.

### E9 · Anlässe als Regel oder handverlesene Liste

Priorität mittel · Größe M (E8 ist umgesetzt; Regeln mit Tempo brauchen C1)

> Als Nutzer möchte ich für einen Anlass wie „Sport“ einmal festlegen, welche Songs dazu passen, statt ihn bei jedem Song anzukreuzen, damit auch neue Songs von selbst in die richtigen Playlists kommen.

**Heute:** Anlässe sind Kategorien wie alle anderen. „Sport“ hängt an 13 Songs, darunter einer mit Energie 2; „Roadtrip“ und „Ski“ teilen sich 14 von 15 Songs.

**Akzeptanzkriterien**

1. Jeder Anlass ist entweder eine **Regel** oder eine **Liste**, wählbar auf der Kategorien-Seite.
2. Eine **Regel** nutzt die Filter des Generators (Energie, Stimmung, Tempo, Mitsingen, Genres, Sprache, Merkmale), etwa „Sport: Energie ab 4, Tempo 120–180“. Je Song gibt es Ausnahmen: „immer dabei“ und „nie dabei“.
3. Eine **Liste** funktioniert wie heute: Man wählt die Songs von Hand. Gedacht für persönliche Sammlungen wie „Ski“ oder „Roadtrip“.
4. Beim Umstellen auf eine Regel zeigt die App den Unterschied, etwa: „Die Regel trifft 31 Songs, darunter 9 deiner 13 Sport-Songs. Die übrigen 4 als ‚immer dabei‘ übernehmen?“
5. Im Song-Dialog zeigt ein Regel-Anlass, ob der Song laut Regel dazugehört (blasses Häkchen); ein Klick legt eine Ausnahme fest.
6. Generator, Filter der Songliste und Auswertung behandeln beide Formen gleich: Ein Song gehört zum Anlass, wenn die Regel samt Ausnahmen passt oder er auf der Liste steht.

**Hinweise zur Umsetzung**

- Die Regel ist ein Ausschnitt von `GeneratorCriteria`, geprüft mit `buildFilter`. Dieselbe Technik braucht C8: Ein Anlass als Regel ist eine intelligente Kategorie.
- Migration: Regel als `jsonb` an der Kategorie, Tabelle für die Ausnahmen.
- Ob „Ski“ und „Roadtrip“ Listen bleiben oder zusammengehören (D3), entscheidet der Nutzer.
- Anlässe sind seit E8 die Kategorien mit `kind = 'occasion'`. Auch „Mitsingen“ ist als Anlass vorgeschlagen; als Regel „Mitsingen ab 4“ erledigte es zugleich B2.

### E10 · Ähnliche Songs im Dialog als Vorlage

Priorität mittel · Größe S–M

> Als Nutzer möchte ich beim Einordnen die ähnlichsten Songs meiner Bibliothek mit ihren Angaben sehen und als Vorlage nehmen können, damit ähnliche Songs ähnlich eingeordnet werden und ich sehe, woran ich mich orientiere.

**Heute:** Seit A6 schlägt der Dialog Kategorien vor („Passt vielleicht“) und nennt die übliche Stufe („ähnliche Songs: meist 4“). Welche Songs dahinterstehen, verrät nur der Tooltip als Zahl. Weil derselbe Interpret am stärksten zählt, bekommen Songs eines Interpreten leicht alle dieselben Kategorien (15 Songs von DAT ADAM).

**Akzeptanzkriterien**

1. Unter den Skalen stehen die drei ähnlichsten Songs als kleine Karten: Cover, Titel, Sterne, Energie, Stimmung, Mitsingen und Merkmale, dazu der Grund („gleicher Interpret“, „Cloud Rap, ähnliches Tempo“).
2. Höchstens zwei der drei stammen vom selben Interpreten.
3. „Wie diesen einordnen“ übernimmt Energie, Stimmung, Mitsingen und Merkmale in leere Felder, nie die Sterne. Danach passt man an.
4. Sobald Energie und Stimmung gesetzt sind, zählt auch der Abstand im Stimmungsfeld zur Ähnlichkeit.

**Hinweise zur Umsetzung**

- `similarGroups` in `frontend/src/lib/suggestions.ts` liefert die Kandidaten schon; nötig ist eine Rangfolge einzelner Songs statt nur der Mehrheiten.
- Die Mehrheitshinweise aus A6 können bleiben oder in den Karten aufgehen.
- Im Stimmungsfeld (seit E6) lassen sich die Kästchen der ähnlichsten Songs hervorheben, etwa mit einem Rahmen; dann sieht man beim Einordnen direkt, wo ähnliche Songs liegen.

### E11 · Kategorien prüfen und Auffälligkeiten zeigen

Priorität mittel · Größe M

> Als Nutzer möchte ich eine Kategorie über alle ihre Songs hinweg durchsehen und auf Widersprüche hingewiesen werden, damit meine Einordnung einheitlich wird, ohne dass ich jeden Song einzeln öffne.

**Akzeptanzkriterien**

1. Auf der Kategorien-Seite öffnet „Durchgehen“ alle Songs einer Kategorie als Liste, sortiert nach Stimmung und Energie, mit Cover und Reinhören. Ein Klick auf ✕ nimmt die Kategorie vom Song (mit „Rückgängig“).
2. Darunter steht „Könnte auch passen“: Songs ohne die Kategorie, die im Stimmungsfeld nah bei ihren Songs liegen oder ähnliche Merkmale tragen. Ein Klick fügt sie hinzu.
3. Die Auswertung bekommt „Auffälligkeiten“, jeweils mit Zahl und Link zu den Songs:
   - Kategorien an mehr als 40 % der Songs,
   - Paare, die fast immer zusammen vorkommen („Roadtrip“ und „Ski“: 14 von 15), mit „Zusammenführen“ (D3),
   - Gegensätze an einem Song („fröhlich“ und „melancholisch“, „entspannt“ und „aufpushend“),
   - Kategorie und Energie passen nicht zusammen („Party“ mit Energie unter 4, „aufpushend“ unter 3, „entspannt“ über 3),
   - Songs mit mehr Merkmalen als erlaubt (seit E8; in der Kopie vom 24.11.2026 18 Songs, 13 mit vier und 5 mit fünf) und, bis B2 umgesetzt ist, Kategorie und Skala „Mitsingen“, die sich widersprechen.
4. Erledigte Auffälligkeiten verschwinden; einzelne lassen sich als „passt so“ markieren.

**Hinweise zur Umsetzung**

- Die Paare berechnet die Auswertung schon („Häufige Kombinationen“). Für „fast immer zusammen“ zählt der Anteil (gemeinsame Songs geteilt durch alle Songs mit einer der beiden), nicht die bloße Zahl.
- Welche Paare Gegensätze sind und welche Kategorie zu welcher Energie passt, ist bis E7 eine feste Liste nach Namen; danach erledigt das Stimmungsfeld (seit E6) das meiste.
- „Passt so“ braucht eine kleine Tabelle; die Links zu den Songs brauchen die Filter aus B3 (wie D4).

### E12 · Fünferrunde: fünf Songs einer Stufe auf einmal ordnen

Priorität niedrig · Größe S–M

> Als Nutzer möchte ich beim Vergleichen ab und zu fünf Songs derselben Stufe auf einmal ordnen, damit die Reihenfolge mit weniger Antworten steht.

**Heute:** Die Seite „Vergleichen“ (E3) zeigt immer zwei Songs. Für 50 Songs mit 4 Sternen braucht eine brauchbare Reihenfolge rund 150 Antworten, gut zehn Minuten.

**Akzeptanzkriterien**

1. „Fünferrunde“ auf der Seite „Vergleichen“ zeigt fünf Songs derselben Stufe untereinander, jeweils mit Cover, Titel, Interpret und Reinhören.
2. Ordnen per Ziehen oder per Tastatur: **↑**/**↓** wählt einen Song, mit gedrückter **Umschalttaste** verschiebt er sich, **Enter** speichert, **Esc** bricht ab.
3. Gespeichert wird die Reihenfolge als zehn Einzelvergleiche (jeder gegen jeden), damit Plätze, Vorschläge und Generator unverändert weiterrechnen; „Rückgängig“ nimmt alle zehn zurück.
4. Die fünf Songs wählt die App wie die Paare: aus den gewählten Stufen, wenige Vergleiche, ähnlicher Stand. Songs ohne Sterne kommen nicht in eine Fünferrunde.

**Hinweise zur Umsetzung**

- `choosePair` in `backend/src/services/ranking.ts` lässt sich zu einer Auswahl von fünf erweitern; die zehn Vergleiche am besten in einer Transaktion über einen eigenen Endpunkt speichern.
- Paare, die man schon beantwortet hat, meidet die App ein halbes Jahr lang (`askedPairs`). In einer Fünferrunde lassen sie sich nicht ganz vermeiden; am besten nimmt die App fünf Songs, unter denen möglichst wenige solcher Paare sind.
- Zehn Vergleiche aus einer Fünferrunde wiegen so viel wie zehn einzelne. Wirkt das nach ein paar Runden zu stark, zählen sie halb.
- „Vergleichen“ hat mit dem Zwischenstand schon zwei Ansichten; die Fünferrunde wäre die dritte in `ViewTabs`. Danach zeigt der Zwischenstand sofort, was sie gebracht hat.

---

## F · Top 5

Seit dem 25.11.2026 wählt man auf der Seite „Top 5“ jede Woche (Montag bis Sonntag) die fünf Lieblingssongs in einer Reihenfolge, dazu bis zu zehn Honorable Mentions. Eine neue Woche lässt sich aus der vorigen übernehmen; jede Zeile zeigt die Veränderung gegenüber der Woche davor, der Verlauf alle anderen Wochen. Seit dem 22.12.2026 lässt sich in jeden Song reinhören, und aus den Wochen entstehen die Top 5 für Monat, Quartal und Jahr, die man von Hand anpassen kann. Die Stories bauen darauf auf.

### F1 · Top 5 am Stück abspielen, als Playlist behalten, teilen

Priorität mittel · Größe S

> Als Nutzer möchte ich meine Top 5 einer Woche, eines Monats oder des Jahres am Stück hören, als Playlist behalten oder als Text verschicken, damit ich sie auch außerhalb der App nutze.

**Heute:** In jeden Song lässt sich einzeln reinhören; die ganze Liste abspielen, kopieren oder exportieren geht nicht.

**Akzeptanzkriterien**

1. „Auf YouTube abspielen“ öffnet die gezeigten Top 5 als Wiedergabeliste, wahlweise mit den Honorable Mentions; wie bei Playlists zählen nur Songs mit YouTube-Link.
2. „Als Text kopieren“ ergibt „Meine Top 5 · KW 48“, darunter „1. Adele – Rolling In the Deep“ usw. und die Honorable Mentions.
3. „Als Playlist speichern“ legt eine Playlist „Top 5 · KW 48“ bzw. „Top 5 · Dezember 2026“ mit beiden Listen an; eine spätere Änderung der Top 5 ändert die Playlist nicht.

**Hinweise zur Umsetzung**

- `youtubeQueueUrl` und das Kopieren samt Rückfall auf ein Textfeld gibt es auf der Playlist-Seite schon.

### F2 · Dauerbrenner: Bestenliste über alle Wochen

Priorität niedrig · Größe S

> Als Nutzer möchte ich sehen, welche Songs am längsten und am höchsten in meinen Top 5 standen, damit die Wochen mit der Zeit eine Geschichte erzählen.

**Heute:** Die Top 5 eines Jahres zeigen die ersten zehn Songs mit Punkten und Wochen. Eine Liste über alle Jahre, die auch die Plätze danach zeigt, fehlt.

**Akzeptanzkriterien**

1. Neben „Jahr“ gibt es „Alle“: die Bestenliste über alle Wochen, so lang, wie es Songs mit Punkten gibt.
2. Sie nennt Punkte, Wochen in den Top 5, davon auf Platz 1, und den besten Platz; sortieren lässt sie sich nach Punkten oder Wochen.
3. Der Song-Dialog nennt „7 Wochen in den Top 5, zuletzt KW 48, bester Platz 1“.

**Hinweise zur Umsetzung**

- `evaluateWeeks` in `frontend/src/lib/top5Periods.ts` liefert die Bestenliste schon, wenn man ihr alle Wochen gibt; es fehlt nur die Zahl der ersten Plätze.

---

## Weitere Ideen, nur angerissen

- **Interpreten-Seite:** alle Songs eines Interpreten, Ø Bewertung, häufigste Kategorien, „Mehr von diesem Interpreten“ (A11).
- **Zeitverlauf in der Auswertung:** Songs pro Monat hinzugefügt; wie sich Genres und Energie über die Zeit verschieben.
- **„Was höre ich jetzt?“:** Stimmung wählen und einen (oder fünf) passende Songs direkt abspielen.
- **Einschätzung per KI** (optional, mit eigenem API-Schlüssel): Stimmung und Energie bekannter Songs vorschlagen lassen. Das widerspricht allerdings dem Grundsatz, möglichst wenig nach außen zu geben; die Vorschläge aus ähnlichen Songs der Bibliothek (seit A6) sind die lokale Alternative.

---

## Befund vom 23.11.2026

Auswertung der echten Bibliothek (92 Songs, nur lesend) als Grundlage für Block E:

| Punkt | Ergebnis | Folge |
|---|---|---|
| Verteilung der Sterne | 2 Sterne: 7 Songs, 3: 27, 4: 50 (54 %), 5: 8; 1 Stern nie | E2, E3 (umgesetzt) |
| Maßstab über die Zeit | 13.11. (18 Songs): im Schnitt 3,1 Sterne und 2,2 Kategorien; 21.11. (73 Songs): 3,8 Sterne und 6,9 Kategorien | E2, E5 |
| Kategorien je Song | im Schnitt 6,0; bei 2 Sternen 2,7, bei 5 Sternen 9,6; „I Will Survive“ trägt 15, darunter Party, Sport, Fokus, entspannt und gemütlich | E1, E8 (umgesetzt) |
| Verbreitung (Songs vom 21.11.) | „Mitsingen“ 75 %, „fröhlich“ 67 %, „groovy“ 62 %, „verträumt“ 58 % | E6 und E8 (umgesetzt) |
| Energie je Kategorie | Die meisten großen Kategorien reichen von Energie 2 bis 5; Energie 1 kommt nicht vor | E6 (umgesetzt) |
| Widersprüche | 7 Songs „fröhlich“ und „melancholisch“, 2 „entspannt“ und „aufpushend“, 5 „Party“-Songs mit Energie 3 | E6 (umgesetzt), E11 |
| Doppelungen | „Roadtrip“ und „Ski“ teilen sich 14 von 15 Songs; „wütend“ und „agressiv“; Kategorie und Skala „Mitsingen“ widersprechen sich bei 16 Songs | B2, D3, E9 |
| Interpreten | 15 Songs von DAT ADAM, meist mit denselben Kategorien | E10 |
| Später geändert | 2 von 92 Songs wurden nach dem Anlegen noch einmal bearbeitet | E5 |
| Playlists | noch keine gespeichert | – |

## Prüfungen vom 22.12.2026

Beim Umsetzen von Reinhören und der Top 5 für Monat, Quartal und Jahr:

| Punkt | Ergebnis | Folge |
|---|---|---|
| Migration 016 | Auf einer Kopie der echten Bibliothek (130 Songs, 2 Wochen mit Top 5, Stand 015) eingespielt: sauber; sie legt nur eine neue Tabelle an | Vor dem Update der echten App trotzdem sichern (D1 bzw. README) |
| Hörproben | 129 der 130 Songs haben einen Apple-Link, der letzte einen YouTube-Link | Reinhören geht bei allen |
| Schnelles Durchhören | Bisher spielte bei zwei schnellen Klicks der Song, dessen Hörprobe zuerst gefunden war; wer den Dialog während der Suche schloss, hörte ihn trotzdem | Behoben für alle Stellen (`frontend/src/lib/preview.ts`) |
| Wochen am Monatswechsel | KW 49/2026 beginnt am 30. November, KW 53 endet am 3. Januar | Es zählt der Donnerstag, wie bei der Kalenderwoche; die letzten Tage eines Jahres gehören damit je nach Woche schon zum nächsten |
| Auswertung | Über 20 Zeiträume aus 51 erfundenen Wochen gleich wie eine zweite Rechnung in SQL | – |
| Erste Änderung an einer Auswertung | Eine Hinweiskarte über der Liste verschob alle Zeilen, der nächste Klick hätte einen anderen Song getroffen | Der Hinweis steht jetzt dort, wo vorher der Text zur Auswertung stand |

Beim Umsetzen des Zwischenstands:

| Punkt | Ergebnis | Folge |
|---|---|---|
| Die ersten echten Vergleiche | 75 Antworten in gut einer Viertelstunde. Verglichen sind 81 der 130 Songs: alle 38 ohne Sterne (ein- bis dreimal), alle mit 2 und 3 Sternen, aber nur 9 der 50 mit 4 und keiner mit 5 | Eine Rangliste nur je Stufe hätte wenig gezeigt; der Zwischenstand ordnet alle zusammen, auch die ohne Sterne |
| Gleicher Stand | Kein Vergleich ist genau so alt wie ein anderer. Vier Songs mit derselben Bilanz gegen gleich starke Songs standen deshalb auf vier verschiedenen Plätzen | Stärken, die höchstens um 0,002 abweichen, gelten als gleich (`TIE_TOLERANCE` in `backend/src/services/ranking.ts`). In der echten Bibliothek teilen sich so 30 der 81 verglichenen Songs einen Platz; simuliert sind es nach 1200 Vergleichen noch 17 von 130 |
| Gleiche Bilanz, anderer Platz | Vier Songs mit 3 Sternen und je zwei Siegen stehen auf Platz 1 bis 4, weil ein Sieg gegen einen starken Song mehr zählt | Gewollt; „So entsteht die Reihenfolge“ im Zwischenstand erklärt es |
| Umschalter am Handy | Bei 360 × 740 px rutschten die Antwortknöpfe unter den Rand | Untertitel der Seite auf zwei Zeilen gekürzt, die Knöpfe sind wieder ganz zu sehen |
| Tasten nach einem Klick auf einen Link | Wer „Vergleichen“ über die Navigation öffnete, dessen Leertaste scrollte, statt zu überspringen, und die Rücktaste nahm nichts zurück | Behoben; ausgenommen ist nur die Leertaste auf einem fokussierten Knopf |
| Tabelle nach „Beenden“ | Bei 360 px Breite ragte die Spalte „Vergleiche je Song“ über den Rand, schon seit E3 | Behoben: Auf dem Handy brechen die Überschriften um, und die Spalten rücken zusammen. Ab 340 px passt die Tabelle in die Karte |

Beim Umsetzen der neuen Vorschläge und der Historie:

| Punkt | Ergebnis | Folge |
|---|---|---|
| Bisherige Vorschläge für andere Sterne | Nötig waren fünf Vergleiche mit der Nachbarstufe. Simuliert ab dem echten Stand (acht Läufe) gab es den ersten Vorschlag erst nach rund 250 Vergleichen; Songs, die alles gewonnen oder verloren hatten, bekamen bis 300 Vergleiche gar keinen. Von 2 auf 1 Stern ging es nie, weil kein Song einen Stern hat | Wer nach mindestens fünf Vergleichen fast alle gewonnen hat, bekommt einen Stern mehr vorgeschlagen, im umgekehrten Fall einen weniger (`SWEEP_SHARE` in `backend/src/services/ranking.ts`). Gibt es fünf direkte Vergleiche mit der Nachbarstufe, entscheiden weiter nur sie |
| Treffen diese Vorschläge? | Simuliert stimmen 91 % nach 300, 95 % nach 400 und alle nach 500 Vergleichen. Schon nach drei Vergleichen vorzuschlagen, wäre anfangs nur in 25 bis 40 % der Fälle richtig | Es bleibt bei mindestens fünf Vergleichen |
| Hin und Her | Nimmt man in der Simulation jeden Vorschlag an, wechseln nicht mehr Songs mehrfach die Stufe als mit der alten Regel, und die Sterne passen am Ende etwas besser | – |
| Erste echte Vorschläge | Nach 141 echten Vergleichen gibt es mit der neuen Regel einen Vorschlag für einen Song mit Sternen: sechsmal verloren, einmal gleich gern, von 2 auf 1 | Übernehmen muss man ihn weiter selbst |
| Geänderte Antworten | Eine Antwort von früher zu ändern, sagt, was man heute lieber hört | Sie zählt wie ein neuer Vergleich, behält aber ihre Stelle in der Historie, damit beim Ändern nichts verrutscht |

Beim Umsetzen der Auswahl nach Stufen:

| Punkt | Ergebnis | Folge |
|---|---|---|
| Verteilung nach 182 echten Vergleichen | Songs ohne Sterne kommen zuerst: Sie hatten im Schnitt 4,8 Vergleiche, Songs mit 4 Sternen 1,2 und die neun mit 5 Sternen 0,3 | Mit der Auswahl kommen auch die Lieblingssongs gleich dran |
| Doppelte Fragen | Von den 182 Antworten galten sieben einem Paar, das am selben Tag schon dran war: sechsmal rund drei Stunden vorher, einmal keine halbe Stunde. Simuliert wären es rund 40 der nächsten 300 gewesen, bei „nur 5 Sterne“ (neun Songs, 36 Paare) sogar 11 von 36 | Ein beantwortetes Paar kommt erst nach einem halben Jahr wieder oder wenn es kein neues mehr gibt; dann sagt die Seite es dazu. Simuliert trifft die Reihenfolge den Geschmack bei gleich vielen Antworten besser |
| 5 Sterne und ohne Sterne | Nach fünf Vergleichen fragte die App einen Song ohne Sterne nicht mehr ab. In dieser Auswahl wären neun der elf nie vorgekommen | Wer sie auswählt, sieht sie weiter: bei höchstens jedem zweiten Paar, damit auch die mit Sternen drankommen |
| Nur ohne Sterne | Untereinander verglichen ließe sich nicht sagen, in welche Stufe die Songs gehören | Die Gegner kommen dann aus allen Stufen |
| Platz am Handy | Bei 360 × 740 px waren unter den Antworten noch 22 px frei, die Auswahl brauchte zwei Zeilen | Dort ohne die Zahl der Songs und mit kürzerem Untertitel: eine Zeile, die Antworten bleiben im Bild |

## Prüfungen vom 25.11.2026

Beim Umsetzen der Top 5 der Woche:

| Punkt | Ergebnis | Folge |
|---|---|---|
| Migration 015 | Zusammen mit 010 bis 014 auf einer Kopie der echten Bibliothek (92 Songs, Stand 009) eingespielt: sauber, die Tabelle startet leer | Vor dem Update der echten App trotzdem sichern (D1 bzw. README) |
| Navigation am Handy | Mit acht Punkten liefen die Beschriftungen bei 360 px ineinander („MerklisteVergleichen“), und „Top 5“ brach in zwei Zeilen um | Unter 520 px Breite zwei Reihen zu je vier Punkten; die Leiste ist dort gut 40 px höher |
| Auswahl nach Anlagedatum | Verworfen: 73 der 92 Songs stammen vom 21.11.2026, „in den letzten 14 Tagen angelegt“ hätte fast alle nach vorn geholt | Die Auswahl zeigt erst die Songs der Woche davor, dann alle nach Bewertung samt Platz aus dem Vergleichen |
| Schnelles Umsortieren | Drei Klicks kurz hintereinander: Die Anfragen laufen nacheinander, danach stimmen Server und Anzeige überein; neu geladen wird erst nach der letzten | – |
| Gelöschte Songs | Ein gelöschter Song verschwindet aus allen Wochen, auch aus früheren; die übrigen rücken auf, bleiben aber in den Top 5 bzw. bei den Honorable Mentions | Gewollt, wie bei Playlists |

## Prüfungen vom 24.11.2026

Beim Umsetzen von E3, E6 und E8:

| Punkt | Ergebnis | Folge |
|---|---|---|
| Migrationen 010 bis 012 | Auf einer Kopie der echten Bibliothek (92 Songs, Stand 009) eingespielt: sauber, die Tabelle für Vergleiche startet leer | Vor dem Update der echten App trotzdem sichern (D1 bzw. README) |
| Plätze nach wenigen Vergleichen | Nie verglichene Songs gelten als Mitte ihrer Stufe. Wer einmal verliert, steht deshalb sofort hinter ihnen („Platz 49 von 50“), wer einmal gewinnt, vorn | Gewollt, der Platz zeigt den Stand des Modells; brauchbar wird die Reihenfolge nach etwa sechs Vergleichen je Song. Nie verglichene Songs zeigen „Noch nicht verglichen“ statt eines Platzes |
| Vorschläge für andere Sterne | Paare aus Nachbarstufen kommen nur „ab und zu“: etwa jedes fünfte Paar, und nur für Songs mit mindestens drei Vergleichen. Bis ein Song fünf davon hat, dauert es voraussichtlich einige Runden (geschätzt, mit echten Antworten noch nicht beobachtet) | Seit dem 22.12.2026 reicht es auch, fast alles zu gewinnen oder zu verlieren, siehe [Prüfungen vom 22.12.2026](#prüfungen-vom-22122026). Kommen Vorschläge immer noch zu langsam: den Anteil der Nachbarpaare erhöhen (`NEIGHBOR_SHARE` in `ranking.ts`) |
| Navigation am Handy | Mit dem siebten Punkt ragte die Leiste bei 360 px Breite um 23 px über den Rand | Bis 420 px Breite weicht das Logo; ein achter Punkt passt nicht mehr |
| Migration 013 | Zusammen mit 010 bis 012 auf einer Kopie der echten Bibliothek eingespielt: sauber. Danach hat noch kein Song eine Stimmung | Das Feld bleibt leer und ein Stimmungsfilter findet nichts, bis E7 Startwerte bringt oder Songs von Hand eingeordnet sind |
| Gleiche Namen | Sechs Bereiche des Feldes heißen wie vorhandene Kategorien (fröhlich, melancholisch, entspannt, aufpushend, wütend, nachdenklich) | Im Generator stehen die Bereiche unter „Stimmung“; die Doppelung verschwindet mit E7 |
| Länge des Song-Dialogs | Das Feld macht den Dialog gut 200 px höher, auch in der Schnellerfassung | Beobachten; wird es lästig, das Feld in der Schnellerfassung einklappbar machen |
| Migration 014 | Zusammen mit 010 bis 013 auf einer Kopie der echten Bibliothek eingespielt: sauber. Vorgeschlagen: 8 Merkmale, 9 Anlässe (darunter „Mitsingen“) und 8 Stimmungen | Nach dem Update einmal „Arten prüfen“ auf der Seite Kategorien |
| Merkmale je Song | Mit den vorgeschlagenen Arten tragen 18 Songs mehr als drei Merkmale (13 vier, 5 fünf), 20 Songs keines | Sie behalten sie; E11 soll sie zeigen |
| Häufige Kategorien | Ab 40 % der Songs: fröhlich 63 %, Mitsingen 61 %, groovy 49 %, verträumt 46 %, aufpushend 42 % | fröhlich und aufpushend löst E7 ab, Mitsingen B2 (oder E9 als Regel); bei groovy und verträumt helfen Beschreibung und Beispielsongs |
| Genre „Soundtracks“ | Beim Umwandeln von „Filmmusik“ trug ein Song schon „Soundtracks“ (Mehrzahl), das die Genre-Liste nicht als „Soundtrack“ kennt | In B6 aufgenommen |
| Umwandeln und gespeicherte Kriterien | „In Genre umwandeln“ stellt gespeicherte Generator-Kriterien nicht um; eine dort gewünschte Kategorie fällt beim Laden als Vorlage weg | Bisher ist keine Playlist gespeichert; sonst wie D3 die Kriterien umstellen |

## Prüfungen vom 21.11.2026

Beim Umsetzen von A1–A7, A9, A13, A15 und A16:

| Punkt | Ergebnis | Folge |
|---|---|---|
| Sprache der Texte bei MusicBrainz (A16) | Die Aufnahmesuche liefert keine Sprache mit (`text-representation` fehlt in den Treffern) | Die Sprache schlägt die App nur nach Genre und Titel vor |
| Erstveröffentlichung bei MusicBrainz (A7) | Bei bekannten Songs liefert die Aufnahmesuche vor allem Live- und Sampler-Fassungen, die Originalsingle fehlt oft unter den 25 Treffern; dazu antwortet MusicBrainz zeitweise mit 503 | Zusätzlich eine Suche nach Singles und EPs mit dem Titel; scheitert sie, gibt es kein Jahr statt eines geratenen |
| „Explicit“ bei iTunes (A15) | Die Suche liefert bei expliziten Songs meist die entschärfte Fassung („cleaned“), auch mit `explicit=Yes` | „cleaned“ zählt als explizit |
| Suche von YouTube Music (A5) | Zugriff auf die interne Schnittstelle beim Entwickeln nicht freigegeben, Antworten ungeprüft | Neue Story A18, Entscheidung offen |
| Gebauter Container (A9) | Hörprobe von `audio-ssl.itunes.apple.com` und Player von `youtube-nocookie.com` laufen unter den neuen Regeln `media-src` und `frame-src` ohne Fehler | – |
| Migrationen 010 und 011 | Auf einer Kopie der echten Bibliothek (37 Songs, Stand 009) eingespielt: sauber, alle Songs unverändert, neue Angaben leer | Vor dem Update der echten App trotzdem sichern (D1 bzw. README) |

## Prüfungen vom 20.11.2026

| Punkt | Ergebnis | Folge |
|---|---|---|
| song.link-Schnittstelle für A5 (umgesetzt) | Seit 31.07.2026 abgeschaltet: `401 PUBLIC_API_ACCESS_DEPRECATED`, keine neuen Schlüssel, Freischaltung nur auf Antrag bei „berechtigtem, dauerhaftem Bedarf“ | A5 nutzt jetzt Wikidata und MusicBrainz (offiziell, zusammen 6 von 6 Testsongs); der Rückfall über die inoffizielle Suche von YouTube Music ist noch offen (A18) |
| Playlist-Export der Apple-Music-App unter Windows (A10) | Gibt es nicht; iTunes verwaltet neben den neuen Apps nur noch Podcasts und Hörbücher; Export als Text nur noch in der Musik-App auf dem Mac | Neue Story A17: Playlist über ihren Teilen-Link übernehmen (getestet mit Apples und eigenen Playlists, bis 300 Songs); zusätzlich CSV aus Fremddiensten |
| Sicherheitsregeln für Hörprobe und YouTube-Player (A9, umgesetzt) | Heute blockiert; mit `media-src` und `frame-src` frei. Der Player braucht wegen `Referrer-Policy: no-referrer` zusätzlich `referrerpolicy` am iframe, sonst „Error 153“ | So umgesetzt in A9 (`frontend/nginx/default.conf.template`, `YoutubeEmbed`) |

Quellen:

- [Abkündigung der Songlink-/Odesli-Schnittstelle](https://linktree.notion.site/API-d0ebe08a5e304a55928405eb682f6741)
- [Apple Music User Guide for Windows](https://support.apple.com/guide/music-windows/welcome/windows) (kein Kapitel zum Export)
- [Apple: Apple Music, Apple TV, Apple Devices und iTunes für Windows](https://support.apple.com/118290) (iTunes nur noch für Podcasts und Hörbücher)
- [Apple Community: „Export a playlist from the Apple Music app on Windows?“](https://discussions.apple.com/thread/255833478)
- [Apple: Playlists in iTunes auf dem PC sichern](https://support.apple.com/guide/itunes/save-a-copy-of-your-playlists-itns2998/windows) (gilt nur für iTunes)
- [TuneMyMusic: Apple Music to File](https://www.tunemymusic.com/transfer/apple-music-to-file)
- [PlaylistGo: Testbericht zu TuneMyMusic](https://www.playlistgo.io/reviews/tunemymusic-alternative/) (Grenze von 500 Songs in der kostenlosen Fassung)
