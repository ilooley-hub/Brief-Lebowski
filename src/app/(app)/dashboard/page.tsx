import Link from 'next/link'

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-gray-950 text-gray-100">
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="mb-12">
          <h1 className="text-3xl font-bold tracking-tight">The Brief Lebowski</h1>
          <p className="text-gray-400 mt-2">ScreenCloud Marketing &amp; Design Operations</p>
        </div>

        <div className="flex gap-4">
          <Link
            href="/requests/new"
            className="bg-blue-600 hover:bg-blue-500 text-white font-medium px-6 py-3 rounded-xl transition-colors"
          >
            + New Request
          </Link>
          <Link
            href="/requests"
            className="bg-gray-800 hover:bg-gray-700 text-gray-200 font-medium px-6 py-3 rounded-xl transition-colors"
          >
            View All Requests
          </Link>
        </div>

        <p className="text-gray-700 text-sm mt-12 font-mono">
          Sprint 2: request list, queue, and priority view coming next.
        </p>
      </div>
    </main>
  )
}
