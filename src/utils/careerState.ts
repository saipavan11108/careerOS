import { PROOF_OF_WORK_CATALOG } from '../data/mockProfiles';
import {
  AgentAction,
  ModuleId,
  Opportunity,
  RepoAuditReport,
  RoadmapMilestone,
  StudentState,
  TrackId,
  VerifiedProject,
} from '../types/careeros';
import {
  assembleAutoIdentity,
  computeJobMatchScore,
  computeReadinessBreakdown,
} from './readiness';
import { generateTrackBlueprint } from './trackBlueprints';

const VALID_TRACKS: TrackId[] = [
  'fullstack-product',
  'applied-ai',
  'cloud-infra',
  'embedded-robotics',
];

function isPreservedMilestone(milestone: RoadmapMilestone): boolean {
  return (
    milestone.id.startsWith('custom-') ||
    milestone.id.startsWith('agent-') ||
    milestone.id.startsWith('opp-prep-')
  );
}

/**
 * Rebuilds the student's auto-assembled headline and summary from their live skills,
 * synced projects, and optional tailored role target.
 */
export function withAutoIdentity(profile: StudentState): StudentState {
  const assembled = assembleAutoIdentity(
    profile,
    profile.identity.tailoredRoleId ?? null
  );
  return {
    ...profile,
    identity: {
      ...profile.identity,
      headline: assembled.headline,
      summary: assembled.summary,
    },
  };
}

/**
 * Returns the highest-matching internship/job role for the given student state.
 */
export function getTopJobMatch(profile: StudentState): {
  company: string;
  score: number;
} {
  let best = { company: 'Top Role', score: 0 };
  for (const job of profile.jobs) {
    const match = computeJobMatchScore(profile, job);
    if (match.score > best.score) {
      best = { company: job.company, score: match.score };
    }
  }
  return best;
}

/**
 * Applies a track selection and lock toggle to a student state, regenerating
 * Roadmap milestones and Learn queue items when switching tracks while preserving
 * user-created, agent-added, and opportunity-prep milestones.
 */
export function applyTrackSelectionToState(
  profile: StudentState,
  trackId: TrackId,
  lock: boolean
): StudentState {
  const switchedTrack = trackId !== profile.targetTrack;
  let nextMilestones = profile.milestones.map((m) =>
    m.connectedModule === 'discover'
      ? { ...m, status: lock ? ('done' as const) : ('in_progress' as const) }
      : m
  );
  let nextLearnQueue = profile.learnQueue;

  if (switchedTrack) {
    const blueprint = generateTrackBlueprint(trackId, profile.skills);
    const preservedCustom = profile.milestones.filter(isPreservedMilestone);
    nextMilestones = [
      ...blueprint.milestones.map((m) =>
        m.connectedModule === 'discover'
          ? {
              ...m,
              status: lock ? ('done' as const) : ('in_progress' as const),
            }
          : m
      ),
      ...preservedCustom,
    ];
    nextLearnQueue = blueprint.learnQueue;
  }

  return withAutoIdentity({
    ...profile,
    targetTrack: trackId,
    calibration: { ...profile.calibration, trackLocked: lock },
    milestones: nextMilestones,
    learnQueue: nextLearnQueue,
  });
}

/**
 * Applies a JSON response from the n8n `DISCOVER_DIAGNOSTIC` webhook to student state
 * and returns any diagnostic summary string returned by the workflow.
 */
