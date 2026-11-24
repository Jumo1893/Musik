-- Vergleiche (E3): Von zwei Songs sagt man nur, welchen man lieber hört. Aus den Antworten
-- entsteht eine Reihenfolge innerhalb jeder Sternstufe; berechnet wird sie jeweils neu.
-- Übersprungene Paare werden nicht gespeichert.

CREATE TABLE comparisons (
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    left_song_id  integer     NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    right_song_id integer     NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    -- left: den linken lieber, right: den rechten lieber, equal: beide gleich gern
    result        text        NOT NULL CHECK (result IN ('left', 'right', 'equal')),
    created_at    timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT comparisons_different_songs CHECK (left_song_id <> right_song_id)
);

CREATE INDEX comparisons_left_song_idx ON comparisons (left_song_id);
CREATE INDEX comparisons_right_song_idx ON comparisons (right_song_id);
CREATE INDEX comparisons_created_idx ON comparisons (created_at);
