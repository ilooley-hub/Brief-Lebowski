'use client'

import { useRouter } from 'next/navigation'
import type { RequestTypeConfig } from '@/lib/agent/request-types'

export default function TypeSelector({ types }: { types: RequestTypeConfig[] }) {
  const router = useRouter()

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {types.map((type) => (
        <button
          key={type.id}
          onClick={() => router.push(`/requests/new/${type.id}`)}
          className="group text-left p-6 rounded-xl border border-gray-800 bg-gray-900 hover:border-blue-500 hover:bg-gray-800 transition-all duration-150"
        >
          <div className="flex items-start justify-between mb-3">
            <span className="text-2xl">{type.icon}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium
              ${type.frequency === 'High'   ? 'bg-blue-900/50 text-blue-300' :
                type.frequency === 'Medium' ? 'bg-gray-700 text-gray-300' :
                                              'bg-gray-800 text-gray-500'}`}>
              {type.frequency}
            </span>
          </div>
          <h2 className="font-semibold text-gray-100 group-hover:text-white mb-1">
            {type.label}
          </h2>
          <p className="text-sm text-gray-400 group-hover:text-gray-300 leading-snug">
            {type.description}
          </p>
        </button>
      ))}
    </div>
  )
}
