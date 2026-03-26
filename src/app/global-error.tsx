'use client'

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html>
      <body className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center p-10">
        <div className="max-w-md text-center space-y-4">
          <p className="text-4xl">🎳</p>
          <h1 className="text-xl font-bold">The Dude did not abide.</h1>
          <p className="text-gray-400 text-sm">A critical error occurred.</p>
          <button
            onClick={reset}
            className="mt-4 bg-blue-600 hover:bg-blue-500 text-white text-sm px-5 py-2 rounded-lg transition-colors"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