export function applyDiagnosticResponseToState(
  profile: StudentState,
  data: Record<string, unknown>
): { nextState: StudentState; summaryText: string | null } {
  const recTrack =
    typeof data.recommendedTrack === 'string' &&
    VALID_TRACKS.includes(data.recommendedTrack as TrackId)
      ? (data.recommendedTrack as TrackId)
      : undefined;
  const lockTrack =
    typeof data.trackLocked === 'boolean' ? data.trackLocked : undefined;
  const summaryText =
    (typeof data.diagnosticSummary === 'string' && data.diagnosticSummary) ||
    (typeof data.summary === 'string' && data.summary) ||
    (typeof data.message === 'string' && data.message) ||
    (typeof data.output === 'string' && data.output) ||
    null;

  const nextTrack = recTrack ?? profile.targetTrack;
  const nextLocked = lockTrack ?? profile.calibration.trackLocked;
  const baseState = applyTrackSelectionToState(profile, nextTrack, nextLocked);

  const extraMilestones: RoadmapMilestone[] = Array.isArray(data.milestones)
    ? (data.milestones as Array<Partial<RoadmapMilestone>>)
        .filter((m) => typeof m.title === 'string' && m.title.trim())
        .map((m, idx) => ({
          id: m.id || `n8n-diag-m-${Date.now()}-${idx}`,
          title: m.title!.trim(),
          horizon:
            m.horizon === 'Next 30 Days' || m.horizon === 'Semester Goal'
              ? m.horizon
              : 'Current Sprint',
          status:
            m.status === 'done' || m.status === 'in_progress'
              ? m.status
              : 'todo',
          hours: typeof m.hours === 'number' ? m.hours : 4,
          connectedModule: m.connectedModule || 'discover',
          unlocks: m.unlocks || 'n8n Diagnostic Milestone',
          whyMatters:
            m.whyMatters || 'Generated via live n8n Discover diagnostic.',
        }))
    : [];

  const nextState =
    extraMilestones.length > 0
      ? withAutoIdentity({
          ...baseState,
          milestones: [...extraMilestones, ...baseState.milestones],
        })
      : baseState;

  return { nextState, summaryText };
}

/**
 * Toggles proficiency for a skill chip in Discover and synchronizes matching Learn cards.
 */
export function applySkillToggleToState(
  profile: StudentState,
  skillName: string
): { nextState: StudentState; nowKnown: boolean } {
  const existing = profile.skills.find(
    (s) => s.name.toLowerCase() === skillName.toLowerCase()
  );
  const nowKnown = existing ? existing.level < 55 : true;
  const nextLevel = nowKnown ? 75 : 25;

  const updatedSkills = existing
    ? profile.skills.map((s) =>
        s.name.toLowerCase() === skillName.toLowerCase()
          ? { ...s, level: nextLevel }
          : s
      )
    : [...profile.skills, { name: skillName, level: nextLevel }];

  const updatedLearnQueue = profile.learnQueue.map((item) =>
    item.skillTag.toLowerCase() === skillName.toLowerCase()
      ? { ...item, completed: nowKnown }
      : item
  );

  return {
    nowKnown,
    nextState: withAutoIdentity({
      ...profile,
      skills: updatedSkills,
      learnQueue: updatedLearnQueue,
    }),
  };
}

/**
 * Toggles completion for a Learn item, boosting or reducing the linked skill proficiency
 * and refreshing Professional Identity.
 */
export function applyLearnCompletionToState(
  profile: StudentState,
  learnId: string,
  deltaAmount = 24
): {
  nextState: StudentState;
  changedTitle: string;
  changedSkill: string;
  unlockedProject: string;
  nowDone: boolean;
} {
  const target = profile.learnQueue.find((l) => l.id === learnId);
  if (!target) {
    return {
      nextState: profile,
      changedTitle: '',
      changedSkill: '',
      unlockedProject: '',
      nowDone: false,
    };
  }

  const nowDone = !target.completed;
  const delta = nowDone ? deltaAmount : -deltaAmount;
  const existingSkill = profile.skills.some(
    (s) => s.name.toLowerCase() === target.skillTag.toLowerCase()
  );

  const updatedSkills = existingSkill
    ? profile.skills.map((s) =>
        s.name.toLowerCase() === target.skillTag.toLowerCase()
          ? {
              ...s,
              level: nowDone
                ? Math.max(72, Math.min(96, s.level + delta))
                : Math.max(15, s.level + delta),
            }
          : s
      )
    : [...profile.skills, { name: target.skillTag, level: nowDone ? 75 : 30 }];

  const nextState = withAutoIdentity({
    ...profile,
    learnQueue: profile.learnQueue.map((l) =>
      l.id === learnId ? { ...l, completed: nowDone } : l
    ),
    skills: updatedSkills,
  });

  return {
    nextState,
    changedTitle: target.title,
    changedSkill: target.skillTag,
    unlockedProject: target.unlockedProjectTitle ?? '',
    nowDone,
  };
}

/**
 * Attaches a completed Engineering Audit Report to an existing matching project
 * or inserts a new verified project and syncs Identity.
 */
