'use client'

import { useState } from 'react'
import type { RequestType } from '@/types'
import type { RequestTypeConfig } from '@/lib/agent/request-types'
import { getSchema } from '@/lib/agent/field-schemas'
import { useFieldProgress } from './useFieldProgress'
import { ProgressSidebar } from './ProgressSidebar'
import ChatWindow from './ChatWindow'

interface Props {
  requestType: RequestType
  config: RequestTypeConfig
}

export default function ConversationShell({ requestType, config }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const schema = getSchema(requestType)
  const { confirmedFields, progressPercent, processAssistantText } = useFieldProgress(requestType)

  return (
    <main className="h-screen bg-gray-950 text-gray-100 flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 md:px-6 py-4 border-b border-gray-800 flex-shrink-0">
        <a href="/requests/new" className="text-gray-500 hover:text-gray-300 text-sm">
          ← Back
        </a>
        <span className="text-gray-700">|</span>
        <span className="text-lg">{config.icon}</span>
        <div className="flex-1 min-w-0">
          <h1 className="font-semibold text-gray-100 leading-tight">{config.label}</h1>
          <p className="text-xs text-gray-500 truncate">{config.description}</p>
        </div>

        {/* Progress pill (mobile) */}
        <button
          onClick={() => setSidebarOpen(true)}
          className={`
            md:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-medium transition-all
            ${progressPercent === 100
              ? 'border-green-600 text-green-400 bg-green-900/30'
              : 'border-gray-700 text-gray-400 bg-gray-800'
            }
          `}
        >
          <span>{progressPercent}%</span>
          <span className="opacity-60">■</span>
        </button>

        {/* Sidebar toggle (desktop) */}
        <button
          onClick={() => setSidebarOpen(v => !v)}
          title={sidebarOpen ? 'Hide progress' : 'Show progress'}
          className="hidden md:flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition-colors"
        >
          {sidebarOpen ? (
            <>
              <ChevronRight /> Hide progress
            </>
          ) : (
            <>
              <ChevronLeft /> {progressPercent}% complete
            </>
          )}
        </button>
      </div>

      {/* Body: chat + sidebar */}
      <div className="flex flex-1 min-h-0">
        <ChatWindow
          requestType={requestType}
          onTextUpdate={processAssistantText}
          onSidebarToggle={() => setSidebarOpen(v => !v)}
          sidebarOpen={sidebarOpen}
        />
        <ProgressSidebar
          schema={schema}
          confirmedFields={confirmedFields}
          progressPercent={progressPercent}
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(v => !v)}
        />
      </div>
    </main>
  )
}

function ChevronRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}

function ChevronLeft() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}
