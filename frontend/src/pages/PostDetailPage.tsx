import React, { useEffect, useState } from 'react'
import PageLayout from '../components/PageLayout'
import api from '../lib/api'
import { Link, useLocation } from '../lib/router'
import ProductDescription from '../components/ProductDescription'

interface Image {
  id: number
  url: string
}

interface Post {
  id: number
  title: string
  description: string
  productType: 'clothing' | 'watch' | null
  ebayUrl?: string | null
  priceCents?: number | null
  images: Image[]
}

function ProductGallery({ images, title }: { images: Image[]; title: string }) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const selectedImage = images[selectedIndex]

  if (!selectedImage) {
    return (
      <div className="flex aspect-square max-h-[480px] items-center justify-center bg-neutral-50 text-sm text-neutral-500">
        Kein Bild verfügbar.
      </div>
    )
  }

  return (
    <div className="min-w-0">
      <div className="flex h-[min(60vh,480px)] min-h-[260px] items-center justify-center lg:h-[min(70vh,680px)]">
        <img
          src={selectedImage.url}
          alt={`${title} – Bild ${selectedIndex + 1}`}
          className="h-full w-full object-contain"
        />
      </div>
      {images.length > 1 && (
        <div className="mt-5 flex justify-center lg:justify-start">
          <div aria-label={`Bilder für ${title}`} className="flex max-w-full gap-2 overflow-x-auto rounded-2xl border border-neutral-200 p-2">
            {images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-label={`${title}: Bild ${index + 1} anzeigen`}
                aria-pressed={index === selectedIndex}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                  index === selectedIndex ? 'border-black' : 'border-transparent'
                }`}
              >
                <img src={image.url} alt="" className="h-full w-full bg-neutral-100 object-contain" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function ProductInfo({ item }: { item: Post }) {
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

  return (
    <div className="mt-5 min-w-0 rounded-2xl border border-neutral-200 p-6 md:p-8 lg:mt-0">
      <h1 className="break-words text-xl font-semibold uppercase tracking-wide md:text-2xl">
        {item.title}
      </h1>
      <ProductDescription text={item.description} className="mt-4 line-clamp-3 text-sm leading-relaxed text-neutral-600 md:text-base" />

      {item.productType === 'clothing' && <div className="mt-7" role="group" aria-label={`Größe für ${item.title}`}>
        <p className="text-sm uppercase tracking-wide">
          Size {selectedSize && <span className="text-neutral-500">[ {selectedSize} ]</span>}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {sizes.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setSelectedSize(size)}
              aria-pressed={selectedSize === size}
              className={`min-w-12 rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                selectedSize === size
                  ? 'border-black bg-black text-white'
                  : 'border-neutral-200 bg-white text-black hover:border-neutral-500'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-neutral-500">
          Größe und Verfügbarkeit bitte auf eBay auswählen bzw. prüfen. Die Auswahl wird nicht übertragen.
        </p>
      </div>}

      <details className="group mt-7 border-t border-neutral-200">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-sm [&::-webkit-details-marker]:hidden">
          <span>Versand in 1 bis 2 Tagen</span>
          <span className="shrink-0 text-neutral-500">
            Details <span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span>
          </span>
        </summary>
        <div className="pb-5 text-sm leading-relaxed text-neutral-600">
          <ProductDescription text={item.description} />
        </div>
      </details>

      {item.ebayUrl ? (
        <a
          href={item.ebayUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex w-full items-center justify-between gap-4 rounded-xl bg-black px-6 py-4 text-sm font-medium text-white transition-colors hover:bg-neutral-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <span>Go to eBay</span>
          {item.priceCents != null && <span className="shrink-0">{new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(item.priceCents / 100)}</span>}
          <span className="sr-only"> – {item.title} (öffnet in neuem Tab)</span>
        </a>
      ) : (
        <p className="mt-2 text-sm text-neutral-500">Für diesen Artikel ist kein eBay-Angebot hinterlegt.</p>
      )}
    </div>
  )
}

export default function PostDetailPage() {
  const { pathname } = useLocation()
  const id = pathname.split('/')[2] || ''
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setPost(null)
    setLoading(true)
    setError('')

    if (!id) {
      setError('Post nicht gefunden')
      setLoading(false)
      return () => controller.abort()
    }

    api
      .get(`/api/posts/${id}`, { signal: controller.signal })
      .then((res) => {
        setPost(res.data.post)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        const message = err instanceof Error ? err.message : 'Unbekannter Fehler'
        setError('Fehler beim Laden des Posts: ' + message)
        setLoading(false)
      })

    return () => controller.abort()
  }, [id])

  if (loading || error || !post) {
    return (
      <PageLayout withFooter containerClassName="bg-white text-neutral-900">
        <div className="flex min-h-[60vh] items-center justify-center px-6 text-center">
          {loading ? (
            <p role="status" className="text-sm text-neutral-500">Beitrag wird geladen...</p>
          ) : (
            <div>
              <p className="mb-4 text-sm text-neutral-700">{error || 'Post nicht gefunden.'}</p>
              <Link to="/" className="text-sm underline underline-offset-4">Zurück zur Startseite</Link>
            </div>
          )}
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout withFooter containerClassName="bg-white text-neutral-900">
      <article className="mx-auto max-w-[1600px] px-5 pb-20 pt-10 md:px-8 md:pt-14 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:items-end lg:gap-10">
        <ProductGallery key={`gallery-${post.id}`} images={post.images} title={post.title} />
        <ProductInfo key={`info-${post.id}`} item={post} />
      </article>
    </PageLayout>
  )
}