export function applyAuditReportToState(
  profile: StudentState,
  report: RepoAuditReport,
  prettyTitle: string
): StudentState {
  const targetRepo = report.repoUrl.toLowerCase().replace(/\/+$/, '');
  const matchIdx = profile.projects.findIndex(
    (pr) => pr.repoUrl.toLowerCase().replace(/\/+$/, '') === targetRepo
  );

  let nextProjects: VerifiedProject[];
  if (matchIdx >= 0) {
    nextProjects = profile.projects.map((pr, idx) =>
      idx === matchIdx
        ? {
            ...pr,
            outcome: report.impactBullet,
            verifiedProof: true,
            syncedToIdentity: true,
            auditReport: report,
          }
        : pr
    );
  } else {
    const newVerifiedProject: VerifiedProject = {
      id: `audit-proj-${Date.now()}`,
      title: prettyTitle || 'Audited Repository Build',
      outcome: report.impactBullet,
      stack: report.stackDetected,
      metric: `Architecture Audit ${report.architectureScore}/100 · Verified Repo`,
      repoUrl: report.repoUrl,
      syncedToIdentity: true,
      verifiedProof: true,
      dateLabel: 'Dec 2026',
      skillsDemonstrated: report.stackDetected.slice(0, 3),
      auditReport: report,
    };
    nextProjects = [newVerifiedProject, ...profile.projects];
  }

  return withAutoIdentity({
    ...profile,
    projects: nextProjects,
  });
}

/**
 * Parses an array of opportunities returned by an n8n `SYNC_OPPORTUNITIES` payload.
 */
export function normalizeSyncedOpportunities(
  data: Record<string, unknown>
): Opportunity[] {
  const rawItems = Array.isArray(data.opportunities)
    ? data.opportunities
    : Array.isArray(data.items)
    ? data.items
    : null;

  if (!rawItems || rawItems.length === 0) return [];

  return rawItems
    .filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === 'object')
    )
    .map((item, idx) => ({
      id:
        typeof item.id === 'string' && item.id
          ? item.id
          : `n8n-opp-${Date.now()}-${idx}`,
      title: typeof item.title === 'string' ? item.title : 'Synced Opportunity',
      category:
        item.category === 'Hackathons' ||
        item.category === 'Open Source' ||
        item.category === 'Fellowships'
          ? item.category
          : 'Hackathons',
      roadmapPhase:
        item.roadmapPhase === 'Current Sprint' ||
        item.roadmapPhase === 'Next 30 Days' ||
        item.roadmapPhase === 'Semester Goal'
          ? item.roadmapPhase
          : 'Current Sprint',
      dateLabel:
        typeof item.dateLabel === 'string' ? item.dateLabel : 'Upcoming',
      location:
        typeof item.location === 'string' ? item.location : 'Remote / Campus',
      minReadiness:
        typeof item.minReadiness === 'number' ? item.minReadiness : 50,
      registered: Boolean(item.registered),
      reward:
        typeof item.reward === 'string'
          ? item.reward
          : 'Portfolio proof-of-work & recruiter visibility',
      prepTaskTitle:
        typeof item.prepTaskTitle === 'string'
          ? item.prepTaskTitle
          : `Prepare submission for ${typeof item.title === 'string' ? item.title : 'event'}`,
    }));
}

/**
 * Executes a batch of structured AI Career Agent actions across the unified student state.
 */
