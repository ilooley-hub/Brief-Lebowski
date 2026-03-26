'use client'

import type { TypeSchema } from '@/lib/agent/field-schemas'

interface ProgressSidebarProps {
  schema: TypeSchema
  confirmedFields: Set<string>
  progressPercent: number
  isOpen: boolean
  onToggle: () => void
}

export function ProgressSidebar({
  schema,
  confirmedFields,
  progressPercent,
  isOpen,
  onToggle,
}: ProgressSidebarProps) {
  const requiredFields  = schema.fields.filter(f => f.required === 'required')
  const optionalFields  = schema.fields.filter(f => f.required === 'optional')
  const conditionalFields = schema.fields.filter(f => f.required === 'conditional')
  const confirmedRequired = requiredFields.filter(f => confirmedFields.has(f.key)).length

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`
          hidden md:flex flex-col shrink-0 border-l border-gray-800 bg-gray-900
          transition-all duration-300 overflow-hidden
          ${isOpen ? 'w-72' : 'w-0 border-l-0'}
        `}
      >
        {isOpen && (
          <SidebarContent
            requiredFields={requiredFields}
            optionalFields={optionalFields}
            conditionalFields={conditionalFields}
            confirmedFields={confirmedFields}
            confirmedRequired={confirmedRequired}
            progressPercent={progressPercent}
            onToggle={onToggle}
          />
        )}
      </aside>

      {/* Mobile bottom sheet overlay */}
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={onToggle}
          />
          <div className="relative z-50 bg-gray-900 border-t border-gray-700 rounded-t-2xl max-h-[70vh] overflow-y-auto">
            <SidebarContent
              requiredFields={requiredFields}
              optionalFields={optionalFields}
              conditionalFields={conditionalFields}
              confirmedFields={confirmedFields}
              confirmedRequired={confirmedRequired}
              progressPercent={progressPercent}
              onToggle={onToggle}
            />
          </div>
        </div>
      )}
    </>
  )
}

// ──────────────────────────────────────────────────
// Shared inner content
// ──────────────────────────────────────────────────

interface ContentProps {
  requiredFields: TypeSchema['fields']
  optionalFields: TypeSchema['fields']
  conditionalFields: TypeSchema['fields']
  confirmedFields: Set<string>
  confirmedRequired: number
  progressPercent: number
  onToggle: () => void
}

function SidebarContent({
  requiredFields,
  optionalFields,
  conditionalFields,
  confirmedFields,
  confirmedRequired,
  progressPercent,
  onToggle,
}: ContentProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Brief Progress
        </span>
        <button
          onClick={onToggle}
          className="text-gray-500 hover:text-gray-300 transition-colors text-sm"
          aria-label="Close progress panel"
        >
          ✕
        </button>
      </div>

      {/* Progress bar */}
      <div className="px-4 py-3 border-b border-gray-800">
        <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
          <span>{confirmedRequired} of {requiredFields.length} required</span>
          <span className="font-semibold text-white">{progressPercent}%</span>
        </div>
        <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Field lists */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {requiredFields.length > 0 && (
          <FieldGroup
            label="Required"
            fields={requiredFields}
            confirmedFields={confirmedFields}
          />
        )}
        {conditionalFields.length > 0 && (
          <FieldGroup
            label="Conditional"
            fields={conditionalFields}
            confirmedFields={confirmedFields}
          />
        )}
        {optionalFields.length > 0 && (
          <FieldGroup
            label="Optional"
            fields={optionalFields}
            confirmedFields={confirmedFields}
          />
        )}
      </div>
    </div>
  )
}

interface FieldGroupProps {
  label: string
  fields: TypeSchema['fields']
  confirmedFields: Set<string>
}

function FieldGroup({ label, fields, confirmedFields }: FieldGroupProps) {
  return (
    <div>
      <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-2">
        {label}
      </p>
      <ul className="space-y-1.5">
        {fields.map(field => {
          const done = confirmedFields.has(field.key)
          return (
            <li
              key={field.key}
              className={`
                flex items-center gap-2.5 text-sm transition-all duration-300
                ${done ? 'text-green-400' : 'text-gray-400'}
              `}
            >
              {done ? (
                <span className="flex-shrink-0 w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                    <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
              ) : (
                <span className="flex-shrink-0 w-4 h-4 rounded-full border border-gray-600" />
              )}
              <span className={done ? 'line-through opacity-60' : ''}>{field.label}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
