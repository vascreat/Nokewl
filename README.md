# Nokewl

Type in English (QWERTY), Russian (ЙЦУКЕН), or French (AZERTY) without changing your system keyboard. Choose a layout and use the physical keyboard in the text area or click the on-screen keys. Text stays in the page and is not sent to the server.

## Run the keyboard

```sh
cd Frontend
npm ci
npm run dev
```

Open the local URL Vite prints. Run `npm run build` for a production build.

## Run the word-library API

From the project root, in a separate terminal:

```sh
python3 backend/app.py
```

The local development API initializes `DB/words.sqlite3` and listens on `127.0.0.1:8000`. `GET /api/words?q=...` lists up to 50 matching entries. `POST /api/words` accepts JSON with `username`, `coined_word`, `country`, `languages` (a list of strings), and optional `imitations` (a list of objects with `word` and `language`). The keyboard UI does not call the API or include a submission form.
