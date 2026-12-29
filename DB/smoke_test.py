"""Exercise the schema in a disposable SQLite database."""
import sqlite3
from pathlib import Path


db = sqlite3.connect(':memory:')
db.executescript(Path(__file__).with_name('schema.sql').read_text(encoding='utf-8'))


def expect_rejection(sql):
    try:
        with db:
            db.execute(sql)
    except sqlite3.IntegrityError:
        return
    raise AssertionError(f'Unexpectedly accepted: {sql}')


insert = """INSERT INTO submissions (username, coined_word, country, first_source)
            VALUES ('Zoë', '月lume', '日本', '日本語')"""
expect_rejection(insert)  # Missing source at commit.
with db:
    db.execute(insert)
    db.execute("INSERT INTO source_languages VALUES (1, '日本語')")

assert db.execute('''SELECT username, coined_word, country, submitted_on = date('now')
                     FROM submissions''').fetchone() == ('Zoë', '月lume', '日本', 1)
expect_rejection('DELETE FROM source_languages')
expect_rejection("INSERT INTO source_languages VALUES (1, '日本語')")
expect_rejection("INSERT INTO imitated_words VALUES (99, 'lume', 'Português')")
expect_rejection("INSERT INTO imitated_words VALUES (1, ' ', 'Português')")

with db:
    db.execute("INSERT INTO source_languages VALUES (1, 'Português')")
    db.execute("INSERT INTO imitated_words VALUES (1, 'lume', 'Português'), (1, '月', '日本語')")

with db:
    db.execute('DELETE FROM submissions')
assert not db.execute('SELECT * FROM source_languages').fetchall()
assert not db.execute('SELECT * FROM imitated_words').fetchall()
db.close()
print('Smoke test passed')
