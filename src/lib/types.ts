export interface Event {
  id: string
  host_user_id?: string
  host_name: string
  title: string
  venue: string
  event_date: string
  event_time: string
  round_duration_seconds: number
  max_participants: number
  status: 'draft' | 'active' | 'completed'
  join_code: string
  created_at: string
}

export interface Participant {
  id: string
  event_id: string
  name: string
  age: number
  gender: 'male' | 'female' | 'non-binary'
  photo_url?: string
  bio?: string
  checked_in: boolean
  table_number?: number
  created_at: string
}

export interface Round {
  id: string
  event_id: string
  round_number: number
  status: 'pending' | 'active' | 'completed'
  started_at?: string
  ended_at?: string
}

export interface Match {
  id: string
  round_id: string
  event_id: string
  participant_a_id: string
  participant_b_id: string
  table_number: number
  participant_a_pick?: 'yes' | 'friend' | 'no'
  participant_b_pick?: 'yes' | 'friend' | 'no'
  is_mutual?: boolean
}

export interface MutualMatch {
  participant_a_id: string
  participant_b_id: string
  participant_a_name: string
  participant_b_name: string
}

export interface Message {
  id: string
  match_id: string
  sender_id: string
  content: string
  created_at: string
}

export interface ChatMatch {
  id: string
  event_id: string
  participant_a_id: string
  participant_b_id: string
  is_mutual: boolean
  participant_a?: { name: string; photo_url?: string }
  participant_b?: { name: string; photo_url?: string }
}
