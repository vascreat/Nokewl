# SQLite word library

From `DB/`, initialize a fresh database with the SQLite CLI:

```sh
sqlite3 words.db < schema.sql
sqlite3 words.db
```

Enable foreign keys **on every connection**, before starting a transaction.
Insert the submission and its sources in one transaction: `first_source` must
match one of its source rows at commit. This also prevents deleting the last
source. Imitated words are optional and carry their own language labels.

Example for the fresh database:

```sql
PRAGMA foreign_keys = ON;
BEGIN;
INSERT INTO submissions (id, username, coined_word, country, first_source)
VALUES (1, 'Zoë', '月lume', '日本', '日本語');
INSERT INTO source_languages (submission_id, language)
VALUES (1, '日本語'), (1, 'Português');
INSERT INTO imitated_words (submission_id, word, language)
VALUES (1, 'lume', 'Português');
COMMIT;

SELECT coined_word, username, country, submitted_on, language
FROM submissions JOIN source_languages ON submissions.id = submission_id;
```

`submitted_on` defaults to the UTC date (`YYYY-MM-DD`). Text supports Unicode;
country and language labels are free text. Deleting a submission removes its
source and imitation rows.

Run `python3 smoke_test.py` from this directory to test in memory using only
the Python standard library.
