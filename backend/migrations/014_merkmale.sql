-- Arten der Kategorien: Merkmal (feature, was einen Song ausmacht), Anlass (occasion, wofür man
-- ihn hört) und – bis die Skala „Stimmung“ die Stimmungs-Kategorien abgelöst hat – Stimmung (mood).
-- Für die vorhandenen Kategorien ist die Art nach dem Namen vorgeschlagen; in der App bestätigt man
-- sie einmal (settings.category_kinds_confirmed_at). Unbekannte Namen gelten als Merkmal.

ALTER TABLE categories
    ADD COLUMN kind text NOT NULL DEFAULT 'feature' CHECK (kind IN ('feature', 'occasion', 'mood'));

UPDATE categories SET kind = 'mood'
 WHERE lower(name) IN ('fröhlich', 'melancholisch', 'entspannt', 'gemütlich', 'aufpushend', 'wütend',
                       'agressiv', 'aggressiv', 'nachdenklich', 'traurig', 'euphorisch', 'bittersüß');

-- „Mitsingen“ gehört eigentlich in die gleichnamige Skala; als Anlass zählt es bis dahin nicht zu
-- den Merkmalen eines Songs.
UPDATE categories SET kind = 'occasion'
 WHERE lower(name) IN ('fokus', 'party', 'sport', 'roadtrip', 'sommer', 'winter', 'ski', 'mitsingen',
                       'aufwachen', 'einschlafen', 'arbeiten', 'lernen', 'kochen', 'autofahrt', 'workout');

-- Bis zu drei Beispielsongs je Kategorie, in der gewählten Reihenfolge.
CREATE TABLE category_examples (
    category_id integer  NOT NULL REFERENCES categories (id) ON DELETE CASCADE,
    song_id     integer  NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    position    smallint NOT NULL CHECK (position BETWEEN 1 AND 3),
    PRIMARY KEY (category_id, song_id),
    CONSTRAINT category_examples_unique_position UNIQUE (category_id, position)
);

CREATE INDEX category_examples_song_idx ON category_examples (song_id);

-- Einstellungen der App, genau eine Zeile. Fehlt sie, gelten die Standardwerte.
CREATE TABLE settings (
    id                          boolean     PRIMARY KEY DEFAULT true CHECK (id),
    -- So viele Merkmale soll ein Song höchstens tragen.
    max_features                smallint    NOT NULL DEFAULT 3 CHECK (max_features BETWEEN 1 AND 10),
    -- Wann die vorgeschlagenen Arten der Kategorien bestätigt wurden; NULL: noch nicht
    category_kinds_confirmed_at timestamptz
);

INSERT INTO settings DEFAULT VALUES;
