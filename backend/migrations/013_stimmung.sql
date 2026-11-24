-- Stimmung: von 1 (düster) bis 5 (euphorisch), als Skala wie Energie und Mitsingen. Zusammen mit
-- der Energie ergibt sie das Stimmungsfeld (Stimmung nach rechts, Energie nach oben). Bestehende
-- Songs haben noch keine Angabe; die Stimmungs-Kategorien bleiben bis auf Weiteres wirksam.

ALTER TABLE songs ADD COLUMN mood smallint CHECK (mood BETWEEN 1 AND 5);
