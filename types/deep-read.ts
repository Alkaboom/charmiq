export type InterestColor = 'red' | 'amber' | 'green' | 'violet';

export interface DeepReadAnalysis {
  interest_level: number;
  interest_summary: string;
  interest_color: InterestColor;
  detected_genders: {
    user_gender: string;
    subject_gender: string;
  };
  quick_stats: {
    response_time: 'Fast' | 'Medium' | 'Slow';
    initiates_first: 'Often' | 'Sometimes' | 'Rarely';
    effort_score: number;
    energy_level: 'High' | 'Medium' | 'Low';
  };
  phase: {
    current: 'Introduction' | 'Building' | 'Tension' | 'Deep';
    should_be: 'Introduction' | 'Building' | 'Tension' | 'Deep';
    advice: string;
  };
  what_theyre_doing: string;
  green_flags: string[];
  red_flags: string[];
  manipulation_patterns: {
    detected: boolean;
    patterns: string[];
    explanation: string;
    severity: 'Low' | 'Medium' | 'High';
    what_to_do: string;
  };
  between_the_lines: {
    hard_truth: string;
    warning: string;
    prediction: string;
  };
  personality: {
    openness: number;
    conscientiousness: number;
    extraversion: number;
    agreeableness: number;
    emotional_availability: number;
    summary: string;
  };
  attachment_style: {
    type: 'Secure' | 'Anxious' | 'Avoidant' | 'Fearful';
    anxiety_score: number;
    avoidance_score: number;
    what_it_means: string;
    what_to_do: string;
  };
  power_dynamic: {
    score: number;
    label: string;
    advice: string;
  };
  momentum: {
    direction: 'Growing' | 'Stable' | 'Declining';
    summary: string;
  };
  what_to_do_next: string[];
  /** Seven daily no-contact steps when waiting is recommended */
  wait_plan?: string[];
  reply_decision?: {
    should_reply: boolean;
    wait_days: number;
    reason: string;
    reply_options: string[];
  };
  test_message: {
    message: string;
    why: string;
    if_positive: string;
    if_negative: string;
  };
  compatibility_note: string;
  charm_opening: string;
  /** Stored with analysis when DB columns are unavailable */
  _session?: {
    custom_name: string;
    platform: string;
  };
}

export interface CharmMessage {
  role: 'charm' | 'user';
  content: string;
  timestamp: string;
  /** Set when user attached screenshots with this message */
  screenshot_paths?: string[];
}

export interface InterestHistoryEntry {
  score: number;
  date: string;
  screenshot_count?: number;
  summary?: string;
}

export interface DeepReadRecord {
  id: string;
  user_id: string;
  character_id: string | null;
  custom_name: string;
  platform: string;
  screenshot_urls: string[];
  analysis_json: DeepReadAnalysis;
  interest_history: InterestHistoryEntry[];
  charm_messages: CharmMessage[];
  created_at: string;
  updated_at: string;
}

export type Personality = DeepReadAnalysis['personality'];
