import React, { useEffect, useState } from 'react'
import axios from 'axios'
import api from '../lib/api'
import DescriptionEditor from './DescriptionEditor'
import ProductDescription from '../components/ProductDescription'
import { MAX_IMAGE_SIZE, uploadFileInChunks } from './uploadFileInChunks'
import { parsePrice, priceForInput } from './price'

interface Image {
  id: number
  url: string
}

interface Post {
  id: number
  title: string
  description: string
  productType: 'clothing' | 'watch' | null
  ebayUrl: string | null
  priceCents: number | null
  images: Image[]
  createdAt: string
}

const errorMessage = (error: unknown) =>
  axios.isAxiosError(error) ? error.response?.data?.error || error.message
    : error instanceof Error ? error.message : 'Unbekannter Fehler'

export default function AdminPosts() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Post | null>(null)
  const [price, setPrice] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [pendingDeletes, setPendingDeletes] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    api.get('/api/posts')
      .then((response) => setPosts(response.data.posts))
      .catch((error: unknown) => setStatus('Fehler beim Laden: ' + errorMessage(error)))
      .finally(() => setLoading(false))
  }, [])

  const updatePost = (post: Post) => {
    setPosts((current) => current.map((entry) => entry.id === post.id ? post : entry))
    setEditing(post)
  }

  const moveFile = (from: number, to: number) => {
    if (to < 0 || to >= files.length) return
    setFiles((current) => {
      const next = [...current]
      const [file] = next.splice(from, 1)
      next.splice(to, 0, file)
      return next
    })
  }

  const uploadImages = async () => {
    if (!editing || files.length === 0) return
    if (files.length > 20) {
      setStatus('Fehler: Maximal 20 Bilder gleichzeitig hochladen.')
      return
    }
    const oversizedFile = files.find((file) => file.size > MAX_IMAGE_SIZE)
    if (oversizedFile) {
      setStatus(`Fehler: ${oversizedFile.name} ist größer als 45 MiB. Bitte das Bild verkleinern.`)
      return
    }
    setBusy(true)
    try {
      const uploadedFiles: { filename: string; originalname: string }[] = []
      for (const file of files) {
        setStatus(`Bild ${file.name} wird hochgeladen...`)
        uploadedFiles.push(await uploadFileInChunks(file))
      }
      const response = await api.post(`/api/posts/${editing.id}/images/chunked`, { uploadedFiles })
      const post: Post = response.data.post
      setPosts((current) => current.map((entry) => entry.id === post.id ? post : entry))
      setEditing((current) => current ? { ...current, images: post.images } : current)
      setFiles([])
      setStatus('Bilder hinzugefügt.')
    } catch (error: unknown) {
      setStatus('Fehler beim Bild-Upload: ' + errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (!editing) return
    if (!editing.title.trim() || !editing.description.trim()) {
      setStatus('Fehler: Titel und Beschreibung sind erforderlich.')
      return
    }
    if (files.length > 0) {
      setStatus('Fehler: Bilder zuerst hochladen oder die Warteliste leeren.')
      return
    }
    const priceCents = parsePrice(price)
    if (priceCents === undefined) {
      setStatus('Fehler: Bitte einen gültigen Preis in Euro mit höchstens zwei Nachkommastellen eingeben.')
      return
    }
    setBusy(true)
    try {
      const response = await api.put(`/api/posts/${editing.id}`, {
        title: editing.title,
        description: editing.description,
        productType: editing.productType,
        ebayUrl: editing.ebayUrl || '',
        priceCents,
      })
      updatePost(response.data.post)
      for (const imageId of pendingDeletes) {
        const deletion = await api.delete(`/api/posts/${editing.id}/images/${imageId}`)
        updatePost(deletion.data.post)
        setPendingDeletes((current) => current.filter((id) => id !== imageId))
      }
      setEditing(null)
      setStatus('Artikel aktualisiert.')
    } catch (error: unknown) {
      setStatus('Fehler beim Speichern: ' + errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const deletePost = async (id: number) => {
    if (!window.confirm('Diesen Artikel wirklich löschen?')) return
    setBusy(true)
    try {
      await api.delete(`/api/posts/${id}`)
      setPosts((current) => current.filter((post) => post.id !== id))
      setStatus('Artikel gelöscht.')
    } catch (error: unknown) {
      setStatus('Fehler beim Löschen: ' + errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const fieldClass = 'w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-neutral-900 focus:border-black focus:outline-none transition-colors'

  return (
    <div className="mt-16">
      <h2 className="text-2xl font-semibold tracking-tight mb-6">Bestehende Artikel</h2>
      {status && <p role="status" className={`mb-6 text-sm ${status.startsWith('Fehler') ? 'text-red-700' : 'text-neutral-600'}`}>{status}</p>}
      {loading ? <p className="text-neutral-500">Artikel werden geladen...</p> : posts.length === 0 ? (
        <p className="text-neutral-500">Keine Artikel vorhanden.</p>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <div key={post.id} className="rounded-2xl border border-neutral-200 p-6 md:p-8">
              {editing?.id === post.id ? (
                <div className="space-y-4">
                  <label className="block text-sm font-medium text-neutral-900">Artikeltitel
                    <input value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} maxLength={140} className={`${fieldClass} mt-2`} />
                  </label>
                  <DescriptionEditor id={`edit-description-${editing.id}`} value={editing.description} onChange={(description) => setEditing({ ...editing, description })} />
                  <label className="block text-sm font-medium text-neutral-900">Artikeltyp
                    <select value={editing.productType || ''} onChange={(event) => {
                      const value = event.target.value
                      if (value === 'clothing' || value === 'watch' || value === '') {
                        setEditing({ ...editing, productType: value || null })
                      }
                    }} className={`${fieldClass} mt-2`}>
                      <option value="">Nicht zugeordnet</option>
                      <option value="clothing">Kleidung</option>
                      <option value="watch">Uhr</option>
                    </select>
                  </label>
                  <div>
                    <p className="text-sm font-medium text-neutral-900">Bilder</p>
                    <p className="mt-2 text-xs text-neutral-500">Markierte Bilder werden beim Speichern entfernt.</p>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {editing.images.map((image, index) => (
                      <div key={image.id} className="rounded-xl border border-neutral-200 p-2">
                        <img src={image.url} alt={`${editing.title} – Bild ${index + 1}`} className={`w-full aspect-square object-contain ${pendingDeletes.includes(image.id) ? 'opacity-40' : ''}`} />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setPendingDeletes((current) => current.includes(image.id) ? current.filter((id) => id !== image.id) : [...current, image.id])}
                          aria-label={`${pendingDeletes.includes(image.id) ? 'Löschen rückgängig' : 'Bild entfernen'}: Bild ${index + 1}`}
                          className="mt-2 text-xs text-red-700 hover:text-red-900"
                        >
                          {pendingDeletes.includes(image.id) ? 'Löschen rückgängig' : 'Bild entfernen'}
                        </button>
                      </div>
                    ))}
                  </div>
                  <label className="block text-sm font-medium text-neutral-900">Weitere Bilder
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy} onChange={(event) => {
                      const selectedFiles = Array.from(event.target.files || [])
                      setFiles((current) => [...current, ...selectedFiles])
                      event.currentTarget.value = ''
                    }} className="block w-full mt-2 text-sm text-neutral-600 file:mr-4 file:rounded-xl file:border file:border-neutral-200 file:bg-white file:px-4 file:py-3 file:text-neutral-900 file:cursor-pointer hover:file:border-black" />
                  </label>
                  <p className="text-xs text-neutral-500">Weitere Bilder werden beim Hochladen sofort hinzugefügt. Maximal 20 Bilder gleichzeitig und 45 MiB pro Bild.</p>
                  {files.length > 0 && (
                    <div className="space-y-2">
                      {files.map((file, index) => (
                        <div key={`${file.name}-${file.size}-${index}`} className="flex flex-wrap justify-between gap-3 rounded-xl border border-neutral-200 px-4 py-3 text-sm text-neutral-700">
                          <span className="min-w-0 break-all">{index + 1}. {file.name}</span>
                          <div className="flex shrink-0 gap-3 text-xs">
                            <button type="button" aria-label={`${file.name} nach oben`} disabled={busy || index === 0} onClick={() => moveFile(index, index - 1)} className="disabled:opacity-40">Hoch</button>
                            <button type="button" aria-label={`${file.name} nach unten`} disabled={busy || index === files.length - 1} onClick={() => moveFile(index, index + 1)} className="disabled:opacity-40">Runter</button>
                            <button type="button" aria-label={`${file.name} entfernen`} disabled={busy} onClick={() => setFiles((current) => current.filter((_, i) => i !== index))} className="text-red-700">Entfernen</button>
                          </div>
                        </div>
                      ))}
                      <button type="button" disabled={busy} onClick={() => void uploadImages()} className="rounded-xl border border-neutral-200 px-4 py-2 text-sm hover:border-black disabled:opacity-50">Bilder hochladen</button>
                    </div>
                  )}
                  <label className="block text-sm font-medium text-neutral-900">Preis in Euro (optional)
                    <input type="text" inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="z. B. 49,99" className={`${fieldClass} mt-2`} />
                  </label>
                  <label className="block text-sm font-medium text-neutral-900">eBay-Link (optional)
                    <input type="url" value={editing.ebayUrl || ''} onChange={(event) => setEditing({ ...editing, ebayUrl: event.target.value })} placeholder="https://www.ebay.de/itm/..." className={`${fieldClass} mt-2`} />
                  </label>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => void save()} disabled={busy} className="rounded-xl bg-black px-6 py-3 text-sm text-white hover:bg-neutral-700 disabled:opacity-50">Speichern</button>
                    <button type="button" onClick={() => { setEditing(null); setFiles([]); setPendingDeletes([]) }} disabled={busy} className="rounded-xl border border-neutral-200 px-6 py-3 text-sm hover:border-black disabled:opacity-50">Abbrechen</button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-start gap-4">
                    {post.images[0] && <img src={post.images[0].url} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-neutral-50 object-contain" />}
                    <div className="min-w-0">
                      <h3 className="text-lg font-medium text-neutral-900">{post.title}</h3>
                      <p className="mt-2 text-xs text-neutral-500">Artikeltyp: {post.productType === 'clothing' ? 'Kleidung' : post.productType === 'watch' ? 'Uhr' : 'Nicht zugeordnet'}</p>
                      <ProductDescription text={post.description} className="mt-2 line-clamp-3 text-sm text-neutral-600" />
                      <p className="mt-2 text-xs text-neutral-500">{post.images.length} {post.images.length === 1 ? 'Bild' : 'Bilder'}</p>
                    </div>
                  </div>
                  <div className="mt-6 flex gap-3">
                    <button type="button" disabled={busy} onClick={() => { setEditing(post); setPrice(priceForInput(post.priceCents)); setFiles([]); setPendingDeletes([]) }} className="rounded-xl border border-neutral-200 px-5 py-2 text-sm hover:border-black disabled:opacity-50">Bearbeiten</button>
                    <button type="button" disabled={busy} onClick={() => void deletePost(post.id)} className="rounded-xl border border-red-200 px-5 py-2 text-sm text-red-700 hover:border-red-700 disabled:opacity-50">Löschen</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
