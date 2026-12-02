import React, { useEffect, useState } from 'react'
import PageLayout from '../components/PageLayout'
import api from '../lib/api'
import { Link, useLocation } from '../lib/router'

interface Image {
  id: number
  url: string
}

interface Post {
  id: number
  title: string
  description: string
  images: Image[]
  createdAt: string
}

export default function HomePage() {
  const { pathname } = useLocation()
  const isBlogArchive = pathname === '/blog'
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/api/posts')
      .then((res) => {
        setPosts(res.data.posts || [])
        setLoading(false)
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unbekannter Fehler'
        setError('Fehler beim Laden der Posts: ' + message)
        setLoading(false)
      })
  }, [])

  const visiblePosts = isBlogArchive ? posts : posts.slice(0, 8)
  const gridClass = `grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-8 md:gap-x-5 md:gap-y-12 ${isBlogArchive ? 'mx-auto max-w-[1000px]' : ''}`

  return (
    <PageLayout withFooter containerClassName="bg-white text-black">
      <section className="min-h-[calc(100vh-8rem)] max-w-[1600px] mx-auto px-5 md:px-8 pt-5 pb-16">
        <h1 className="sr-only">{isBlogArchive ? 'Blog' : 'Neue Beiträge'}</h1>

        {error ? (
          <div className="py-24 text-center">
            <p className="text-sm text-red-700">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 text-xs underline underline-offset-4 hover:text-neutral-500"
            >
              Erneut versuchen
            </button>
          </div>
        ) : loading ? (
          <div className={gridClass}>
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="aspect-[4/5] bg-neutral-100" />
                <div className="mt-3 h-3 w-2/3 bg-neutral-100" />
              </div>
            ))}
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="py-24 text-center text-sm text-neutral-500">
            Noch keine Posts verfügbar.
          </div>
        ) : (
          <div className={gridClass}>
            {visiblePosts.map((post) => {
              const image = post.images[0]

              return (
                <Link
                  key={post.id}
                  to={`/post/${post.id}`}
                  className="group min-w-0"
                  aria-label={`Beitrag ansehen: ${post.title}`}
                >
                  <div className="aspect-[4/5] overflow-hidden bg-neutral-50">
                    {image ? (
                      <img
                        src={image.url}
                        alt={post.title}
                        className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.025]"
                      />
                    ) : (
                      <div className="h-full w-full bg-neutral-50" />
                    )}
                  </div>
                  <div className="pt-3">
                    <p className="text-[10px] tracking-wide text-neutral-500">
                      {new Date(post.createdAt).toLocaleDateString('de-DE', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </p>
                    <h2 className="mt-1 text-xs md:text-sm font-normal text-neutral-900 group-hover:text-neutral-500 transition-colors">
                      {post.title}
                    </h2>
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        {!isBlogArchive && posts.length > 8 && !loading && !error ? (
          <div className="pt-14 text-center">
            <Link
              to="/blog"
              className="text-[11px] tracking-[0.16em] underline underline-offset-4 hover:text-neutral-500"
            >
              ALLE BEITRÄGE
            </Link>
          </div>
        ) : null}
      </section>
    </PageLayout>
  )
}
