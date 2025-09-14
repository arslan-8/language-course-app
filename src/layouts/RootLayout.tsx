import React from 'react'
import { Link, Outlet } from 'react-router-dom'

export default function RootLayout() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="Language Course logo" className="h-12 w-auto" />
            <span className="sr-only">LanguageCourse</span>
          </Link>
          <nav className="flex items-center gap-3">
            {/* 1) Add new record */}
            <Link
              to="/"
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Neue&nbsp;Anmeldung
            </Link>

            {/* 2) View all records */}
            <Link
              to="/records"
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Alle&nbsp;Einträge
            </Link>

            {/* 3) Admin area (guarded; will redirect to login if not authed) */}
            <Link
              to="/admin"
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Adminbereich
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="py-8 text-center text-sm text-slate-600">
        © 2025 <span className="font-semibold">LanguageCourse</span> ·
        <span className="ml-1">mit Liebe gemacht von Arslan</span>
      </footer>
    </div>
  )
}
