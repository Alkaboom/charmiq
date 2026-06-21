export type FunnelStep = {
  id: string;
  label: string;
  count: number;
  pct: number;
};

export type AdminAnalyticsPayload = {
  generatedAt: string;
  /** Set when analytics_events table is missing or unreadable. */
  setupWarning?: string;
  overview: {
    onboardingVisitors7d: number;
    onboardingVisitors30d: number;
    signups7d: number;
    signups30d: number;
    activeUsers7d: number;
    activeUsers30d: number;
    generations7d: number;
    generations30d: number;
    paidSubscribers: number;
    trialUsers: number;
    estimatedMrrUsd: number;
    paywallHits7d: number;
    paidAtCreditCap: number;
    settingsAdminClicks7d: number;
    installClicks7d: number;
  };
  funnel: FunnelStep[];
  timeseries: {
    /** MM-DD labels, 30 points */
    days: string[];
    /** YYYY-MM-DD for tooltips */
    dates: string[];
    onboardingVisitors: number[];
    signups: number[];
    activeUsers: number[];
    generations: number[];
    paywallHits: number[];
    quizCompletes: number[];
    adminClicks: number[];
    installClicks: number[];
  };
  featureUsage7d: { feature: string; label: string; count: number }[];
  marketing: {
    attribution7d: { label: string; count: number }[];
    onboardingCta7d: { label: string; count: number }[];
  };
  quizResults: { result: string; count: number }[];
  productDepth: {
    totalCharacters: number;
    trainedCharacters: number;
    deepReadSessions: number;
    usersWithCharacter: number;
    usersWithDeepRead: number;
  };
  topUsers7d: {
    id: string;
    email: string;
    plan: string;
    generations7d: number;
    lastActive: string | null;
  }[];
};
