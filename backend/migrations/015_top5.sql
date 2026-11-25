-- Top 5 der Woche: Jede Woche wählt man seine fünf Lieblingssongs in einer Reihenfolge, dazu
-- Honorable Mentions – Songs, die es knapp nicht hineingeschafft haben. Eine Woche läuft von
-- Montag bis Sonntag und heißt nach ihrem Montag. Hat eine Woche keine Zeile, ist sie noch nicht
-- gewählt. Wird ein Song gelöscht, verschwindet er auch aus den Wochen; die übrigen rücken auf,
-- bleiben aber in den Top 5 bzw. bei den Honorable Mentions.

CREATE TABLE top5_songs (
    -- Montag der Woche
    week_start date     NOT NULL CHECK (extract(isodow FROM week_start) = 1),
    song_id    integer  NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    -- 1 bis 5: Platz in den Top 5; 6 bis 15: die Honorable Mentions in ihrer Reihenfolge
    position   smallint NOT NULL CHECK (position BETWEEN 1 AND 15),
    PRIMARY KEY (week_start, song_id),
    CONSTRAINT top5_songs_unique_position UNIQUE (week_start, position)
);

CREATE INDEX top5_songs_song_idx ON top5_songs (song_id);
