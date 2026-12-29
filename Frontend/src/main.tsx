import { StrictMode, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { frenchAltGr, languages, layouts, rows } from './layouts'
import type { Language } from './layouts'
import './style.css'

function App() {
  const [language, setLanguage] = useState<Language>('en')
  const [shift, setShift] = useState(false)
  const [heldShift, setHeldShift] = useState(false)
  const [altGr, setAltGr] = useState(false)
  const [heldAltGr, setHeldAltGr] = useState(false)
  const editor = useRef<HTMLTextAreaElement>(null)
  const accent = useRef('')
  const shifted = shift || heldShift
  const alternate = language === 'fr' && (altGr || heldAltGr)

  function insert(value: string, dead = false) {
    const field = editor.current
    if (!field) return
    field.focus()
    if (dead && !accent.current) {
      accent.current = value
      return
    }
    if (accent.current) {
      const pending = accent.current
      accent.current = ''
      if (value === ' ' || value === pending) value = pending
      else if (/^[aeiouy]$/i.test(value)) value = (value + (pending === '^' ? '\u0302' : '\u0308')).normalize('NFC')
      else value = pending + value
    }
    field.setRangeText(value, field.selectionStart, field.selectionEnd, 'end')
  }

  function erase() {
    const field = editor.current
    if (!field) return
    field.focus()
    if (accent.current) { accent.current = ''; return }
    const { selectionStart: start, selectionEnd: end } = field
    const previous = Array.from(field.value.slice(0, start)).at(-1)?.length ?? 0
    field.setRangeText('', start === end ? start - previous : start, end, 'end')
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const physicalAltGr = event.getModifierState('AltGraph') || event.code === 'AltRight'
    setHeldShift(event.shiftKey)
    setHeldAltGr(physicalAltGr)
    if (event.nativeEvent.isComposing || event.metaKey || ((event.ctrlKey || event.altKey) && !physicalAltGr)) return
    if (event.key === 'Backspace' && accent.current) {
      event.preventDefault()
      accent.current = ''
      return
    }
    const pair = layouts[language][event.code]
    const alt = language === 'fr' && (physicalAltGr || altGr)
    const caps = event.getModifierState('CapsLock') && pair && pair[0].toUpperCase() === pair[1] && pair[0] !== pair[1]
    const upper = Boolean(event.shiftKey || shift) !== Boolean(caps)
    const value = (alt ? frenchAltGr[event.code] : undefined) ?? pair?.[Number(upper)]
    if (value === undefined && !(accent.current && event.code === 'Space')) return
    event.preventDefault()
    insert(value ?? ' ', language === 'fr' && !alt && event.code === 'BracketLeft')
    setShift(false)
    setAltGr(false)
  }

  function key(label: string, action: () => void, title?: string, pressed?: boolean, id = title ?? label) {
    return <button type="button" key={id} title={title} aria-label={title} aria-pressed={pressed}
      onPointerDown={event => event.preventDefault()} onClick={action}
      className="min-h-10 min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-800 px-0.5 text-xs font-medium text-slate-100 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-teal-300 aria-pressed:border-teal-400 aria-pressed:bg-teal-950 sm:min-h-12 sm:text-base">{label}</button>
  }

  return <main className="mx-auto grid min-h-dvh max-w-6xl content-start gap-4 px-3 py-5 sm:px-6 sm:py-10 md:grid-cols-[minmax(0,1fr)_12rem]">
    <section className="min-w-0 space-y-4">
      <textarea ref={editor} aria-label="Text entry" lang={language} placeholder="Type here…" spellCheck={false}
        onKeyDown={keyDown} onKeyUp={event => { setHeldShift(event.shiftKey); setHeldAltGr(event.getModifierState('AltGraph') && event.code !== 'AltRight') }}
        onBlur={() => { setHeldShift(false); setHeldAltGr(false); accent.current = '' }}
        className="block min-h-52 w-full resize-y rounded-2xl border border-slate-700 bg-slate-900 p-4 text-lg text-slate-100 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-teal-300 sm:p-5" />
      <div role="group" aria-label="On-screen keyboard" className="space-y-1 rounded-2xl border border-slate-800 bg-slate-900 p-2 sm:space-y-2 sm:p-4">
        {rows.map((row, index) => <div key={row[0]} className="flex gap-1 sm:gap-2">
          {row.map(code => {
            const value = (alternate ? frenchAltGr[code] : undefined) ?? layouts[language][code][Number(shifted)]
            return key(value, () => {
              insert(value, language === 'fr' && !alternate && code === 'BracketLeft')
              setShift(false)
              setAltGr(false)
            }, undefined, undefined, code)
          })}
          {index === 0 && key('⌫', erase, 'Backspace')}
          {index === 2 && key('↵', () => insert('\n'), 'Enter')}
        </div>)}
        <div className="flex gap-1 sm:gap-2">
          {key('Shift', () => setShift(!shift), 'Shift', shifted)}
          <div className="flex flex-[4]">{key('Space', () => insert(' '), 'Space')}</div>
          {language === 'fr' && key('AltGr', () => setAltGr(!altGr), 'AltGr', alternate)}
        </div>
      </div>
    </section>
    <aside aria-label="Languages" className="rounded-2xl border border-slate-800 bg-slate-900 p-3 md:self-start">
      <h1 className="mb-2 px-2 text-sm font-semibold text-slate-300">Languages</h1>
      <div className="grid grid-cols-3 gap-1 md:grid-cols-1">
        {languages.map(({ id, label, layout }) => <button key={id} type="button" aria-pressed={language === id}
          onClick={() => { setLanguage(id); setShift(false); setAltGr(false); accent.current = ''; editor.current?.focus() }}
          className="rounded-lg border border-transparent px-2 py-2 text-left text-sm text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-teal-300 aria-pressed:border-teal-500/50 aria-pressed:bg-teal-950 aria-pressed:text-teal-100">
          <span className="block font-medium">{label}</span><span className="block text-xs text-slate-400">{layout}</span>
        </button>)}
      </div>
    </aside>
  </main>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
