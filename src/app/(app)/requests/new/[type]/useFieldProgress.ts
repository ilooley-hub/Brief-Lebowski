'use client'

import { useState, useCallback, useRef } from 'react'
import type { RequestType } from '@/types'
import { getSchema } from '@/lib/agent/field-schemas'
import { extractFieldMarkers } from '@/lib/agent/parse-field-markers'

export interface FieldProgressResult {
  confirmedFields: Set<string>
  progressPercent: number
  processAssistantText: (fullText: string) => void
}

export function useFieldProgress(type: RequestType): FieldProgressResult {
  const schema = getSchema(type)
  const [confirmedFields, setConfirmedFields] = useState<Set<string>>(new Set())
  // Track what we've already seen to avoid spurious re-renders
  const seenFieldsRef = useRef<Set<string>>(new Set())

  const processAssistantText = useCallback((fullText: string) => {
    const found = extractFieldMarkers(fullText)
    let changed = false
    for (const key of found) {
      if (!seenFieldsRef.current.has(key)) {
        seenFieldsRef.current.add(key)
        changed = true
      }
    }
    if (changed) {
      setConfirmedFields(new Set(seenFieldsRef.current))
    }
  }, [])

  const requiredFields = schema.fields.filter(f => f.required === 'required')
  const confirmedRequired = requiredFields.filter(f => confirmedFields.has(f.key)).length
  const progressPercent = requiredFields.length === 0
    ? 0
    : Math.round((confirmedRequired / requiredFields.length) * 100)

  return { confirmedFields, progressPercent, processAssistantText }
}
