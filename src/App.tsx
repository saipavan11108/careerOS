import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_PROFILES } from './data/profiles';
import {
  AgentAction,
  AgentMessage,
  IdentityData,
  JobRole,
  Milestone,
  MilestoneStatus,
  ModuleId,
  OpportunityItem,
  ProfileId,
  ProjectItem,
  RepoAuditReport,
  StudentProfileState,
  TrackId,
} from './types/career';
import {
  CAREER_TRACKS,
  assembleAutoIdentity,
  computeJobMatchScore,
  computeReadinessBreakdown,
  computeTrackFitBreakdown,
} from './utils/readiness';
import {
  PROOF_OF_WORK_CATALOG,
  generateTrackBlueprint,
} from './utils/trackBlueprints';
import { CrossModuleToast, ToastItem } from './components/CrossModuleToast';
import {
  BackendMode,
  ConnectionStatus,
  loadN8nConfig,
  postToN8nWebhook,
  saveN8nConfig,
} from './utils/n8n';
import { TopUtilityBar, ThemeMode } from './components/TopUtilityBar';
import { LeftNavRail } from './components/LeftNavRail';
import { RightAgentDrawer } from './components/RightAgentDrawer';
import { N8nConfigModal } from './components/N8nConfigModal';
import { DiscoverModule } from './components/modules/DiscoverModule';
import { RoadmapModule } from './components/modules/RoadmapModule';
import { LearnModule } from './components/modules/LearnModule';
import { BuildModule } from './components/modules/BuildModule';
import { OpportunitiesModule } from './components/modules/OpportunitiesModule';
import { IdentityModule } from './components/modules/IdentityModule';
import { JobsModule } from './components/modules/JobsModule';

const VALID_TRACKS: TrackId[] = [
  'fullstack-product',
  'applied-ai',
  'cloud-infra',
  'embedded-robotics',
];

function withAutoIdentity(p: StudentProfileState): StudentProfileState {
  const assembled = assembleAutoIdentity(p, p.identity.tailoredRoleId ?? null);
  return {
    ...p,
    identity: {
      ...p.identity,
      headline: assembled.headline,
      summary: assembled.summary,
    },
  };
}

function getTopJobMatch(p: StudentProfileState): { company: string; score: number } {
  let best = { company: 'Top Role', score: 0 };
  for (const job of p.jobs) {
    const m = computeJobMatchScore(p, job);
    if (m.score > best.score) {
      best = { company: job.company, score: m.score };
    }
  }
  return best;
}

