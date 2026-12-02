import React, { useState } from 'react'
import axios from 'axios'
import api from '../lib/api'

type StatusState = {
  type: 'idle' | 'success' | 'error' | 'info'
  message: string
}

const uploadFileInChunks = async (file: File) => {
  const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const chunkSize = 4 * 1024 * 1024
  const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize))
  let uploadedFilename = ''

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
    const form = new FormData()
    form.append('uploadId', uploadId)
    form.append('filename', file.name)
    form.append('chunkIndex', String(chunkIndex))
    form.append('totalChunks', String(totalChunks))
    form.append('chunk', file.slice(chunkIndex * chunkSize, (chunkIndex + 1) * chunkSize), file.name)
    const response = await api.post('/api/uploads/chunk', form)
    if (chunkIndex === totalChunks - 1) uploadedFilename = response.data?.filename || ''
  }

  if (!uploadedFilename) throw new Error(`Upload von ${file.name} konnte nicht abgeschlossen werden.`)
  return { filename: uploadedFilename, originalname: file.name }
}

export default function AdminForm() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [productType, setProductType] = useState('')
  const [ebayUrl, setEbayUrl] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [status, setStatus] = useState<StatusState>({ type: 'idle', message: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const moveFile = (from: number, to: number) => {
    if (to < 0 || to >= files.length) return
    setFiles((current) => {
      const next = [...current]
      const [file] = next.splice(from, 1)
      next.splice(to, 0, file)
      return next
    })
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim() || !description.trim() || files.length === 0) {
      setStatus({ type: 'error', message: 'Bitte Titel, Beschreibung und mindestens ein Bild angeben.' })
      return
    }
    if (!productType) {
      setStatus({ type: 'error', message: 'Bitte einen Artikeltyp auswählen.' })
      return
    }
    if (files.length > 40 || files.some((file) => file.size > 20 * 1024 * 1024)) {
      setStatus({ type: 'error', message: 'Maximal 40 Bilder und 20 MB pro Bild sind erlaubt.' })
      return
    }
    if (ebayUrl.trim() && !/^https?:\/\//i.test(ebayUrl.trim())) {
      setStatus({ type: 'error', message: 'Bitte eine gültige eBay-URL mit http:// oder https:// eingeben.' })
      return
    }

    setIsSubmitting(true)
    try {
      const uploadedFiles: { filename: string; originalname: string }[] = []
      for (const file of files) {
        setStatus({ type: 'info', message: `Bild ${file.name} wird hochgeladen...` })
        uploadedFiles.push(await uploadFileInChunks(file))
      }
      setStatus({ type: 'info', message: 'Artikel wird veröffentlicht...' })
      await api.post('/api/posts/chunked', {
        title: title.trim(),
        description: description.trim(),
        productType,
        ebayUrl: ebayUrl.trim(),
        uploadedFiles,
      })
      setStatus({ type: 'success', message: 'Artikel erfolgreich veröffentlicht.' })
      setTitle('')
      setDescription('')
      setProductType('')
      setEbayUrl('')
      setFiles([])
      window.setTimeout(() => window.location.reload(), 1200)
    } catch (error: unknown) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.error || error.message
        : error instanceof Error ? error.message : 'Unbekannter Fehler'
      setStatus({ type: 'error', message: `Speichern fehlgeschlagen: ${message}` })
    } finally {
      setIsSubmitting(false)
    }
  }

  const fieldClass = 'w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-black transition-colors'

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <label htmlFor="product-title" className="block text-sm font-medium text-neutral-900 mb-2">Artikeltitel</label>
        <input id="product-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={140} placeholder="z. B. Grau Hoodie" className={fieldClass} autoFocus />
      </div>
      <div>
        <label htmlFor="product-description" className="block text-sm font-medium text-neutral-900 mb-2">Artikelbeschreibung</label>
        <textarea id="product-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={4000} rows={6} placeholder="Beschreibe deinen Artikel..." className={`${fieldClass} resize-y`} aria-describedby="description-help" />
        <p id="description-help" className="mt-2 text-xs leading-relaxed text-neutral-500">Eine Vorschau erscheint auf der Artikelseite; unter „Details“ steht der vollständige Text.</p>
      </div>
      <div>
        <label htmlFor="product-type" className="block text-sm font-medium text-neutral-900 mb-2">Artikeltyp</label>
        <select id="product-type" value={productType} onChange={(event) => setProductType(event.target.value)} required className={fieldClass}>
          <option value="">Bitte auswählen</option>
          <option value="clothing">Kleidung</option>
          <option value="watch">Uhr</option>
        </select>
      </div>
      <div>
        <label htmlFor="product-images" className="block text-sm font-medium text-neutral-900 mb-2">Bilder</label>
        <input
          id="product-images"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          onChange={(event) => {
            const selectedFiles = Array.from(event.target.files || [])
            setFiles((current) => [...current, ...selectedFiles])
            event.currentTarget.value = ''
          }}
          className="block w-full text-sm text-neutral-600 file:mr-4 file:rounded-xl file:border file:border-neutral-200 file:bg-white file:px-4 file:py-3 file:text-neutral-900 file:cursor-pointer hover:file:border-black"
        />
        <p className="mt-2 text-xs leading-relaxed text-neutral-500">Mindestens ein Bild, maximal 40 Bilder und 20 MB pro Bild. Das erste Bild erscheint in der Übersicht.</p>
        {files.length > 0 && (
          <div className="mt-3 space-y-2">
            {files.map((file, index) => (
              <div key={`${file.name}-${file.size}-${file.lastModified}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 px-4 py-3">
                <p className="min-w-0 break-all text-sm text-neutral-700">{index + 1}. {file.name}</p>
                <div className="flex shrink-0 gap-3">
                  <button type="button" aria-label={`${file.name} nach oben`} onClick={() => moveFile(index, index - 1)} disabled={index === 0} className="text-xs text-neutral-600 hover:text-black disabled:opacity-40">Hoch</button>
                  <button type="button" aria-label={`${file.name} nach unten`} onClick={() => moveFile(index, index + 1)} disabled={index === files.length - 1} className="text-xs text-neutral-600 hover:text-black disabled:opacity-40">Runter</button>
                  <button type="button" aria-label={`${file.name} entfernen`} onClick={() => setFiles((current) => current.filter((_, i) => i !== index))} className="text-xs text-red-700 hover:text-red-900">Entfernen</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div>
        <label htmlFor="product-ebay" className="block text-sm font-medium text-neutral-900 mb-2">eBay-Link (optional)</label>
        <input id="product-ebay" type="url" value={ebayUrl} onChange={(event) => setEbayUrl(event.target.value)} placeholder="https://www.ebay.de/itm/..." className={fieldClass} />
        <p className="mt-2 text-xs text-neutral-500">Der Button „Go to eBay“ führt zu diesem Angebot.</p>
      </div>
      <button type="submit" disabled={isSubmitting} className="w-full rounded-xl bg-black px-8 py-4 text-sm font-medium text-white hover:bg-neutral-700 transition-colors disabled:opacity-50">
        {isSubmitting ? 'WIRD VERÖFFENTLICHT...' : 'ARTIKEL VERÖFFENTLICHEN'}
      </button>
      {status.message && (
        <p role="status" className={`text-sm ${status.type === 'error' ? 'text-red-700' : status.type === 'success' ? 'text-green-700' : 'text-neutral-600'}`}>{status.message}</p>
      )}
    </form>
  )
}
