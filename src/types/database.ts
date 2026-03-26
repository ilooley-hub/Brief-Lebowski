// Hand-written database types matching 0001_initial_schema.sql
// Replace with `npx supabase gen types typescript` output once you have a live project.

export type RequestType =
  | 'launchpad'
  | 'webinar'
  | 'event'
  | 'website_edit'
  | 'case_study'
  | 'other'

export type RequestStatus =
  | 'draft'
  | 'submitted'
  | 'in_review'
  | 'approved'
  | 'in_progress'
  | 'blocked'
  | 'delivered'
  | 'archived'

export type FieldType = 'text' | 'date' | 'file' | 'select'
export type ConversationRole = 'agent' | 'user' | 'reviewer'
export type ReviewState = 'pending' | 'approved' | 'rejected' | 'needs_info'
export type NotificationChannel = 'email' | 'slack'
export type NotificationStatus = 'pending' | 'sent' | 'failed'

export type GeneratedTask = {
  title: string
  owner?: string
  notes?: string
}

export interface Database {
  public: {
    Tables: {
      requests: {
        Row: {
          id: string
          title: string
          type: RequestType
          objective: string | null
          audience: string | null
          owner_id: string | null
          requestor_id: string | null
          status: RequestStatus
          priority_score: number | null
          priority_explanation: string | null
          due_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['requests']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['requests']['Insert']>
      }
      request_fields: {
        Row: {
          id: string
          request_id: string
          field_key: string
          field_value: string | null
          field_type: FieldType
        }
        Insert: Omit<Database['public']['Tables']['request_fields']['Row'], 'id'> & { id?: string }
        Update: Partial<Database['public']['Tables']['request_fields']['Insert']>
      }
      assets: {
        Row: {
          id: string
          request_id: string
          asset_type: string
          file_url: string | null
          required: boolean
          received: boolean
          notes: string | null
        }
        Insert: Omit<Database['public']['Tables']['assets']['Row'], 'id'> & { id?: string }
        Update: Partial<Database['public']['Tables']['assets']['Insert']>
      }
      conversations: {
        Row: {
          id: string
          request_id: string
          role: ConversationRole
          message_text: string
          timestamp: string
          action_taken: string | null
        }
        Insert: Omit<Database['public']['Tables']['conversations']['Row'], 'id' | 'timestamp'> & {
          id?: string
          timestamp?: string
        }
        Update: Partial<Database['public']['Tables']['conversations']['Insert']>
      }
      reviews: {
        Row: {
          id: string
          request_id: string
          reviewer_id: string | null
          state: ReviewState
          comments: string | null
          reviewed_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['reviews']['Row'], 'id'> & { id?: string }
        Update: Partial<Database['public']['Tables']['reviews']['Insert']>
      }
      outputs: {
        Row: {
          id: string
          request_id: string
          brief_notion_page_id: string | null
          figma_link: string | null
          drive_link: string | null
          generated_summary: string | null
          generated_tasks: GeneratedTask[] | null
        }
        Insert: Omit<Database['public']['Tables']['outputs']['Row'], 'id'> & { id?: string }
        Update: Partial<Database['public']['Tables']['outputs']['Insert']>
      }
      notifications: {
        Row: {
          id: string
          request_id: string
          recipient_id: string | null
          type: string
          channel: NotificationChannel
          sent_at: string | null
          status: NotificationStatus
        }
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id'> & { id?: string }
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>
      }
    }
  }
}
