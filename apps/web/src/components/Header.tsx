import { Link } from '@tanstack/react-router'

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-divider bg-background/80 px-4 backdrop-blur-lg">
      <nav className="mx-auto flex max-w-3xl items-center gap-4 py-3">
        <h1 className="m-0 text-lg font-bold tracking-tight">
          <Link to="/" className="flex items-center gap-2 no-underline">
            <span className="text-2xl">🗑</span>
            <span className="text-foreground">ごみカレンダー</span>
          </Link>
        </h1>

        <div className="ml-auto flex items-center gap-4 text-sm font-medium">
          <Link
            to="/"
            className="text-foreground-500 transition hover:text-foreground [&.active]:text-primary"
            activeProps={{ className: 'active' }}
          >
            ホーム
          </Link>
          <Link
            to="/calendar"
            className="text-foreground-500 transition hover:text-foreground [&.active]:text-primary"
            activeProps={{ className: 'active' }}
          >
            カレンダー
          </Link>
        </div>
      </nav>
    </header>
  )
}
