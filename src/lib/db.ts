/**
 * Typed Supabase query helpers.
 *
 * Supabase's auto-generated client types use `never` for insert/update payloads
 * and joined-table selects when the Database type doesn't express foreign-key
 * relations. We cast to `any` once here so every call-site stays clean.
 */
import { supabase } from './supabase'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = supabase as any
