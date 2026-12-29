"""Local development API for the word library."""
import json
import os
import sqlite3
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parent.parent
DB = Path(os.environ.get('WORD_DB', ROOT / 'DB/words.sqlite3'))


def connect():
    db = sqlite3.connect(DB)
    db.execute('PRAGMA foreign_keys = ON')
    db.row_factory = sqlite3.Row
    return db


def text(value):
    if not isinstance(value, str) or not 1 <= len(value.strip()) <= 120 or '\x00' in value:
        raise ValueError('Each field must contain 1–120 characters.')
    return value.strip()


class API(BaseHTTPRequestHandler):
    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path != '/api/words':
            return self.reply(404, {'error': 'Not found'})
        query = parse_qs(url.query).get('q', [''])[0].strip().casefold()
        try:
            with closing(connect()) as db:
                db.create_function('fold', 1, str.casefold)
                rows = db.execute('''SELECT id, username, coined_word, country, submitted_on
                    FROM submissions WHERE instr(fold(coined_word), ?) > 0
                    ORDER BY submitted_on DESC, id DESC LIMIT 50''', (query,)).fetchall()
                entries = []
                for row in rows:
                    entry = dict(row)
                    entry['languages'] = [r[0] for r in db.execute(
                        'SELECT language FROM source_languages WHERE submission_id = ? ORDER BY language', (row['id'],))]
                    entry['imitations'] = [dict(r) for r in db.execute(
                        'SELECT word, language FROM imitated_words WHERE submission_id = ? ORDER BY word, language', (row['id'],))]
                    entries.append(entry)
        except sqlite3.Error:
            return self.reply(500, {'error': 'Could not read the library.'})
        self.reply(200, entries)

    def do_POST(self):
        if self.path != '/api/words':
            return self.reply(404, {'error': 'Not found'})
        if self.headers.get_content_type() != 'application/json':
            return self.reply(415, {'error': 'Expected JSON.'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 32768:
                return self.reply(413, {'error': 'Expected a body of at most 32 KiB.'})
            data = json.loads(self.rfile.read(size).decode('utf-8'))
            if not isinstance(data, dict):
                raise ValueError('Expected an object.')
            username, word, country = (text(data.get(k)) for k in ('username', 'coined_word', 'country'))
            sources, examples = data.get('languages'), data.get('imitations', [])
            if not isinstance(sources, list) or not 1 <= len(sources) <= 20:
                raise ValueError('Provide 1–20 source languages.')
            if not isinstance(examples, list) or len(examples) > 20 or not all(isinstance(r, dict) for r in examples):
                raise ValueError('Provide up to 20 imitated words.')
            sources = list(dict.fromkeys(map(text, sources)))
            examples = set((text(r.get('word')), text(r.get('language'))) for r in examples)
            for value in (username, word, country, *sources, *(s for pair in examples for s in pair)):
                value.encode('utf-8')
        except ValueError as error:
            return self.reply(400, {'error': 'Invalid JSON or Unicode.' if isinstance(error, (json.JSONDecodeError, UnicodeError)) else str(error)})
        try:
            with closing(connect()) as db, db:
                cursor = db.execute('''INSERT INTO submissions (username, coined_word, country, first_source)
                    VALUES (?, ?, ?, ?)''', (username, word, country, sources[0]))
                key = cursor.lastrowid
                db.executemany('INSERT INTO source_languages VALUES (?, ?)', [(key, lang) for lang in sources])
                db.executemany('INSERT INTO imitated_words VALUES (?, ?, ?)', [(key, w, lang) for w, lang in examples])
        except sqlite3.Error:
            return self.reply(500, {'error': 'Could not save the submission.'})
        self.reply(201, {'id': key})


if __name__ == '__main__':
    with closing(connect()) as db:
        db.execute('PRAGMA journal_mode = WAL')
        db.executescript((ROOT / 'DB/schema.sql').read_text().replace('CREATE TABLE ', 'CREATE TABLE IF NOT EXISTS '))
    with ThreadingHTTPServer(('127.0.0.1', int(os.environ.get('PORT', '8000'))), API) as server:
        print(f'Word library API on http://127.0.0.1:{server.server_port}', flush=True)
        server.serve_forever()
