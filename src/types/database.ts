export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          created_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          created_at?: string
        }
      }
      cvs: {
        Row: {
          id: string
          user_id: string
          file_path: string | null
          extracted_text: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          file_path?: string | null
          extracted_text: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          file_path?: string | null
          extracted_text?: string
          created_at?: string
        }
      }
      jobs: {
        Row: {
          id: string
          user_id: string
          title: string
          company: string
          description: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          company: string
          description: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          company?: string
          description?: string
          created_at?: string
        }
      }
      applications: {
        Row: {
          id: string
          user_id: string
          cv_id: string
          job_id: string
          match_score: number | null
          status: ApplicationStatus
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          cv_id: string
          job_id: string
          match_score?: number | null
          status?: ApplicationStatus
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          cv_id?: string
          job_id?: string
          match_score?: number | null
          status?: ApplicationStatus
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      rewrites: {
        Row: {
          id: string
          application_id: string
          original_text: string
          suggested_text: string
          accepted: boolean
        }
        Insert: {
          id?: string
          application_id: string
          original_text: string
          suggested_text: string
          accepted?: boolean
        }
        Update: {
          id?: string
          application_id?: string
          original_text?: string
          suggested_text?: string
          accepted?: boolean
        }
      }
    }
  }
}

export type ApplicationStatus = 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected'

export type Profile = Database['public']['Tables']['profiles']['Row']
export type CV = Database['public']['Tables']['cvs']['Row']
export type Job = Database['public']['Tables']['jobs']['Row']
export type Application = Database['public']['Tables']['applications']['Row']
export type Rewrite = Database['public']['Tables']['rewrites']['Row']

export interface ApplicationWithDetails extends Application {
  job: Job
  cv: CV
  rewrites?: Rewrite[]
}

export interface AnalysisResult {
  score: number
  found_skills: string[]
  missing_skills: string[]
  keyword_suggestions: string[]
}

export interface RewritePair {
  original_text: string
  suggested_text: string
}
