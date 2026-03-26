import { REQUEST_TYPES } from '@/lib/agent/request-types'
import TypeSelector from './TypeSelector'

export default function NewRequestPage() {
  return (
    <main className="min-h-screen bg-gray-950 text-gray-100">
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="mb-12">
          <h1 className="text-3xl font-bold tracking-tight">New Request</h1>
          <p className="text-gray-400 mt-2">
            What do you need from the marketing &amp; design team?
          </p>
        </div>
        <TypeSelector types={REQUEST_TYPES} />
      </div>
    </main>
  )
}
