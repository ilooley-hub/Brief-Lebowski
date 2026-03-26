// Sprint 1: Replace with request detail view (conversation, status, assets)
export default function RequestDetailPage({ params }: { params: { id: string } }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-950 text-gray-100">
      <p className="font-mono text-gray-400">Request {params.id} — coming in Sprint 1</p>
    </main>
  )
}
