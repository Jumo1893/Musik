-- Top 5 für Monat, Quartal und Jahr: Berechnet werden sie aus den Top 5 der Wochen (top5_songs).
-- Hier steht nur, was von Hand angepasst wurde – dann die ganze Liste, so wie sie gelten soll. Hat
-- ein Zeitraum keine Zeile, gilt die Auswertung der Wochen. Wird ein Song gelöscht, verschwindet er
-- auch hier; die übrigen rücken auf, bleiben aber in den Top 5 bzw. bei den Honorable Mentions.

CREATE TABLE top5_period_songs (
    -- month: Monat, quarter: Quartal, year: Jahr
    kind         text     NOT NULL CHECK (kind IN ('month', 'quarter', 'year')),
    -- Erster Tag des Zeitraums
    period_start date     NOT NULL,
    song_id      integer  NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    -- 1 bis 5: Platz in den Top 5; 6 bis 15: die Honorable Mentions in ihrer Reihenfolge
    position     smallint NOT NULL CHECK (position BETWEEN 1 AND 15),
    PRIMARY KEY (kind, period_start, song_id),
    CONSTRAINT top5_period_songs_unique_position UNIQUE (kind, period_start, position),
    CONSTRAINT top5_period_songs_first_day CHECK (period_start = date_trunc(kind, period_start::timestamp)::date)
);

CREATE INDEX top5_period_songs_song_idx ON top5_period_songs (song_id);
