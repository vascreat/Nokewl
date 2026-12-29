export const languages = [
  { id: 'ru', label: 'Russian', layout: 'ЙЦУКЕН' },
  { id: 'en', label: 'English', layout: 'QWERTY' },
  { id: 'fr', label: 'French', layout: 'AZERTY' },
] as const
export type Language = typeof languages[number]['id']

export const rows = [
  'Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal',
  'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash',
  'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote',
  'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash',
].map(row => row.split(' '))

const layers: Record<Language, [string[], string[]]> = {
  en: [['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'],
       ['~!@#$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', 'ZXCVBNM<>?']],
  ru: [['ё1234567890-=', 'йцукенгшщзхъ\\', 'фывапролджэ', 'ячсмитьбю.'],
       ['Ё!"№;%:?*()_+', 'ЙЦУКЕНГШЩЗХЪ/', 'ФЫВАПРОЛДЖЭ', 'ЯЧСМИТЬБЮ,']],
  fr: [['²&é"\'(-è_çà)=', 'azertyuiop^$*', 'qsdfghjklmù', 'wxcvbn,;:!'],
       ['²1234567890°+', 'AZERTYUIOP¨£µ', 'QSDFGHJKLM%', 'WXCVBN?./§']],
}

export const layouts = Object.fromEntries(languages.map(({ id }) => [id,
  Object.fromEntries(rows.flatMap((row, r) => row.map((code, c) => [code,
    [layers[id][0][r][c], layers[id][1][r][c]],
  ]))),
])) as Record<Language, Record<string, [string, string]>>

export const frenchAltGr: Record<string, string> = {
  Digit2: '~', Digit3: '#', Digit4: '{', Digit5: '[', Digit6: '|', Digit7: '`',
  Digit8: '\\', Digit9: '^', Digit0: '@', Minus: ']', Equal: '}', KeyE: '€', BracketRight: '¤',
}
