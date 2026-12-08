import React from 'react'
import { Link, useLocation } from '../lib/router'

export default function Header() {
  const { pathname } = useLocation()

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white">
      <div className="mx-auto flex max-w-[1600px] flex-col items-center px-5 md:px-8">
        <Link to="/" aria-label="7T6 – zur Startseite" className="flex h-16 w-12 shrink-0 items-center justify-center">
          <img src="/header-logo.png" alt="" className="h-full w-full object-contain" />
        </Link>
        <nav
          aria-label="Hauptnavigation"
          className="flex h-12 items-center justify-center gap-4 sm:gap-8"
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
          <Link
            to="/ueber-uns"
            aria-current={pathname === '/ueber-uns' ? 'page' : undefined}
            className={`whitespace-nowrap text-xs tracking-[0.16em] transition-colors ${
              pathname === '/ueber-uns' ? 'text-black' : 'text-neutral-400 hover:text-black'
            }`}
          >
            ÜBER UNS
          </Link>
        </nav>
      </div>
    </header>
  )
}