export function applyAgentActionsToState(
  current: StudentState,
  actions: AgentAction[],
  onNavigate?: (moduleId: ModuleId) => void
): { nextState: StudentState; appliedLabels: string[] } {
  const appliedLabels: string[] = [];
  let next = structuredClone(current);

  for (const action of actions) {
    switch (action.type) {
      case 'COMPLETE_MILESTONE': {
        const target =
          next.milestones.find((m) => m.id === action.targetId) ||
          next.milestones.find((m) => m.status !== 'done');
        if (target) {
          target.status = 'done';
          appliedLabels.push(
            action.summaryLabel || `Roadmap · Completed ${target.title}`
          );
        }
        break;
      }
      case 'ADD_MILESTONE': {
        if (action.title) {
          next.milestones.unshift({
            id: `agent-m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: action.title,
            horizon:
              action.horizon === 'Next 30 Days' ||
              action.horizon === 'Semester Goal'
                ? action.horizon
                : 'Current Sprint',
            status: 'todo',
            hours: 4,
            connectedModule: action.moduleId || 'build',
            unlocks: action.detail || 'Higher Internship Readiness',
            whyMatters:
              'Added by Career Agent based on your current profile gaps.',
          });
          appliedLabels.push(
            action.summaryLabel || `Roadmap · Added "${action.title}"`
          );
        }
        break;
      }
      case 'COMPLETE_LEARN_ITEM': {
        const item =
          next.learnQueue.find((l) => l.id === action.targetId) ||
          next.learnQueue.find((l) => !l.completed);
        if (item && !item.completed) {
          const result = applyLearnCompletionToState(next, item.id, 24);
          next = result.nextState;
          appliedLabels.push(
            action.summaryLabel ||
              `Learn · Completed ${item.title} (+${item.skillTag})`
          );
        }
        break;
      }
      case 'ADD_PROJECT': {
        if (action.title) {
          next.projects.unshift({
            id: `agent-p-${Date.now()}`,
            title: action.title,
            outcome:
              action.detail ||
              'Scoped proof-of-work project ready for implementation.',
            stack: ['TypeScript', 'PostgreSQL', 'REST APIs'],
            metric: 'Draft scope created',
            repoUrl: 'https://github.com/student/new-build',
            syncedToIdentity: true,
            verifiedProof: false,
            dateLabel: 'Dec 2026',
            skillsDemonstrated: ['TypeScript', 'PostgreSQL'],
          });
          appliedLabels.push(
            action.summaryLabel || `Build · Added "${action.title}"`
          );
        }
        break;
      }
      case 'SYNC_PROJECT': {
        const proj =
          next.projects.find((p) => p.id === action.targetId) ||
          next.projects.find((p) => !p.syncedToIdentity);
        if (proj) {
          proj.syncedToIdentity = true;
          appliedLabels.push(
            action.summaryLabel || `Identity · Synced ${proj.title}`
          );
        }
        break;
      }
      case 'REGISTER_OPPORTUNITY': {
        const opp =
          next.opportunities.find((o) => o.id === action.targetId) ||
          next.opportunities.find((o) => !o.registered);
        if (opp) {
          opp.registered = true;
          const prepId = `opp-prep-${opp.id}`;
          if (!next.milestones.some((m) => m.id === prepId)) {
            next.milestones.unshift({
              id: prepId,
              title: opp.prepTaskTitle,
              horizon: 'Current Sprint',
              status: 'todo',
              hours: 3,
              connectedModule: 'opportunities',
              unlocks: opp.reward,
              whyMatters: `Prepares you for ${opp.title}.`,
            });
          }
          appliedLabels.push(
            action.summaryLabel || `Opportunities · Registered ${opp.title}`
          );
        }
        break;
      }
      case 'SAVE_OR_APPLY_JOB': {
        const job =
          next.jobs.find((j) => j.id === action.targetId) || next.jobs[0];
        if (job) {
          job.status = job.status === 'none' ? 'saved' : 'applied';
          appliedLabels.push(
            action.summaryLabel || `Jobs · Updated ${job.company}`
          );
        }
        break;
      }
      case 'LOCK_TRACK': {
        const requestedTrack =
          action.targetId &&
          VALID_TRACKS.includes(action.targetId as TrackId)
            ? (action.targetId as TrackId)
            : next.targetTrack;
        next = applyTrackSelectionToState(next, requestedTrack, true);
        appliedLabels.push(
          action.summaryLabel || 'Discover · Locked primary track'
        );
        break;
      }
      case 'NAVIGATE_MODULE': {
        if (action.moduleId) {
          onNavigate?.(action.moduleId);
          appliedLabels.push(
            action.summaryLabel || `Opened ${action.moduleId}`
          );
        }
        break;
      }
    }
  }

  return { nextState: withAutoIdentity(next), appliedLabels };
}

/**
 * Precomputes the deterministic 4-beat states for the "Simulate 30 Days of Progress" animation.
 */
export function buildSimulationBeats(profile: StudentState): {
  stateAfterSkill: StudentState;
  stateAfterBuild: StudentState;
  stateAfterIdentity: StudentState;
  learnedSkillName: string;
  newProjectTitle: string;
  skillDelta: number;
  buildMatchDelta: number;
  totalReadyDelta: number;
  finalReady: number;
  finalTop: { company: string; score: number };
} {
  const startReady = computeReadinessBreakdown(profile).overall;
  const startTop = getTopJobMatch(profile);

  const sim = structuredClone(profile);
  sim.calibration.trackLocked = true;

  const nextLearn = sim.learnQueue.find((l) => !l.completed);
  let learnedSkillName = 'PostgreSQL';
  if (nextLearn) {
    nextLearn.completed = true;
    learnedSkillName = nextLearn.skillTag;
    const existing = sim.skills.find(
      (s) => s.name.toLowerCase() === nextLearn.skillTag.toLowerCase()
    );
    if (existing) {
      existing.level = Math.max(82, Math.min(96, existing.level + 32));
    } else {
      sim.skills.push({ name: nextLearn.skillTag, level: 82 });
    }
  } else {
    const lowestSkill = [...sim.skills].sort((a, b) => a.level - b.level)[0];
    if (lowestSkill) {
      learnedSkillName = lowestSkill.name;
      lowestSkill.level = Math.max(84, lowestSkill.level + 20);
    }
  }

  const stateAfterSkill = withAutoIdentity(structuredClone(sim));
  const readyAfterSkill = computeReadinessBreakdown(stateAfterSkill).overall;
  const skillDelta = Math.max(1, readyAfterSkill - startReady);

  const simWithProject = structuredClone(stateAfterSkill);
  for (const pr of simWithProject.projects) {
    if (!pr.syncedToIdentity) {
      pr.syncedToIdentity = true;
      pr.verifiedProof = true;
    }
  }

  const builtTitles = new Set(
    simWithProject.projects.map((p) => p.title.toLowerCase())
  );
  const catalogIdea =
    PROOF_OF_WORK_CATALOG.find(
      (idea) =>
        !builtTitles.has(idea.title.toLowerCase()) &&
        (idea.requiredSkill.toLowerCase() === learnedSkillName.toLowerCase() ||
          idea.trackId === simWithProject.targetTrack)
    ) ||
    PROOF_OF_WORK_CATALOG.find(
      (idea) => !builtTitles.has(idea.title.toLowerCase())
    );

  const newHackathonProject: VerifiedProject = catalogIdea
    ? {
        id: `sim-proj-${Date.now()}`,
        title: `${catalogIdea.title} (Hackathon Sprint)`,
        outcome: catalogIdea.outcome,
        stack: catalogIdea.stack,
        metric: catalogIdea.suggestedMetric,
        repoUrl: `https://${simWithProject.identity.githubHandle}/hackathon-sprint`,
        syncedToIdentity: true,
        verifiedProof: true,
        dateLabel: 'Dec 2026',
        skillsDemonstrated: Array.from(
          new Set([learnedSkillName, ...catalogIdea.stack.slice(0, 2)])
        ),
      }
    : {
        id: `sim-proj-${Date.now()}`,
        title: `30-Day Hackathon Build (${learnedSkillName})`,
        outcome: `Shipped production-benchmarked ${learnedSkillName} service during 36-hour sprint.`,
        stack: [learnedSkillName, 'TypeScript', 'Docker'],
        metric: '1st Place Track · 48ms p95 latency',
        repoUrl: `https://${simWithProject.identity.githubHandle}/sprint-build`,
        syncedToIdentity: true,
        verifiedProof: true,
        dateLabel: 'Dec 2026',
        skillsDemonstrated: [learnedSkillName],
      };

  simWithProject.projects.unshift(newHackathonProject);
  const stateAfterBuild = withAutoIdentity(simWithProject);
  const topAfterBuild = getTopJobMatch(stateAfterBuild);
  const buildMatchDelta = topAfterBuild.score - startTop.score;

  const simWithMilestone = structuredClone(stateAfterBuild);
  const nextMilestone = simWithMilestone.milestones.find(
    (m) => m.status !== 'done'
  );
  if (nextMilestone) {
    nextMilestone.status = 'done';
  }
  const stateAfterIdentity = withAutoIdentity(simWithMilestone);
  const finalReady = computeReadinessBreakdown(stateAfterIdentity).overall;
  const finalTop = getTopJobMatch(stateAfterIdentity);
  const totalReadyDelta = Math.max(1, finalReady - startReady);

  return {
    stateAfterSkill,
    stateAfterBuild,
    stateAfterIdentity,
    learnedSkillName,
    newProjectTitle: newHackathonProject.title,
    skillDelta,
    buildMatchDelta,
    totalReadyDelta,
    finalReady,
    finalTop,
  };
}
