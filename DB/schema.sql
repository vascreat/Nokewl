PRAGMA foreign_keys = ON;

CREATE TABLE submissions (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL CHECK (trim(username) <> ''),
    coined_word TEXT NOT NULL CHECK (trim(coined_word) <> ''),
    country TEXT NOT NULL CHECK (trim(country) <> ''),
    submitted_on TEXT NOT NULL DEFAULT CURRENT_DATE
        CHECK (date(submitted_on, '+0 days') IS submitted_on),
    -- Require at least one source by the time the transaction commits.
    first_source TEXT NOT NULL,
    FOREIGN KEY (id, first_source) REFERENCES source_languages(submission_id, language)
        DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE source_languages (
    submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    language TEXT NOT NULL CHECK (trim(language) <> ''),
    PRIMARY KEY (submission_id, language)
);

CREATE TABLE imitated_words (
    submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    word TEXT NOT NULL CHECK (trim(word) <> ''),
    language TEXT NOT NULL CHECK (trim(language) <> ''),
    PRIMARY KEY (submission_id, word, language)
);
