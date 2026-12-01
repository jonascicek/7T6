import React from 'react'
import { Link } from '../lib/router'

export default function Footer() {
  return (
    <footer className="bg-white text-neutral-500">
      <div className="max-w-[1600px] mx-auto px-5 md:px-8 py-8 flex flex-col-reverse sm:flex-row sm:justify-between sm:items-center gap-5">
        <p className="text-[11px] tracking-wide">
          © {new Date().getFullYear()} 7T6
        </p>
        <nav aria-label="Rechtliches" className="flex items-center gap-6 sm:ml-auto">
          <Link to="/impressum" className="text-[11px] hover:text-black transition-colors">
            Impressum
          </Link>
          <Link to="/datenschutz" className="text-[11px] hover:text-black transition-colors">
            Datenschutz
          </Link>
        </nav>
      </div>
    </footer>
  )
}
