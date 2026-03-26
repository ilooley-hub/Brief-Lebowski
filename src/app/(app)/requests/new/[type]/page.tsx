import { notFound } from 'next/navigation'
import { REQUEST_TYPES } from '@/lib/agent/request-types'
import type { RequestType } from '@/types'
import ConversationShell from './ConversationShell'

interface Props {
  params: { type: string }
}

export default function ConversationPage({ params }: Props) {
  const config = REQUEST_TYPES.find((t) => t.id === params.type)
  if (!config) notFound()

  return (
    <ConversationShell
      requestType={params.type as RequestType}
      config={config}
    />
  )
}
