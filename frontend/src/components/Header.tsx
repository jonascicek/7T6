import React from 'react'
import { Link, useLocation } from '../lib/router'

export default function Header() {
  const { pathname } = useLocation()

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white">
      <nav
        aria-label="Hauptnavigation"
        className="max-w-[1600px] mx-auto px-5 md:px-8 h-16 flex items-center justify-center gap-8"
      >
        <Link
          to="/"
          aria-current={pathname === '/' ? 'page' : undefined}
          className={`text-xs tracking-[0.16em] transition-colors ${
            pathname === '/' ? 'text-black' : 'text-neutral-400 hover:text-black'
          }`}
        >
          NEW
        </Link>
        <Link
          to="/blog"
          aria-current={pathname === '/blog' ? 'page' : undefined}
          className={`text-xs tracking-[0.16em] transition-colors ${
            pathname === '/blog' ? 'text-black' : 'text-neutral-400 hover:text-black'
          }`}
        >
          BLOG
        </Link>
      </nav>
    </header>
  )
}
