export type ModuleId =
  | 'discover'
  | 'roadmap'
  | 'learn'
  | 'build'
  | 'opportunities'
  | 'identity'
  | 'jobs';

export type ProfileId = 'beginner' | 'builder' | 'ready';

export type TrackId =
  | 'fullstack-product'
  | 'applied-ai'
  | 'cloud-infra'
  | 'embedded-robotics';

export interface TrackOption {
  id: TrackId;
  name: string;
  roleTitle: string;
  tagline: string;
  weights: {
    systemsVsProduct: number; // 0 (systems) -> 100 (product)
    theoryVsShipping: number; // 0 (theory) -> 100 (shipping)
    soloVsTeam: number; // 0 (solo) -> 100 (team)
  };
  interestTags: string[];
  coreSkills: string[];
  targetRoles: string[];
}

export type MilestoneHorizon = 'Current Sprint' | 'Next 30 Days' | 'Semester Goal';
export type MilestoneStatus = 'todo' | 'in_progress' | 'done';

export interface Milestone {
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

export interface ProjectItem {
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

export interface OpportunityItem {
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

export interface SkillProficiency {
  name: string;
  level: number; // 0-100
}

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

export interface DiscoverCalibration {
  interests: string[];
  systemsVsProduct: number; // 0-100
  theoryVsShipping: number; // 0-100
  soloVsTeam: number; // 0-100
  curiosityNotes: string;
  trackLocked: boolean;
  crisisArchetype?: string;
}

export interface TrajectoryOptions {
  shipAiProject: boolean;
  twoHackathons: boolean;
  openSourcePr: boolean;
}

export interface StudentProfileState {
  id: ProfileId;
  shortLabel: string;
  name: string;
  year: string;
  major: string;
  avatarPath: string;
  targetTrack: TrackId;
  calibration: DiscoverCalibration;
  milestones: Milestone[];
  learnQueue: LearnItem[];
  projects: ProjectItem[];
  opportunities: OpportunityItem[];
  jobs: JobRole[];
  skills: SkillProficiency[];
  identity: IdentityData;
}

export interface AgentAction {
  type:
    | 'COMPLETE_MILESTONE'
    | 'ADD_MILESTONE'
    | 'COMPLETE_LEARN_ITEM'
    | 'ADD_PROJECT'
    | 'SYNC_PROJECT'
    | 'REGISTER_OPPORTUNITY'
    | 'SAVE_OR_APPLY_JOB'
    | 'LOCK_TRACK'
    | 'NAVIGATE_MODULE';
  targetId?: string;
  title?: string;
  detail?: string;
  horizon?: MilestoneHorizon;
  moduleId?: ModuleId;
  summaryLabel: string;
}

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
