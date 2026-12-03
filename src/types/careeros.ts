/**
 * Canonical module identifiers across the 8 CareerOS stages.
 */
export type ModuleId =
  | 'discover'
  | 'roadmap'
  | 'learn'
  | 'build'
  | 'opportunities'
  | 'identity'
  | 'jobs';

/**
 * Available demo persona identifiers.
 */
export type ProfileId = 'beginner' | 'builder' | 'ready';

/**
 * Supported engineering career tracks in CareerOS.
 */
export type TrackId =
  | 'fullstack-product'
  | 'applied-ai'
  | 'cloud-infra'
  | 'embedded-robotics';

/**
 * Execution horizon phases for Roadmap milestones and Opportunity alignment.
 */
export type MilestoneHorizon = 'Current Sprint' | 'Next 30 Days' | 'Semester Goal';

/**
 * Completion status for a Roadmap milestone node.
 */
export type MilestoneStatus = 'todo' | 'in_progress' | 'done';

/**
 * Theme override options supporting automatic device synchronization.
 */
export type ThemeMode = 'system' | 'light' | 'dark';

/**
 * Execution backend mode for CareerOS intelligence workflows.
 */
export type BackendMode = 'demo' | 'live';

/**
 * Live connection status for the configured n8n webhook.
 */
export type ConnectionStatus = 'idle' | 'connected' | 'error';

/**
 * Supported n8n webhook event contract types.
 */
export type N8nEventType =
  | 'PING'
  | 'DISCOVER_DIAGNOSTIC'
  | 'SHIP_PROJECT'
  | 'AUDIT_REPO'
  | 'SYNC_OPPORTUNITIES'
  | 'AGENT_CHAT';

/**
 * Career track definition with target roles and calibration weights.
 */
export interface CareerTrack {
  id: TrackId;
  name: string;
  roleTitle: string;
  tagline: string;
  weights: {
    systemsVsProduct: number;
    theoryVsShipping: number;
    soloVsTeam: number;
  };
  interestTags: string[];
  coreSkills: string[];
  targetRoles: string[];
}

/**
 * Interest option shown in Step 1 of the Discover diagnostic.
 */
export interface InterestOption {
  id: string;
  label: string;
  detail: string;
}

/**
 * Single milestone node within Module 2 (Roadmap).
 */
export interface RoadmapMilestone {
  id: string;
  title: string;
  horizon: MilestoneHorizon;
  status: MilestoneStatus;
  hours: number;
  connectedModule: ModuleId;
  unlocks: string;
  whyMatters: string;
  trackId?: TrackId;
}

/**
 * Gap-mapped learning card within Module 3 (Learn & Upskill).
 */
export interface LearnItem {
  id: string;
  title: string;
  skillTag: string;
  format: 'Interactive Lab' | 'Docs & Spec' | 'Guided Build';
  durationHours: number;
  completed: boolean;
  trackId: TrackId;
  whyMatters: string;
  provider: string;
  roadmapGap?: string;
  unlockedProjectTitle?: string;
}

/**
 * Concrete proof-of-work project blueprint unlocked by learned skills.
 */
export interface ProjectSuggestion {
  id: string;
  title: string;
  outcome: string;
  requiredSkill: string;
  stack: string[];
  suggestedMetric: string;
  estimatedHours: number;
  trackId: TrackId;
}

/**
 * Engineering audit report produced for a GitHub repository in Module 4.
 */
export interface RepoAuditReport {
  repoUrl: string;
  repoName: string;
  architectureScore: number;
  impactBullet: string;
  redFlag: string;
  stackDetected: string[];
  auditedAt: string;
  source: 'n8n' | 'demo';
}

/**
 * Shipped and/or audited proof-of-work project inside Module 4 & Module 6.
 */
export interface VerifiedProject {
  id: string;
  title: string;
  outcome: string;
  stack: string[];
  metric: string;
  repoUrl: string;
  syncedToIdentity: boolean;
  verifiedProof: boolean;
  dateLabel: string;
  skillsDemonstrated: string[];
  auditReport?: RepoAuditReport;
}

/**
 * Hackathon, open-source sprint, or fellowship opportunity in Module 5.
 */
export interface Opportunity {
  id: string;
  title: string;
  category: 'Hackathons' | 'Open Source' | 'Fellowships';
  roadmapPhase: MilestoneHorizon;
  dateLabel: string;
  location: string;
  minReadiness: number;
  registered: boolean;
  reward: string;
  prepTaskTitle: string;
}

/**
 * Internship or job role evaluated for readiness match in Module 7.
 */
export interface JobRole {
  id: string;
  company: string;
  role: string;
  location: string;
  compensation: string;
  deadline: string;
  trackId: TrackId;
  requiredSkills: string[];
  minProjects: number;
  status: 'none' | 'saved' | 'applied' | 'interviewing';
}

/**
 * Student skill entry with proficiency score (0-100).
 */
export interface SkillProficiency {
  name: string;
  level: number;
}

