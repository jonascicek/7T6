import React, { useLayoutEffect, useRef, useState } from 'react'
import ProductDescription from '../components/ProductDescription'

export default function DescriptionEditor({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const textarea = useRef<HTMLTextAreaElement>(null)
  const pendingSelection = useRef<[number, number] | null>(null)
  const [error, setError] = useState('')

  useLayoutEffect(() => {
    if (pendingSelection.current && textarea.current) {
      textarea.current.focus()
      textarea.current.setSelectionRange(...pendingSelection.current)
      pendingSelection.current = null
    }
  }, [value])

  const format = (kind: 'bold' | 'list') => {
    const field = textarea.current
    if (!field) return
    const { selectionStart, selectionEnd } = field
    let start = selectionStart
    let end = selectionEnd
    let replacement: string
    let cursorStart: number
    let cursorEnd: number

    if (kind === 'bold') {
      replacement = `**${value.slice(start, end)}**`
      cursorStart = start + 2
      cursorEnd = cursorStart + end - start
    } else {
      start = start === 0 ? 0 : value.lastIndexOf('\n', start - 1) + 1
      const selectedEnd = end > start && value[end - 1] === '\n' ? end - 1 : end
      const nextLine = value.indexOf('\n', selectedEnd)
      end = nextLine === -1 ? value.length : nextLine
      const lines = value.slice(start, end).split('\n')
      replacement = lines.map((line) => line.startsWith('- ') ? line : `- ${line}`).join('\n')
      cursorStart = start + replacement.length
      cursorEnd = cursorStart
    }

    const next = value.slice(0, start) + replacement + value.slice(end)
    if (next.length > 4000) {
      setError('Die Beschreibung darf maximal 4000 Zeichen lang sein.')
      return
    }
    setError('')
    if (next === value) {
      field.focus()
      field.setSelectionRange(cursorStart, cursorEnd)
      return
    }
    pendingSelection.current = [cursorStart, cursorEnd]
    onChange(next)
  }

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-neutral-900 mb-2">Artikelbeschreibung</label>
      <div className="mb-2 flex gap-2" role="group" aria-label="Beschreibung formatieren">
        <button type="button" onClick={() => format('bold')} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm font-bold hover:border-black">Fett</button>
        <button type="button" onClick={() => format('list')} className="rounded-lg border border-neutral-200 px-3 py-2 text-sm hover:border-black">Aufzählung</button>
      </div>
      <textarea ref={textarea} id={id} value={value} onChange={(event) => { setError(''); onChange(event.target.value) }} maxLength={4000} rows={6} placeholder="Beschreibe deinen Artikel..." className="w-full resize-y rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 placeholder-neutral-400 focus:border-black focus:outline-none transition-colors" aria-describedby={`${id}-help`} />
      <p id={`${id}-help`} className="mt-2 text-xs leading-relaxed text-neutral-500">Text markieren und „Fett“ wählen oder Zeilen für eine Aufzählung auswählen. Die Vorschau zeigt die Formatierung.</p>
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
      {value && (
        <div className="mt-3 rounded-xl border border-neutral-200 p-4 text-sm text-neutral-600">
          <p className="mb-2 text-xs font-medium text-neutral-900">Vorschau</p>
          <ProductDescription text={value} />
        </div>
      )}
    </div>
  )
}