export default function App() {
  const [profiles, setProfiles] = useState<Record<ProfileId, StudentProfileState>>(
    () => structuredClone(DEMO_PROFILES)
  );
  const [activeProfileId, setActiveProfileId] = useState<ProfileId>('builder');
  const [activeModule, setActiveModule] = useState<ModuleId>('discover');
  const [agentOpen, setAgentOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // n8n Backend Configuration State
  const initialN8n = useMemo(() => loadN8nConfig(), []);
  const [n8nUrl, setN8nUrl] = useState<string>(initialN8n.url);
  const [n8nMode, setN8nMode] = useState<BackendMode>(initialN8n.mode);
  const [n8nStatus, setN8nStatus] = useState<ConnectionStatus>(initialN8n.status);
  const [n8nModalOpen, setN8nModalOpen] = useState(false);

  // Live n8n async loading states
  const [isRunningDiagnostic, setIsRunningDiagnostic] = useState(false);
  const [diagnosticNotesByProfile, setDiagnosticNotesByProfile] = useState<
    Partial<Record<ProfileId, string>>
  >({});
  const [isShippingProject, setIsShippingProject] = useState(false);
  const [isAuditingRepo, setIsAuditingRepo] = useState(false);
  const [latestAuditByProfile, setLatestAuditByProfile] = useState<
    Partial<Record<ProfileId, RepoAuditReport>>
  >({});
  const [isSyncingOpportunities, setIsSyncingOpportunities] = useState(false);

  const [agentThreads, setAgentThreads] = useState<Record<ProfileId, AgentMessage[]>>({
    beginner: [],
    builder: [],
    ready: [],
  });
  const [pendingAgentPrompt, setPendingAgentPrompt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isSimulating30Days, setIsSimulating30Days] = useState(false);
  const [simulationDayLabel, setSimulationDayLabel] = useState<string | null>(null);
  const simTimersRef = useRef<number[]>([]);

  // Theme state: defaults to 'system' (auto-sync with device light/dark mode)
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem('careeros_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'system';
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemPrefersDark(media.matches);
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    themeMode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : themeMode;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    try {
      window.localStorage.setItem('careeros_theme', themeMode);
    } catch {
      // ignore storage errors
    }
  }, [resolvedTheme, themeMode]);

  const handleCycleTheme = () => {
    const next: ThemeMode =
      themeMode === 'system' ? 'light' : themeMode === 'light' ? 'dark' : 'system';
    setThemeMode(next);
    showRipple(
      next === 'system'
        ? `Theme synced to device (${systemPrefersDark ? 'Dark' : 'Light'} mode)`
        : `Theme locked to ${next === 'dark' ? 'Warm Obsidian Dark' : 'Alabaster Light'} mode`
    );
  };

  const profile = profiles[activeProfileId];
  const breakdown = useMemo(() => computeReadinessBreakdown(profile), [profile]);
  const isLiveN8n = n8nMode === 'live' && Boolean(n8nUrl.trim());

  const clearSimulationTimers = () => {
    for (const tid of simTimersRef.current) {
      window.clearTimeout(tid);
    }
    simTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearSimulationTimers();
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const showRipple = (
    text: string,
    opts?: { targetModule?: ModuleId; targetLabel?: string }
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [
      ...prev.slice(-2),
      {
        id,
        message: text,
        targetModule: opts?.targetModule,
        targetLabel: opts?.targetLabel,
      },
    ]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  };

  const handleSaveN8nConfig = (
    url: string,
    mode: BackendMode,
    status: ConnectionStatus
  ) => {
    setN8nUrl(url);
    setN8nMode(mode);
    setN8nStatus(status);
    saveN8nConfig(url, mode, status === 'connected');
  };

  const recordN8nOutcome = (ok: boolean) => {
    const nextStatus: ConnectionStatus = ok ? 'connected' : 'error';
    setN8nStatus(nextStatus);
    saveN8nConfig(n8nUrl, n8nMode, ok);
  };

  const updateActiveProfile = (
    updater: (prev: StudentProfileState) => StudentProfileState
  ) => {
    setProfiles((prev) => ({
      ...prev,
      [activeProfileId]: updater(prev[activeProfileId]),
    }));
  };

  const handleAskAgent = (prompt: string) => {
    setAgentOpen(true);
    setPendingAgentPrompt(prompt);
  };

  // Discover handlers
  const handleUpdateCalibration = (
    patch: Partial<StudentProfileState['calibration']>
  ) => {
    updateActiveProfile((p) => ({
      ...p,
      calibration: { ...p.calibration, ...patch },
    }));
  };

  const handleToggleSkillProficiency = (skillName: string) => {
    let nowKnown = false;

    updateActiveProfile((p) => {
      const existing = p.skills.find(
        (s) => s.name.toLowerCase() === skillName.toLowerCase()
      );
      nowKnown = existing ? existing.level < 55 : true;
      const nextLevel = nowKnown ? 75 : 25;

      const updatedSkills = existing
        ? p.skills.map((s) =>
            s.name.toLowerCase() === skillName.toLowerCase()
              ? { ...s, level: nextLevel }
              : s
          )
        : [...p.skills, { name: skillName, level: nextLevel }];

      const updatedLearnQueue = p.learnQueue.map((item) =>
        item.skillTag.toLowerCase() === skillName.toLowerCase()
          ? { ...item, completed: nowKnown }
          : item
      );

      return withAutoIdentity({
        ...p,
        skills: updatedSkills,
        learnQueue: updatedLearnQueue,
      });
    });

    showRipple(
      nowKnown
        ? `Added ${skillName} (75%) · Updated Track Fit Breakdown & unlocked matching builds in Module 4.`
        : `Marked ${skillName} as a learning gap · Updated Track Fit Breakdown.`
    );
  };

  const applyDiagnosticJsonResponse = (data: Record<string, unknown>) => {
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

    updateActiveProfile((p) => {
      const nextTrack = recTrack ?? p.targetTrack;
      const nextLocked = lockTrack ?? p.calibration.trackLocked;
      const extraMilestones: Milestone[] = Array.isArray(data.milestones)
        ? (data.milestones as Array<Partial<Milestone>>)
            .filter((m) => typeof m.title === 'string' && m.title.trim())
            .map((m, idx) => ({
              id: m.id || `n8n-diag-m-${Date.now()}-${idx}`,
              title: m.title!.trim(),
              horizon:
                m.horizon === 'Next 30 Days' || m.horizon === 'Semester Goal'
                  ? m.horizon
                  : 'Current Sprint',
              status: m.status === 'done' || m.status === 'in_progress' ? m.status : 'todo',
              hours: typeof m.hours === 'number' ? m.hours : 4,
              connectedModule: m.connectedModule || 'discover',
              unlocks: m.unlocks || 'n8n Diagnostic Milestone',
              whyMatters: m.whyMatters || 'Generated via live n8n Discover diagnostic.',
            }))
        : [];

      const switchedTrack = nextTrack !== p.targetTrack;
      let baseMilestones = p.milestones;
      let nextLearnQueue = p.learnQueue;

      if (switchedTrack) {
        const blueprint = generateTrackBlueprint(nextTrack, p.skills);
        const preservedCustom = p.milestones.filter(
          (m) =>
            m.id.startsWith('custom-') ||
            m.id.startsWith('agent-') ||
            m.id.startsWith('opp-prep-')
        );
        baseMilestones = [...blueprint.milestones, ...preservedCustom];
        nextLearnQueue = blueprint.learnQueue;
      }

      return withAutoIdentity({
        ...p,
        targetTrack: nextTrack,
        calibration: {
          ...p.calibration,
          trackLocked: nextLocked,
        },
        milestones:
          extraMilestones.length > 0
            ? [...extraMilestones, ...baseMilestones]
            : baseMilestones.map((m) =>
                m.connectedModule === 'discover' && nextLocked
                  ? { ...m, status: 'done' }
                  : m
              ),
        learnQueue: nextLearnQueue,
      });
    });

    if (summaryText) {
      setDiagnosticNotesByProfile((prev) => ({
        ...prev,
        [activeProfileId]: summaryText,
      }));
    }
    return summaryText;
  };

  const handleRunDiagnostic = async () => {
    const ranked = [...CAREER_TRACKS]
      .map((t) => ({
        track: t,
        fitBreakdown: computeTrackFitBreakdown(
          profile.calibration,
          profile.skills,
          t
        ),
      }))
      .sort((a, b) => b.fitBreakdown.overall - a.fitBreakdown.overall);

    if (isLiveN8n) {
      setIsRunningDiagnostic(true);
      const res = await postToN8nWebhook(n8nUrl, 'DISCOVER_DIAGNOSTIC', {
        profile: {
          id: profile.id,
          name: profile.name,
          year: profile.year,
          major: profile.major,
        },
        calibration: profile.calibration,
        skills: profile.skills,
        targetTrack: profile.targetTrack,
        computedFits: ranked.map((r) => ({
          id: r.track.id,
          name: r.track.name,
          fit: r.fitBreakdown.overall,
          breakdown: r.fitBreakdown,
        })),
      });
      setIsRunningDiagnostic(false);
      recordN8nOutcome(res.ok);

      if (!res.ok) {
        showRipple(`n8n Discover diagnostic failed: ${res.error}`);
        return;
      }

      const summary = applyDiagnosticJsonResponse(res.data);
      showRipple(
        summary
          ? `n8n Diagnostic complete · ${summary}`
          : `n8n Diagnostic complete (HTTP ${res.status}).`
      );
      return;
    }

    const best = ranked[0];
    const summary = `Best 3-step fit is ${best.track.name} (${best.fitBreakdown.overall}% overall — Interests ${best.fitBreakdown.interestFit}%, Skills ${best.fitBreakdown.skillFit}%, Work Style ${best.fitBreakdown.workStyleFit}%). Lock this North Star to tailor your Roadmap & Learn Queue.`;
    setDiagnosticNotesByProfile((prev) => ({
      ...prev,
      [activeProfileId]: summary,
    }));
    showRipple(
      `Discover diagnostic complete · #1 Match: ${best.track.name} (${best.fitBreakdown.overall}%).`
    );
  };

  const handleSelectTrack = async (trackId: TrackId, lock: boolean) => {
    const trackMeta = CAREER_TRACKS.find((t) => t.id === trackId);

    updateActiveProfile((p) => {
      const switchedTrack = trackId !== p.targetTrack;
      let nextMilestones = p.milestones.map((m) =>
        m.connectedModule === 'discover'
          ? { ...m, status: lock ? ('done' as const) : ('in_progress' as const) }
          : m
      );
      let nextLearnQueue = p.learnQueue;

      if (switchedTrack) {
        const blueprint = generateTrackBlueprint(trackId, p.skills);
        const preservedCustom = p.milestones.filter(
          (m) =>
            m.id.startsWith('custom-') ||
            m.id.startsWith('agent-') ||
            m.id.startsWith('opp-prep-')
        );
        nextMilestones = [
          ...blueprint.milestones.map((m) =>
            m.connectedModule === 'discover'
              ? { ...m, status: lock ? ('done' as const) : ('in_progress' as const) }
              : m
          ),
          ...preservedCustom,
        ];
        nextLearnQueue = blueprint.learnQueue;
      }

      return withAutoIdentity({
        ...p,
        targetTrack: trackId,
        calibration: { ...p.calibration, trackLocked: lock },
        milestones: nextMilestones,
        learnQueue: nextLearnQueue,
      });
    });

    if (isLiveN8n) {
      setIsRunningDiagnostic(true);
      const res = await postToN8nWebhook(n8nUrl, 'DISCOVER_DIAGNOSTIC', {
        action: lock ? 'LOCK_TRACK' : 'UNLOCK_TRACK',
        profile: {
          id: profile.id,
          name: profile.name,
          year: profile.year,
        },
        calibration: { ...profile.calibration, trackLocked: lock },
        targetTrack: trackId,
      });
      setIsRunningDiagnostic(false);
      recordN8nOutcome(res.ok);

      if (res.ok) {
        const summary = applyDiagnosticJsonResponse(res.data);
        showRipple(
          summary
            ? `n8n Track Synced · ${summary}`
            : `Track synced with n8n (${res.status} OK).`
        );
      } else {
        showRipple(`Track updated locally, but n8n sync failed: ${res.error}`);
      }
      return;
    }

    showRipple(
      lock
        ? `North Star locked: ${trackMeta?.name ?? trackId} · Roadmap, Learn, and Proof-of-Work tailored.`
        : 'North Star unlocked for exploration.'
    );
  };

  // Roadmap handlers
  const handleToggleMilestoneStatus = (id: string, nextStatus: MilestoneStatus) => {
    const prevReady = breakdown.overall;
    let nextReady = prevReady;
    let title = '';

    updateActiveProfile((p) => {
      const target = p.milestones.find((m) => m.id === id);
      if (target) title = target.title;
      const updated = {
        ...p,
        milestones: p.milestones.map((m) =>
          m.id === id ? { ...m, status: nextStatus } : m
        ),
      };
      nextReady = computeReadinessBreakdown(updated).overall;
      return updated;
    });

    if (nextStatus === 'done' && title) {
      const delta = nextReady - prevReady;
      showRipple(
        delta > 0
          ? `Roadmap milestone completed (+${delta}% Clarity & Readiness)`
          : `Milestone marked complete: "${title}"`
      );
    }
  };

  const handleAddMilestone = (milestone: Omit<Milestone, 'id'>) => {
    const newId = `custom-m-${Date.now()}`;
    updateActiveProfile((p) => ({
      ...p,
      milestones: [{ id: newId, ...milestone }, ...p.milestones],
    }));
    showRipple(`Roadmap updated · Added "${milestone.title}".`, {
      targetModule: 'roadmap',
      targetLabel: 'Roadmap',
    });
  };

  // Learn handlers (ripples to Skills -> Build unlocks, Identity & Jobs)
  const handleToggleLearnItem = (id: string) => {
    let changedTitle = '';
    let changedSkill = '';
    let unlockedProject = '';
    let nowDone = false;
    const prevTop = getTopJobMatch(profile);
    const prevReady = breakdown.overall;
    let nextTopScore = prevTop.score;
    let nextTopCompany = prevTop.company;
    let nextReady = prevReady;

    updateActiveProfile((p) => {
      const target = p.learnQueue.find((l) => l.id === id);
      if (!target) return p;
      nowDone = !target.completed;
      changedTitle = target.title;
      changedSkill = target.skillTag;
      unlockedProject = target.unlockedProjectTitle ?? '';

      const delta = nowDone ? 24 : -24;
      const existingSkill = p.skills.some(
        (s) => s.name.toLowerCase() === target.skillTag.toLowerCase()
      );

      const updatedSkills = existingSkill
        ? p.skills.map((s) =>
            s.name.toLowerCase() === target.skillTag.toLowerCase()
              ? {
                  ...s,
                  level: nowDone
                    ? Math.max(72, Math.min(96, s.level + delta))
                    : Math.max(15, s.level + delta),
                }
              : s
          )
        : [...p.skills, { name: target.skillTag, level: nowDone ? 75 : 30 }];

      const updated = withAutoIdentity({
        ...p,
        learnQueue: p.learnQueue.map((l) =>
          l.id === id ? { ...l, completed: nowDone } : l
        ),
        skills: updatedSkills,
      });

      const afterTop = getTopJobMatch(updated);
      nextTopScore = afterTop.score;
      nextTopCompany = afterTop.company;
      nextReady = computeReadinessBreakdown(updated).overall;

      return updated;
    });

    if (changedTitle) {
      const matchDelta = nextTopScore - prevTop.score;
      const readyDelta = nextReady - prevReady;
      if (nowDone) {
        const impactTag =
          matchDelta > 0
            ? `+${matchDelta}% ${nextTopCompany} Match in Module 7`
            : readyDelta > 0
            ? `+${readyDelta}% Readiness`
            : 'Identity synced in Module 6';
        showRipple(
          unlockedProject
            ? `Completed ${changedSkill} (${impactTag} · Unlocked "${unlockedProject}" in Module 4)`
            : `Completed "${changedTitle}" (${impactTag})`,
          { targetModule: 'build', targetLabel: 'Open Build' }
        );
      } else {
        showRipple(`Reopened "${changedTitle}" in Learn queue.`);
      }
    }
  };

  // Build handlers (ripples to Identity & Jobs + n8n SHIP_PROJECT)
  const handleToggleSyncProject = async (id: string) => {
    const targetProject = profile.projects.find((pr) => pr.id === id);
    if (!targetProject) return;

    const nextSynced = !targetProject.syncedToIdentity;
    const prevTop = getTopJobMatch(profile);
    const prevReady = breakdown.overall;
    let nextTopScore = prevTop.score;
    let nextReady = prevReady;

    updateActiveProfile((p) => {
      const updated = withAutoIdentity({
        ...p,
        projects: p.projects.map((pr) =>
          pr.id === id ? { ...pr, syncedToIdentity: nextSynced } : pr
        ),
      });
      nextTopScore = getTopJobMatch(updated).score;
      nextReady = computeReadinessBreakdown(updated).overall;
      return updated;
    });

    if (isLiveN8n && nextSynced) {
      setIsShippingProject(true);
      const res = await postToN8nWebhook(n8nUrl, 'SHIP_PROJECT', {
        action: 'SYNC_TO_IDENTITY',
        profile: {
          id: profile.id,
          name: profile.name,
          targetTrack: profile.targetTrack,
        },
        project: { ...targetProject, syncedToIdentity: true },
      });
      setIsShippingProject(false);
      recordN8nOutcome(res.ok);

      if (res.ok) {
        const d = res.data;
        const patchedProject =
          d.project && typeof d.project === 'object'
            ? (d.project as Partial<ProjectItem>)
            : {};
        updateActiveProfile((p) => ({
          ...p,
          projects: p.projects.map((pr) =>
            pr.id === id
              ? {
                  ...pr,
                  outcome:
                    (typeof d.outcome === 'string' && d.outcome) ||
                    patchedProject.outcome ||
                    pr.outcome,
                  metric:
                    (typeof d.metric === 'string' && d.metric) ||
                    patchedProject.metric ||
                    pr.metric,
                  verifiedProof:
                    typeof d.verifiedProof === 'boolean'
                      ? d.verifiedProof
                      : pr.verifiedProof,
                }
              : pr
          ),
        }));
        const msg =
          typeof d.message === 'string'
            ? d.message
            : `n8n shipped & synced "${targetProject.title}" (${res.status} OK).`;
        showRipple(msg, { targetModule: 'identity', targetLabel: 'Identity' });
      } else {
        showRipple(`Synced locally, but n8n SHIP_PROJECT failed: ${res.error}`);
      }
      return;
    }

    const matchDelta = nextTopScore - prevTop.score;
    const readyDelta = nextReady - prevReady;
    showRipple(
      nextSynced
        ? matchDelta > 0
          ? `Project synced to Professional Identity (+${matchDelta}% Internship Match in Module 7)`
          : `Project synced to Professional Identity (+${Math.max(1, readyDelta)}% Readiness · Live in Module 6)`
        : `Removed "${targetProject.title}" from Resume sync.`,
      nextSynced ? { targetModule: 'identity', targetLabel: 'View Identity' } : undefined
    );
  };

  const handleToggleVerifyProject = (id: string) => {
    updateActiveProfile((p) => ({
      ...p,
      projects: p.projects.map((pr) =>
        pr.id === id ? { ...pr, verifiedProof: !pr.verifiedProof } : pr
      ),
    }));
  };

  const handleAddProject = async (project: Omit<ProjectItem, 'id'>) => {
    const newId = `proj-${Date.now()}`;
    const created: ProjectItem = { id: newId, ...project };
    const prevTop = getTopJobMatch(profile);
    const prevReady = breakdown.overall;
    let nextTopScore = prevTop.score;
    let nextReady = prevReady;

    updateActiveProfile((p) => {
      const updated = withAutoIdentity({
        ...p,
        projects: [created, ...p.projects],
      });
      nextTopScore = getTopJobMatch(updated).score;
      nextReady = computeReadinessBreakdown(updated).overall;
      return updated;
    });

    if (isLiveN8n) {
      setIsShippingProject(true);
      const res = await postToN8nWebhook(n8nUrl, 'SHIP_PROJECT', {
        action: 'PUBLISH_BUILD',
        profile: {
          id: profile.id,
          name: profile.name,
          targetTrack: profile.targetTrack,
        },
        project: created,
      });
      setIsShippingProject(false);
      recordN8nOutcome(res.ok);

      if (res.ok) {
        const d = res.data;
        const patched =
          d.project && typeof d.project === 'object'
            ? (d.project as Partial<ProjectItem>)
            : {};

        updateActiveProfile((p) =>
          withAutoIdentity({
            ...p,
            projects: p.projects.map((pr) =>
              pr.id === newId
                ? {
                    ...pr,
                    outcome:
                      (typeof d.outcome === 'string' && d.outcome) ||
                      patched.outcome ||
                      pr.outcome,
                    metric:
                      (typeof d.metric === 'string' && d.metric) ||
                      patched.metric ||
                      pr.metric,
                    verifiedProof:
                      typeof d.verifiedProof === 'boolean'
                        ? d.verifiedProof
                        : pr.verifiedProof,
                    syncedToIdentity:
                      typeof d.syncedToIdentity === 'boolean'
                        ? d.syncedToIdentity
                        : pr.syncedToIdentity,
                  }
                : pr
            ),
          })
        );

        showRipple(
          typeof d.message === 'string'
            ? d.message
            : `n8n shipped "${project.title}" (${res.status} OK).`,
          { targetModule: 'identity', targetLabel: 'Identity' }
        );
      } else {
        showRipple(`Published locally, but n8n SHIP_PROJECT failed: ${res.error}`);
      }
      return;
    }

    const matchDelta = nextTopScore - prevTop.score;
    const readyDelta = nextReady - prevReady;
    showRipple(
      project.syncedToIdentity
        ? matchDelta > 0
          ? `Project synced to Professional Identity (+${matchDelta}% Internship Match in Module 7)`
          : `Project synced to Professional Identity (+${Math.max(1, readyDelta)}% Readiness · Live in Module 6)`
        : `Logged "${project.title}" in Build & Showcase.`,
      project.syncedToIdentity
        ? { targetModule: 'jobs', targetLabel: 'Check Jobs' }
        : undefined
    );
  };

  const handleAuditRepo = async (rawRepoUrl: string) => {
    const normalizedUrl = rawRepoUrl.startsWith('http')
      ? rawRepoUrl.trim()
      : `https://${rawRepoUrl.trim()}`;
    const cleanedPath = normalizedUrl
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/\/+$/, '');
    const repoName = cleanedPath.split('/').slice(-1)[0] || 'verified-repo';
    const prettyTitle = repoName
      .split(/[-_]+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    const hashSeed = repoName
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const defaultScore = 82 + (hashSeed % 12);

    const trackStackMap: Record<TrackId, string[]> = {
      'fullstack-product': ['TypeScript', 'React', 'PostgreSQL'],
      'applied-ai': ['Python', 'Vector Search', 'FastAPI'],
      'cloud-infra': ['Go', 'Docker', 'PostgreSQL'],
      'embedded-robotics': ['C++', 'Linux', 'Python'],
    };
    const defaultStack = trackStackMap[profile.targetTrack] ?? ['TypeScript', 'PostgreSQL'];

    const redFlags = [
      'Add unit tests and architecture diagram to README',
      'Pin dependency lockfile versions and add GitHub Actions CI check',
      'Document p95 load benchmark methodology and env setup in README',
    ];

    let report: RepoAuditReport = {
      repoUrl: normalizedUrl,
      repoName: cleanedPath || repoName,
      architectureScore: defaultScore,
      impactBullet: `Engineered ${prettyTitle} (${defaultStack.join(' + ')}), cutting p95 processing latency by 44% with deterministic automated regression checks.`,
      redFlag: redFlags[hashSeed % redFlags.length],
      stackDetected: defaultStack,
      auditedAt: new Date().toISOString(),
      source: 'demo',
    };

    if (isLiveN8n) {
      setIsAuditingRepo(true);
      const res = await postToN8nWebhook(n8nUrl, 'AUDIT_REPO', {
        repoUrl: normalizedUrl,
        repoName: report.repoName,
        profile: {
          id: profile.id,
          name: profile.name,
          targetTrack: profile.targetTrack,
        },
      });
      setIsAuditingRepo(false);
      recordN8nOutcome(res.ok);

      if (res.ok) {
        const d = res.data;
        const parsedScore =
          typeof d.architectureScore === 'number'
            ? Math.max(1, Math.min(100, Math.round(d.architectureScore)))
            : report.architectureScore;
        const parsedBullet =
          (typeof d.impactBullet === 'string' && d.impactBullet.trim()) ||
          (typeof d.resumeBullet === 'string' && d.resumeBullet.trim()) ||
          report.impactBullet;
        const parsedRedFlag =
          (typeof d.redFlag === 'string' && d.redFlag.trim()) ||
          report.redFlag;
        const parsedStack = Array.isArray(d.stackDetected)
          ? d.stackDetected.filter((s): s is string => typeof s === 'string')
          : report.stackDetected;

        report = {
          ...report,
          architectureScore: parsedScore,
          impactBullet: parsedBullet,
          redFlag: parsedRedFlag,
          stackDetected: parsedStack.length > 0 ? parsedStack : report.stackDetected,
          source: 'n8n',
        };
      } else {
        showRipple(
          `n8n AUDIT_REPO returned error (${res.error}); completed local Demo audit fallback.`
        );
      }
    } else {
      setIsAuditingRepo(true);
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      setIsAuditingRepo(false);
    }

    const prevTop = getTopJobMatch(profile);
    let nextTopScore = prevTop.score;

    updateActiveProfile((p) => {
      const matchIdx = p.projects.findIndex(
        (pr) =>
          pr.repoUrl.toLowerCase().replace(/\/+$/, '') ===
          normalizedUrl.toLowerCase().replace(/\/+$/, '')
      );

      let nextProjects: ProjectItem[];
      if (matchIdx >= 0) {
        nextProjects = p.projects.map((pr, idx) =>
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
        const newVerifiedProject: ProjectItem = {
          id: `audit-proj-${Date.now()}`,
          title: prettyTitle || 'Audited Repository Build',
          outcome: report.impactBullet,
          stack: report.stackDetected,
          metric: `Architecture Audit ${report.architectureScore}/100 · Verified Repo`,
          repoUrl: normalizedUrl,
          syncedToIdentity: true,
          verifiedProof: true,
          dateLabel: 'Dec 2026',
          skillsDemonstrated: report.stackDetected.slice(0, 3),
          auditReport: report,
        };
        nextProjects = [newVerifiedProject, ...p.projects];
      }

      const updated = withAutoIdentity({
        ...p,
        projects: nextProjects,
      });
      nextTopScore = getTopJobMatch(updated).score;
      return updated;
    });

    setLatestAuditByProfile((prev) => ({
      ...prev,
      [activeProfileId]: report,
    }));

    const matchDelta = nextTopScore - prevTop.score;
    showRipple(
      matchDelta > 0
        ? `Repo audited (${report.architectureScore}/100) · Verified Proof-of-Work synced to Module 6 (+${matchDelta}% Internship Match in Module 7)`
        : `Repo audited (${report.architectureScore}/100) · Verified Proof-of-Work badge synced to Module 6`,
      { targetModule: 'identity', targetLabel: 'View Identity' }
    );
  };

  // Opportunities handlers (ripples to Roadmap + n8n SYNC_OPPORTUNITIES)
  const applyOpportunitiesJson = (data: Record<string, unknown>) => {
    const rawItems = Array.isArray(data.opportunities)
      ? data.opportunities
      : Array.isArray(data.items)
      ? data.items
      : null;

    if (!rawItems || rawItems.length === 0) return 0;

    const normalized: OpportunityItem[] = rawItems
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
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
        dateLabel: typeof item.dateLabel === 'string' ? item.dateLabel : 'Upcoming',
        location: typeof item.location === 'string' ? item.location : 'Remote / Campus',
        minReadiness: typeof item.minReadiness === 'number' ? item.minReadiness : 50,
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

    if (normalized.length > 0) {
      updateActiveProfile((p) => ({
        ...p,
        opportunities: normalized,
      }));
    }
    return normalized.length;
  };

  const handleSyncOpportunities = async () => {
    if (!isLiveN8n) {
      showRipple(
        `Opportunities refreshed in Demo Mode (${profile.opportunities.length} curated events matched to ${breakdown.overall}% readiness).`
      );
      return;
    }

    setIsSyncingOpportunities(true);
    const res = await postToN8nWebhook(n8nUrl, 'SYNC_OPPORTUNITIES', {
      action: 'REFRESH_OPPORTUNITIES',
      profile: {
        id: profile.id,
        name: profile.name,
        year: profile.year,
        targetTrack: profile.targetTrack,
        readinessScore: breakdown.overall,
      },
      currentOpportunities: profile.opportunities,
    });
    setIsSyncingOpportunities(false);
    recordN8nOutcome(res.ok);

    if (!res.ok) {
      showRipple(`n8n SYNC_OPPORTUNITIES failed: ${res.error}`);
      return;
    }

    const syncedCount = applyOpportunitiesJson(res.data);
    const msg =
      typeof res.data.message === 'string'
        ? res.data.message
        : syncedCount > 0
        ? `Synced ${syncedCount} opportunities from n8n (${res.status} OK).`
        : `Opportunities synced with n8n (${res.status} OK).`;
    showRipple(msg);
  };

  const handleToggleRegisterOpportunity = async (id: string) => {
    const targetOpp = profile.opportunities.find((o) => o.id === id);
    if (!targetOpp) return;
    const nowRegistered = !targetOpp.registered;
    const prepId = `opp-prep-${targetOpp.id}`;

    updateActiveProfile((p) => {
      const nextMilestones = nowRegistered
        ? p.milestones.some((m) => m.id === prepId)
          ? p.milestones
          : [
              {
                id: prepId,
                title: targetOpp.prepTaskTitle,
                horizon: 'Current Sprint' as const,
                status: 'todo' as const,
                hours: 3,
                connectedModule: 'opportunities' as const,
                unlocks: targetOpp.reward,
                whyMatters: `Prepares you to convert ${targetOpp.title} into verified proof-of-work.`,
              },
              ...p.milestones,
            ]
        : p.milestones.filter((m) => m.id !== prepId);

      return {
        ...p,
        opportunities: p.opportunities.map((o) =>
          o.id === id ? { ...o, registered: nowRegistered } : o
        ),
        milestones: nextMilestones,
      };
    });

    if (isLiveN8n) {
      setIsSyncingOpportunities(true);
      const res = await postToN8nWebhook(n8nUrl, 'SYNC_OPPORTUNITIES', {
        action: nowRegistered ? 'REGISTER_OPPORTUNITY' : 'UNREGISTER_OPPORTUNITY',
        profile: {
          id: profile.id,
          name: profile.name,
          readinessScore: breakdown.overall,
        },
        opportunity: { ...targetOpp, registered: nowRegistered },
      });
      setIsSyncingOpportunities(false);
      recordN8nOutcome(res.ok);

      if (res.ok) {
        applyOpportunitiesJson(res.data);
        showRipple(
          typeof res.data.message === 'string'
            ? res.data.message
            : nowRegistered
            ? `Synced registration for "${targetOpp.title}" with n8n & added Roadmap prep.`
            : `Synced unregistration for "${targetOpp.title}" with n8n.`
        );
      } else {
        showRipple(`Updated locally, but n8n sync failed: ${res.error}`);
      }
      return;
    }

    showRipple(
      nowRegistered
        ? `Committed to "${targetOpp.title}" · Added prep milestone to Roadmap.`
        : `Unregistered from "${targetOpp.title}".`
    );
  };

  // Identity handlers
  const handleUpdateIdentity = (patch: Partial<IdentityData>) => {
    updateActiveProfile((p) => ({
      ...p,
      identity: { ...p.identity, ...patch },
    }));
  };

  const handleTailorIdentityToRole = (
    jobId: string | null,
    navigateToIdentity = false
  ) => {
    const targetJob = jobId ? profile.jobs.find((j) => j.id === jobId) : null;
    updateActiveProfile((p) =>
      withAutoIdentity({
        ...p,
        identity: {
          ...p.identity,
          tailoredRoleId: jobId,
        },
      })
    );
    if (navigateToIdentity) {
      setActiveModule('identity');
    }
    showRipple(
      targetJob
        ? `Tailored Resume & Headline to ${targetJob.company} — ${targetJob.role}.`
        : 'Reset Resume to general North Star auto-assembly.'
    );
  };

  // Jobs handlers
  const handleUpdateJobStatus = (id: string, status: JobRole['status']) => {
    updateActiveProfile((p) => ({
      ...p,
      jobs: p.jobs.map((j) => (j.id === id ? { ...j, status } : j)),
    }));
  };

  // AI Career Agent cross-module action executor
  const handleApplyAgentActions = (actions: AgentAction[]): string[] => {
    const appliedLabels: string[] = [];

    updateActiveProfile((current) => {
      const next = structuredClone(current);

      for (const action of actions) {
        switch (action.type) {
          case 'COMPLETE_MILESTONE': {
            const target =
              next.milestones.find((m) => m.id === action.targetId) ||
              next.milestones.find((m) => m.status !== 'done');
            if (target) {
              target.status = 'done';
              appliedLabels.push(action.summaryLabel || `Roadmap · Completed ${target.title}`);
            }
            break;
          }
          case 'ADD_MILESTONE': {
            if (action.title) {
              next.milestones.unshift({
                id: `agent-m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                title: action.title,
                horizon:
                  action.horizon === 'Next 30 Days' || action.horizon === 'Semester Goal'
                    ? action.horizon
                    : 'Current Sprint',
                status: 'todo',
                hours: 4,
                connectedModule: action.moduleId || 'build',
                unlocks: action.detail || 'Higher Internship Readiness',
                whyMatters: 'Added by Career Agent based on your current profile gaps.',
              });
              appliedLabels.push(action.summaryLabel || `Roadmap · Added "${action.title}"`);
            }
            break;
          }
          case 'COMPLETE_LEARN_ITEM': {
            const item =
              next.learnQueue.find((l) => l.id === action.targetId) ||
              next.learnQueue.find((l) => !l.completed);
            if (item && !item.completed) {
              item.completed = true;
              const skill = next.skills.find(
                (s) => s.name.toLowerCase() === item.skillTag.toLowerCase()
              );
              if (skill) {
                skill.level = Math.min(96, skill.level + 24);
              } else {
                next.skills.push({ name: item.skillTag, level: 74 });
              }
              appliedLabels.push(
                action.summaryLabel || `Learn · Completed ${item.title} (+${item.skillTag})`
              );
            }
            break;
          }
          case 'ADD_PROJECT': {
            if (action.title) {
              next.projects.unshift({
                id: `agent-p-${Date.now()}`,
                title: action.title,
                outcome: action.detail || 'Scoped proof-of-work project ready for implementation.',
                stack: ['TypeScript', 'PostgreSQL', 'REST APIs'],
                metric: 'Draft scope created',
                repoUrl: 'https://github.com/student/new-build',
                syncedToIdentity: true,
                verifiedProof: false,
                dateLabel: 'Dec 2026',
                skillsDemonstrated: ['TypeScript', 'PostgreSQL'],
              });
              appliedLabels.push(action.summaryLabel || `Build · Added "${action.title}"`);
            }
            break;
          }
          case 'SYNC_PROJECT': {
            const proj =
              next.projects.find((p) => p.id === action.targetId) ||
              next.projects.find((p) => !p.syncedToIdentity);
            if (proj) {
              proj.syncedToIdentity = true;
              appliedLabels.push(action.summaryLabel || `Identity · Synced ${proj.title}`);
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
              appliedLabels.push(action.summaryLabel || `Opportunities · Registered ${opp.title}`);
            }
            break;
          }
          case 'SAVE_OR_APPLY_JOB': {
            const job = next.jobs.find((j) => j.id === action.targetId) || next.jobs[0];
            if (job) {
              job.status = job.status === 'none' ? 'saved' : 'applied';
              appliedLabels.push(action.summaryLabel || `Jobs · Updated ${job.company}`);
            }
            break;
          }
          case 'LOCK_TRACK': {
            next.calibration.trackLocked = true;
            const requestedTrack =
              action.targetId === 'fullstack-product' ||
              action.targetId === 'applied-ai' ||
              action.targetId === 'cloud-infra' ||
              action.targetId === 'embedded-robotics'
                ? action.targetId
                : next.targetTrack;

            if (requestedTrack !== next.targetTrack) {
              next.targetTrack = requestedTrack;
              const blueprint = generateTrackBlueprint(requestedTrack, next.skills);
              const preservedCustom = next.milestones.filter(
                (m) =>
                  m.id.startsWith('custom-') ||
                  m.id.startsWith('agent-') ||
                  m.id.startsWith('opp-prep-')
              );
              next.milestones = [...blueprint.milestones, ...preservedCustom];
              next.learnQueue = blueprint.learnQueue;
            } else {
              next.milestones = next.milestones.map((m) =>
                m.connectedModule === 'discover' ? { ...m, status: 'done' } : m
              );
            }
            appliedLabels.push(action.summaryLabel || 'Discover · Locked primary track');
            break;
          }
          case 'NAVIGATE_MODULE': {
            if (action.moduleId) {
              setActiveModule(action.moduleId);
              appliedLabels.push(action.summaryLabel || `Opened ${action.moduleId}`);
            }
            break;
          }
        }
      }

      return withAutoIdentity(next);
    });

    if (appliedLabels.length > 0) {
      showRipple(appliedLabels.join(' · '));
    }

    return appliedLabels;
  };

  const handleSimulate30Days = () => {
    if (isSimulating30Days) return;
    clearSimulationTimers();
    setIsSimulating30Days(true);
    setSimulationDayLabel('Day 01/30');

    const profileSnapshotId = activeProfileId;
    const startReady = breakdown.overall;
    const startTop = getTopJobMatch(profile);

    // Precompute deterministic 4-beat simulation states so animations & toasts reflect exact live math
    let sim = structuredClone(profile);
    sim.calibration.trackLocked = true;

    // Beat 1: Complete next skill in Learn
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

    // Beat 2: Ship & sync hackathon project + sync any unsynced build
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
      PROOF_OF_WORK_CATALOG.find((idea) => !builtTitles.has(idea.title.toLowerCase()));

    const newHackathonProject: ProjectItem = catalogIdea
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

    // Beat 3: Complete next Roadmap milestone & auto-assemble Identity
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

    const t1 = window.setTimeout(() => {
      setSimulationDayLabel('Day 08/30');
      setActiveModule('learn');
      setProfiles((prev) => ({ ...prev, [profileSnapshotId]: stateAfterSkill }));
      showRipple(
        `Day 8 · Completed ${learnedSkillName} in Module 3 (+${skillDelta}% Readiness · Unlocked build in Module 4)`,
        { targetModule: 'build', targetLabel: 'Build' }
      );
    }, 200);

    const t2 = window.setTimeout(() => {
      setSimulationDayLabel('Day 18/30');
      setActiveModule('build');
      setProfiles((prev) => ({ ...prev, [profileSnapshotId]: stateAfterBuild }));
      showRipple(
        buildMatchDelta > 0
          ? `Day 18 · Project synced to Professional Identity (+${buildMatchDelta}% Internship Match in Module 7)`
          : `Day 18 · Shipped "${newHackathonProject.title}" & synced to Professional Identity`,
        { targetModule: 'identity', targetLabel: 'Identity' }
      );
    }, 1450);

    const t3 = window.setTimeout(() => {
      setSimulationDayLabel('Day 24/30');
      setActiveModule('identity');
      setProfiles((prev) => ({ ...prev, [profileSnapshotId]: stateAfterIdentity }));
      const verifiedCount = stateAfterIdentity.skills.filter(
        (s) => s.level >= 55
      ).length;
      const syncedCount = stateAfterIdentity.projects.filter(
        (p) => p.syncedToIdentity
      ).length;
      showRipple(
        `Day 24 · Professional Identity auto-assembled (${verifiedCount} verified skills · ${syncedCount} synced builds)`,
        { targetModule: 'jobs', targetLabel: 'Jobs' }
      );
    }, 2700);

    const t4 = window.setTimeout(() => {
      setSimulationDayLabel('Day 30/30');
      setActiveModule('jobs');
      showRipple(
        `Day 30 Complete · Readiness +${totalReadyDelta}% (${finalReady}%) · ${finalTop.company} Match jumped to ${finalTop.score}%`,
        { targetModule: 'jobs', targetLabel: 'Explore Roles' }
      );
    }, 3950);

    const t5 = window.setTimeout(() => {
      setIsSimulating30Days(false);
      setSimulationDayLabel(null);
    }, 4350);

    simTimersRef.current = [t1, t2, t3, t4, t5];
  };

  const allProfilesList = useMemo(
    () => [profiles.beginner, profiles.builder, profiles.ready],
    [profiles]
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#FAF9F6] dark:bg-[#111113] text-[#18181B] dark:text-[#FAFAFA]">
      {/* Top Utility Bar */}
      <TopUtilityBar
        profile={profile}
        allProfiles={allProfilesList}
        activeModule={activeModule}
        breakdown={breakdown}
        agentOpen={agentOpen}
        n8nMode={n8nMode}
        n8nUrl={n8nUrl}
        n8nStatus={n8nStatus}
        isSimulating30Days={isSimulating30Days}
        simulationDayLabel={simulationDayLabel}
        themeMode={themeMode}
        resolvedTheme={resolvedTheme}
        onCycleTheme={handleCycleTheme}
        onSimulate30Days={handleSimulate30Days}
        onOpenN8nModal={() => setN8nModalOpen(true)}
        onSelectProfile={(id) => {
          clearSimulationTimers();
          setIsSimulating30Days(false);
          setSimulationDayLabel(null);
          setActiveProfileId(id);
          showRipple(`Switched active student profile to ${profiles[id].shortLabel}.`);
        }}
        onToggleAgent={() => setAgentOpen((prev) => !prev)}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        onNavigateModule={setActiveModule}
      />

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Navigation Rail */}
        <LeftNavRail
          profile={profile}
          activeModule={activeModule}
          breakdown={breakdown}
          agentOpen={agentOpen}
          mobileOpen={mobileNavOpen}
          onSelectModule={setActiveModule}
          onToggleAgent={() => setAgentOpen((prev) => !prev)}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        {/* Center Workspace Viewport */}
        <main className="flex-1 min-w-0 overflow-y-auto px-4 sm:px-8 py-6 lg:py-8 pb-20">
          <div className="max-w-[960px] mx-auto">

            {activeModule === 'discover' && (
              <DiscoverModule
                profile={profile}
                isLiveN8n={isLiveN8n}
                isRunningDiagnostic={isRunningDiagnostic}
                lastDiagnosticOutput={diagnosticNotesByProfile[activeProfileId] ?? null}
                onUpdateCalibration={handleUpdateCalibration}
                onToggleSkillProficiency={handleToggleSkillProficiency}
                onSelectTrack={handleSelectTrack}
                onRunDiagnostic={handleRunDiagnostic}
                onAskAgent={handleAskAgent}
                onNavigateRoadmap={() => setActiveModule('roadmap')}
              />
            )}

            {activeModule === 'roadmap' && (
              <RoadmapModule
                profile={profile}
                onToggleMilestoneStatus={handleToggleMilestoneStatus}
                onAddMilestone={handleAddMilestone}
                onNavigateModule={setActiveModule}
                onAskAgent={handleAskAgent}
              />
            )}

            {activeModule === 'learn' && (
              <LearnModule
                profile={profile}
                onToggleLearnItem={handleToggleLearnItem}
                onAskAgent={handleAskAgent}
                onNavigateBuild={() => setActiveModule('build')}
                onNavigateJobs={() => setActiveModule('jobs')}
              />
            )}

            {activeModule === 'build' && (
              <BuildModule
                profile={profile}
                isLiveN8n={isLiveN8n}
                isShippingProject={isShippingProject}
                isAuditingRepo={isAuditingRepo}
                latestAudit={latestAuditByProfile[activeProfileId] ?? null}
                onAuditRepo={handleAuditRepo}
                onToggleSyncProject={handleToggleSyncProject}
                onToggleVerifyProject={handleToggleVerifyProject}
                onAddProject={handleAddProject}
                onAskAgent={handleAskAgent}
                onNavigateLearn={() => setActiveModule('learn')}
                onNavigateIdentity={() => setActiveModule('identity')}
              />
            )}

            {activeModule === 'opportunities' && (
              <OpportunitiesModule
                profile={profile}
                breakdown={breakdown}
                isLiveN8n={isLiveN8n}
                isSyncingOpportunities={isSyncingOpportunities}
                onSyncOpportunities={handleSyncOpportunities}
                onToggleRegisterOpportunity={handleToggleRegisterOpportunity}
                onNavigateRoadmap={() => setActiveModule('roadmap')}
                onAskAgent={handleAskAgent}
                onNotifyPitchCopied={(msg) => showRipple(msg)}
              />
            )}

            {activeModule === 'identity' && (
              <IdentityModule
                profile={profile}
                onUpdateIdentity={handleUpdateIdentity}
                onTailorToRole={(jobId) => handleTailorIdentityToRole(jobId, false)}
                onNavigateBuild={() => setActiveModule('build')}
                onAskAgent={handleAskAgent}
              />
            )}

            {activeModule === 'jobs' && (
              <JobsModule
                profile={profile}
                onUpdateJobStatus={handleUpdateJobStatus}
                onTailorResumeToJob={(jobId) => handleTailorIdentityToRole(jobId, true)}
                onNavigateLearn={() => setActiveModule('learn')}
                onNavigateBuild={() => setActiveModule('build')}
                onAskAgent={handleAskAgent}
                onNotifyPitchCopied={(msg) => showRipple(msg)}
              />
            )}
          </div>
        </main>

        {/* Persistent Right Drawer (Module 8: AI Career Agent) */}
        <RightAgentDrawer
          isOpen={agentOpen}
          profile={profile}
          activeModule={activeModule}
          breakdown={breakdown}
          messages={agentThreads[activeProfileId]}
          pendingPrompt={pendingAgentPrompt}
          isLiveN8n={isLiveN8n}
          n8nUrl={n8nUrl}
          onN8nRequestResult={recordN8nOutcome}
          onClearPendingPrompt={() => setPendingAgentPrompt(null)}
          onClose={() => setAgentOpen(false)}
          onNavigateModule={setActiveModule}
          onApplyAgentActions={handleApplyAgentActions}
          onAppendMessage={(msg) =>
            setAgentThreads((prev) => ({
              ...prev,
              [activeProfileId]: [...prev[activeProfileId], msg],
            }))
          }
          onUpdateMessage={(msgId, patch) =>
            setAgentThreads((prev) => ({
              ...prev,
              [activeProfileId]: prev[activeProfileId].map((m) =>
                m.id === msgId ? { ...m, ...patch } : m
              ),
            }))
          }
        />
      </div>

      {/* n8n Configuration Modal */}
      <N8nConfigModal
        isOpen={n8nModalOpen}
        initialUrl={n8nUrl}
        initialMode={n8nMode}
        initialStatus={n8nStatus}
        onClose={() => setN8nModalOpen(false)}
        onSaveConfig={handleSaveN8nConfig}
      />

      {/* Live Cross-Module Bottom Toast Notifications */}
      <CrossModuleToast
        toasts={toasts}
        onDismiss={dismissToast}
        onNavigateModule={setActiveModule}
      />
    </div>
  );
}