/**
 * Auto-assembled resume and professional identity configuration in Module 6.
 */
export interface IdentityData {
  headline: string;
  summary: string;
  university: string;
  graduationYear: string;
  gpa: string;
  githubHandle: string;
  linkedinHandle?: string;
  portfolioSlug: string;
  showGpa: boolean;
  showCoursework: boolean;
  coursework: string[];
  tailoredRoleId?: string | null;
}

/**
 * Student diagnostic calibration preferences and track lock state in Module 1.
 */
export interface DiscoverCalibration {
  interests: string[];
  systemsVsProduct: number;
  theoryVsShipping: number;
  soloVsTeam: number;
  curiosityNotes: string;
  trackLocked: boolean;
  crisisArchetype?: string;
}

/**
 * What-if milestone toggles for the 90-day trajectory simulator in Module 7.
 */
export interface TrajectoryOptions {
  shipAiProject: boolean;
  twoHackathons: boolean;
  openSourcePr: boolean;
}

/**
 * Tactical decision option for the 60-second Crisis Simulator in Module 1.
 */
export interface CrisisChoice {
  id: string;
  label: string;
  actionDetail: string;
  archetype: string;
  archetypeSummary: string;
  trackId: TrackId;
  calibrationPatch: Partial<DiscoverCalibration>;
}

/**
 * Unified student state powering all 8 CareerOS modules.
 */
export interface StudentState {
  id: ProfileId;
  shortLabel: string;
  name: string;
  year: string;
  major: string;
  avatarPath: string;
  targetTrack: TrackId;
  calibration: DiscoverCalibration;
  milestones: RoadmapMilestone[];
  learnQueue: LearnItem[];
  projects: VerifiedProject[];
  opportunities: Opportunity[];
  jobs: JobRole[];
  skills: SkillProficiency[];
  identity: IdentityData;
}

/**
 * Supported executable action types emitted by the AI Career Agent.
 */
export type AgentActionType =
  | 'COMPLETE_MILESTONE'
  | 'ADD_MILESTONE'
  | 'COMPLETE_LEARN_ITEM'
  | 'ADD_PROJECT'
  | 'SYNC_PROJECT'
  | 'REGISTER_OPPORTUNITY'
  | 'SAVE_OR_APPLY_JOB'
  | 'LOCK_TRACK'
  | 'NAVIGATE_MODULE';

/**
 * Structured cross-module mutation proposed by the AI Career Agent.
 */
export interface AgentAction {
  type: AgentActionType;
  targetId?: string;
  title?: string;
  detail?: string;
  horizon?: MilestoneHorizon;
  moduleId?: ModuleId;
  summaryLabel: string;
}

/**
 * Chat message entry rendered in the Module 8 Career Agent drawer.
 */
export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  planTitle?: string;
  whyItMatters?: string;
  pendingActions?: AgentAction[];
  appliedActions?: string[];
  suggestedChips?: string[];
  isFallback?: boolean;
  modelLabel?: string;
  timestamp: string;
}

/**
 * Structured response payload from Gemini or state-aware fallback planner.
 */
export interface AgentPlanResponse {
  planTitle: string;
  reply: string;
  whyItMatters: string;
  actions: AgentAction[];
  suggestedChips: string[];
}

/**
 * Per-module and overall readiness scores (0-100).
 */
export interface ReadinessBreakdown {
  overall: number;
  discover: number;
  roadmap: number;
  learn: number;
  build: number;
  opportunities: number;
  identity: number;
  jobs: number;
}

/**
 * Track fit diagnostic breakdown across interests, skill overlap, and work style.
 */
export interface TrackFitBreakdown {
  overall: number;
  interestFit: number;
  skillFit: number;
  workStyleFit: number;
}

/**
 * Job role match calculation result including gap diagnosis.
 */
export interface JobMatchResult {
  score: number;
  projectedScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  projectsMet: boolean;
  missingProjectsCount: number;
  gapHeadline: string;
}

/**
 * Auto-assembled identity preview fields derived from Skills & Projects.
 */
export interface AutoIdentityResult {
  headline: string;
  summary: string;
  prioritizedSkills: SkillProficiency[];
  prioritizedProjects: VerifiedProject[];
  tailoredJob: JobRole | null;
}

/**
 * Recommended next best action displayed in the Career Agent drawer.
 */
export interface NextBestActionResult {
  title: string;
  reason: string;
  targetModule: ModuleId;
  chipPrompt: string;
}

/**
 * Persisted n8n webhook configuration state.
 */
export interface N8nConfig {
  url: string;
  mode: BackendMode;
  status: ConnectionStatus;
}

/**
 * Normalized response returned by the centralized n8n webhook dispatcher.
 */
export interface N8nWebhookResponse {
  ok: boolean;
  status: number;
  statusText: string;
  data: Record<string, unknown>;
  error?: string;
}

/**
 * Cross-module toast notification item.
 */
export interface ToastItem {
  id: string;
  message: string;
  targetModule?: ModuleId;
  targetLabel?: string;
}
