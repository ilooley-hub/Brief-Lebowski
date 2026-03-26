import type { RequestType } from '@/types'

export type FieldRequired = 'required' | 'optional' | 'conditional'

export interface FieldDef {
  key: string
  label: string
  required: FieldRequired
  hint?: string
}

export interface TypeSchema {
  fields: FieldDef[]
}

const LAUNCHPAD_SCHEMA: TypeSchema = {
  fields: [
    { key: 'customer_name',        label: 'Customer Name',        required: 'required' },
    { key: 'brand_colors',         label: 'Brand Colours',        required: 'required' },
    { key: 'fonts',                label: 'Fonts',                required: 'required' },
    { key: 'logo_files',           label: 'Logo Files',           required: 'required' },
    { key: 'key_messages',         label: 'Key Messages',         required: 'required' },
    { key: 'use_cases',            label: 'Use Cases',            required: 'required' },
    { key: 'orientation',          label: 'Orientation',          required: 'required' },
    { key: 'deadline',             label: 'Deadline',             required: 'required' },
    { key: 'owner',                label: 'Owner / Approver',     required: 'required' },
    { key: 'studio_mc_link',       label: 'Studio MC Link',       required: 'required' },
    { key: 'brand_guidelines',     label: 'Brand Guidelines',     required: 'required' },
    { key: 'graphic_elements',     label: 'Graphic Elements',     required: 'required' },
    { key: 'style_examples',       label: 'Style Examples',       required: 'required' },
    { key: 'special_visual_notes', label: 'Special Visual Notes', required: 'optional' },
  ],
}

const WEBINAR_SCHEMA: TypeSchema = {
  fields: [
    { key: 'webinar_title',      label: 'Webinar Title',      required: 'required' },
    { key: 'webinar_date',       label: 'Webinar Date',       required: 'required' },
    { key: 'asset_deadline',     label: 'Asset Deadline',     required: 'required' },
    { key: 'speakers',           label: 'Speakers',           required: 'required' },
    { key: 'speaker_headshots',  label: 'Speaker Headshots',  required: 'required' },
    { key: 'speaker_bios',       label: 'Speaker Bios',       required: 'required' },
    { key: 'core_topic',         label: 'Core Topic',         required: 'required' },
    { key: 'target_audience',    label: 'Target Audience',    required: 'required' },
    { key: 'main_cta',           label: 'Main CTA',           required: 'required' },
    { key: 'landing_page',       label: 'Landing Page URL',   required: 'required' },
    { key: 'platform_setup',     label: 'Platform Setup',     required: 'required' },
    { key: 'social_promo_dates', label: 'Social Promo Dates', required: 'optional' },
  ],
}

const EVENT_SCHEMA: TypeSchema = {
  fields: [
    { key: 'event_name',         label: 'Event Name',         required: 'required' },
    { key: 'event_dates',        label: 'Event Dates',        required: 'required' },
    { key: 'event_location',     label: 'Event Location',     required: 'required' },
    { key: 'goal',               label: 'Goal',               required: 'required' },
    { key: 'attendees',          label: 'Expected Attendees', required: 'required' },
    { key: 'deadlines',          label: 'Asset Deadlines',    required: 'required' },
    { key: 'owner',              label: 'Owner / Approver',   required: 'required' },
    { key: 'booth_requirements', label: 'Booth Requirements', required: 'conditional' },
    { key: 'print_assets',       label: 'Print Assets',       required: 'conditional' },
    { key: 'digital_assets',     label: 'Digital Assets',     required: 'conditional' },
    { key: 'printer_specs',      label: 'Printer Specs',      required: 'conditional' },
  ],
}

const WEBSITE_EDIT_SCHEMA: TypeSchema = {
  fields: [
    { key: 'url',           label: 'Page URL',        required: 'required' },
    { key: 'what_changing', label: 'What\'s Changing', required: 'required' },
    { key: 'why_changing',  label: 'Why It\'s Changing', required: 'required' },
    { key: 'priority',      label: 'Priority',        required: 'required' },
    { key: 'new_content',   label: 'New Content',     required: 'required' },
    { key: 'owner',         label: 'Owner / Approver', required: 'required' },
    { key: 'screenshot',    label: 'Screenshot',      required: 'conditional' },
  ],
}

const CASE_STUDY_SCHEMA: TypeSchema = {
  fields: [
    { key: 'customer_name', label: 'Customer Name',   required: 'required' },
    { key: 'purpose',       label: 'Purpose',         required: 'required' },
    { key: 'audience',      label: 'Target Audience', required: 'required' },
    { key: 'key_messages',  label: 'Key Messages',    required: 'required' },
    { key: 'proof_points',  label: 'Proof Points',    required: 'required' },
    { key: 'brand_rights',  label: 'Brand Rights',    required: 'required' },
    { key: 'output_format', label: 'Output Format',   required: 'required' },
    { key: 'deadline',      label: 'Deadline',        required: 'required' },
  ],
}

const OTHER_SCHEMA: TypeSchema = {
  fields: [
    { key: 'title',       label: 'Title',           required: 'required' },
    { key: 'objective',   label: 'Objective',       required: 'required' },
    { key: 'audience',    label: 'Audience',        required: 'required' },
    { key: 'description', label: 'Description',     required: 'required' },
    { key: 'deadline',    label: 'Deadline',        required: 'required' },
    { key: 'attachments', label: 'Attachments',     required: 'optional' },
  ],
}

export const TYPE_SCHEMAS: Record<RequestType, TypeSchema> = {
  launchpad:    LAUNCHPAD_SCHEMA,
  webinar:      WEBINAR_SCHEMA,
  event:        EVENT_SCHEMA,
  website_edit: WEBSITE_EDIT_SCHEMA,
  case_study:   CASE_STUDY_SCHEMA,
  other:        OTHER_SCHEMA,
}

export function getSchema(type: RequestType): TypeSchema {
  return TYPE_SCHEMAS[type]
}
