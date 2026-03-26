import type { RequestType } from '@/types'

export interface RequestTypeConfig {
  id: RequestType
  label: string
  description: string
  frequency: 'High' | 'Medium' | 'Low'
  icon: string
}

export const REQUEST_TYPES: RequestTypeConfig[] = [
  {
    id: 'launchpad',
    label: 'Launchpad',
    description: 'Branded screen content package for a customer',
    frequency: 'High',
    icon: '🚀',
  },
  {
    id: 'webinar',
    label: 'Webinar',
    description: 'End-to-end webinar marketing asset set',
    frequency: 'High',
    icon: '🎙️',
  },
  {
    id: 'event',
    label: 'Event',
    description: 'Print + digital assets for conferences and events',
    frequency: 'Medium',
    icon: '📍',
  },
  {
    id: 'website_edit',
    label: 'Website Edit',
    description: 'Content or structural change to screencloud.com',
    frequency: 'Medium',
    icon: '🌐',
  },
  {
    id: 'case_study',
    label: 'Case Study / One-Pager',
    description: 'Customer-facing PDF or web-based sales asset',
    frequency: 'Medium',
    icon: '📄',
  },
  {
    id: 'other',
    label: 'Other / Misc',
    description: "Catch-all for requests that don't fit the above",
    frequency: 'Low',
    icon: '💬',
  },
]
