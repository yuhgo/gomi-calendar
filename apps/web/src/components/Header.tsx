import { Link } from '@tanstack/react-router'

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/80 px-4 backdrop-blur-lg dark:border-gray-700 dark:bg-gray-900/80">
      <nav className="mx-auto flex max-w-3xl items-center gap-4 py-3">
        <h1 className="m-0 text-lg font-bold tracking-tight">
          <Link to="/" className="flex items-center gap-2 no-underline">
            <span className="text-2xl">🗑</span>
            <span className="text-gray-900 dark:text-gray-100">
              ごみカレンダー
            </span>
          </Link>
        </h1>

        <div className="ml-auto flex items-center gap-4 text-sm font-medium">
          <Link
            to="/"
            className="text-gray-600 transition hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 [&.active]:text-green-600 [&.active]:dark:text-green-400"
            activeProps={{ className: 'active' }}
          >
            ホーム
          </Link>
          <Link
            to="/calendar"
            className="text-gray-600 transition hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 [&.active]:text-green-600 [&.active]:dark:text-green-400"
            activeProps={{ className: 'active' }}
          >
            カレンダー
          </Link>
        </div>
      </nav>
    </header>
  )
}
