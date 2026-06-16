import { supabase } from './supabase';

/**
 * Shared helper to get auth headers for API calls.
 * Consolidates the duplicate getAuthHeaders functions from AppContext and OwnerDashboard.
 */
export async function getAuthHeaders(includeJson = true): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const headers: Record<string, string> = {};
  if (includeJson) headers['Content-Type'] = 'application/json';
  if (data.session?.access_token) {
    headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  return headers;
}
