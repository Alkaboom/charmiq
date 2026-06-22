/** Shared analytics event names (safe for client + server). */

export const ANALYTICS_EVENTS = {
  onboardingView: 'onboarding_view',
  onboardingStep: 'onboarding_step',
  onboardingAnswer: 'onboarding_answer',
  onboardingComplete: 'onboarding_complete',
  onboardingSkip: 'onboarding_skip',
  onboardingCta: 'onboarding_cta',
  settingsAdminClick: 'settings_admin_click',
  upgradeView: 'upgrade_view',
  installAppClick: 'install_app_click',
  signupComplete: 'signup_complete',
  aiSuccess: 'ai_success',
  aiPaywall: 'ai_paywall',
  dashboardView: 'dashboard_view',
} as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS];

export type AiFeature =
  | 'generate'
  | 'deep_read'
  | 'deep_read_chat'
  | 'paraphrase'
  | 'pickup'
  | 'icebreaker'
  | 'train'
  | 'characters';

export const AI_FEATURE_LABELS: Record<AiFeature, string> = {
  generate: 'Chat replies',
  deep_read: 'Deep Read analysis',
  deep_read_chat: 'Deep Read chat',
  paraphrase: 'Paraphrase',
  pickup: 'Pickup lines',
  icebreaker: 'Icebreaker',
  train: 'Character training',
  characters: 'Create character',
};
