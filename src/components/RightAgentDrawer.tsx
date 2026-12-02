import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowRight,
  Send,
  X,
  CornerDownRight,
  Loader2,
  AlertCircle,
  Sparkles,
  Check,
  ListChecks,
} from 'lucide-react';
import {
  AgentAction,
  AgentMessage,
  ModuleId,
  StudentProfileState,
} from '../types/career';
import {
  CAREER_TRACKS,
  ReadinessBreakdown,
  computeJobMatchScore,
  getNextBestAction,
} from '../utils/readiness';
import { postToN8nWebhook } from '../utils/n8n';

interface RightAgentDrawerProps {
  isOpen: boolean;
  profile: StudentProfileState;
  activeModule: ModuleId;
  breakdown: ReadinessBreakdown;
  messages: AgentMessage[];
  pendingPrompt: string | null;
  isLiveN8n: boolean;
  n8nUrl: string;
  onN8nRequestResult: (ok: boolean) => void;
  onClearPendingPrompt: () => void;
  onClose: () => void;
  onNavigateModule: (id: ModuleId) => void;
  onApplyAgentActions: (actions: AgentAction[]) => string[];
  onAppendMessage: (msg: AgentMessage) => void;
  onUpdateMessage: (id: string, patch: Partial<AgentMessage>) => void;
}

const WEEKEND_CHIP = 'What should I do this weekend to get internship-ready?';

const CONTEXT_CHIPS: Record<ModuleId, string[]> = {
  discover: [
    WEEKEND_CHIP,
    'Recommend and lock my best-fit track',
    'What skill gap matters most right now?',
  ],
  roadmap: [
    WEEKEND_CHIP,
    'Add a 4-hour weekend proof-of-work milestone',
    'Complete my current sprint item and update readiness',
  ],
  learn: [
    WEEKEND_CHIP,
    'Which skill in my queue unlocks the most jobs?',
    'Mark my top incomplete learn module done',
  ],
  build: [
    WEEKEND_CHIP,
    'Sync my unsynced project to my Resume',
    'Add a new backend API project to my showcase',
  ],
  opportunities: [
    WEEKEND_CHIP,
    'Register me for the top hackathon and add prep',
    'Which opportunity fits my current Roadmap phase?',
  ],
  identity: [
    WEEKEND_CHIP,
    'Critique my resume headline for recruiters',
    'Check if any built projects are missing from Identity',
  ],
  jobs: [
    WEEKEND_CHIP,
    'How do I close the skill gap on my top match?',
    'Save or apply to my highest-match internship',
  ],
};

function buildStateAwareFallbackPlan(
  prompt: string,
  profile: StudentProfileState,
  breakdown: ReadinessBreakdown
): {
  planTitle: string;
  reply: string;
  whyItMatters: string;
  actions: AgentAction[];
  suggestedChips: string[];
} {
  const track =
    CAREER_TRACKS.find((t) => t.id === profile.targetTrack) ?? CAREER_TRACKS[0];
  const unsynced = profile.projects.find((p) => !p.syncedToIdentity);
  const nextLearn = profile.learnQueue.find((l) => !l.completed);
  const topJobEntry = [...profile.jobs]
    .map((j) => ({ job: j, match: computeJobMatchScore(profile, j) }))
    .sort((a, b) => b.match.score - a.match.score)[0];

  const actions: AgentAction[] = [];

  if (!profile.calibration.trackLocked) {
    actions.push({
      type: 'LOCK_TRACK',
      targetId: profile.targetTrack,
      summaryLabel: `Discover · Lock ${track.roleTitle} as North Star`,
    });
  }

  if (unsynced) {
    actions.push({
      type: 'SYNC_PROJECT',
      targetId: unsynced.id,
      summaryLabel: `Identity · Sync "${unsynced.title}" to Resume`,
    });
  }

  if (nextLearn) {
    actions.push({
      type: 'ADD_MILESTONE',
      title: `Weekend Sprint: Finish ${nextLearn.skillTag} & ship ${nextLearn.unlockedProjectTitle ?? 'mini-build'}`,
      horizon: 'Current Sprint',
      moduleId: 'learn',
      detail: `Closes ${nextLearn.skillTag} gap for ${topJobEntry?.job.company ?? track.roleTitle}`,
      summaryLabel: `Roadmap · Add weekend ${nextLearn.skillTag} sprint`,
    });
  } else if (topJobEntry) {
    actions.push({
      type: 'ADD_MILESTONE',
      title: `Ship quantified benchmark build for ${topJobEntry.job.company}`,
      horizon: 'Current Sprint',
      moduleId: 'build',
      detail: `Boosts ${topJobEntry.job.company} readiness toward ${topJobEntry.match.projectedScore}%`,
      summaryLabel: `Roadmap · Add ${topJobEntry.job.company} proof sprint`,
    });
  }

  if (actions.length === 0 && topJobEntry) {
    actions.push({
      type: 'SAVE_OR_APPLY_JOB',
      targetId: topJobEntry.job.id,
      summaryLabel: `Jobs · Track ${topJobEntry.job.company} (${topJobEntry.match.score}% match)`,
    });
  }

  const verifiedCount = profile.skills.filter((s) => s.level >= 55).length;
  const targetCompany = topJobEntry?.job.company ?? 'your top target role';
  const gapSkill = nextLearn?.skillTag ?? topJobEntry?.match.missingSkills[0] ?? track.coreSkills[0];

  return {
    planTitle: 'State-Aware Weekend Fallback Plan',
    reply: `Gemini response lagged, so CareerOS generated an offline state-aware plan from your ${track.name} profile (${breakdown.overall}% ready, ${verifiedCount} verified skills, ${profile.projects.length} builds). Focus this weekend on ${unsynced ? `syncing "${unsynced.title}" to your resume and ` : ''}closing ${gapSkill} to lift your ${targetCompany} readiness.`,
    whyItMatters: `Closing ${gapSkill} and syncing built proof immediately raises your Module 6 resume strength and Module 7 internship match.`,
    actions,
    suggestedChips: [
      'Explain why this weekend sprint is highest ROI',
      `Tailor my pitch for ${targetCompany}`,
    ],
  };
}

export const RightAgentDrawer: React.FC<RightAgentDrawerProps> = ({
  isOpen,
  profile,
  activeModule,
  breakdown,
  messages,
  pendingPrompt,
  isLiveN8n,
  n8nUrl,
  onN8nRequestResult,
  onClearPendingPrompt,
  onClose,
  onNavigateModule,
  onApplyAgentActions,
  onAppendMessage,
  onUpdateMessage,
}) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const nextBest = getNextBestAction(profile, activeModule);
  const contextChips = CONTEXT_CHIPS[activeModule];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleApplyMessagePlan = (msg: AgentMessage) => {
    if (!msg.pendingActions || msg.pendingActions.length === 0) return;
    const appliedLabels = onApplyAgentActions(msg.pendingActions);
    onUpdateMessage(msg.id, {
      appliedActions: appliedLabels,
      pendingActions: [],
    });
  };

  const sendToAgent = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: AgentMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    onAppendMessage(userMsg);
    setInput('');
    setIsLoading(true);

    const trackMeta =
      CAREER_TRACKS.find((t) => t.id === profile.targetTrack) ?? CAREER_TRACKS[0];

    const snapshot = {
      name: profile.name,
      label: profile.shortLabel,
      year: profile.year,
      major: profile.major,
      targetTrack: `${trackMeta.name} (${profile.targetTrack})`,
      trackLocked: profile.calibration.trackLocked,
      readinessScore: breakdown.overall,
      completedSkills: profile.skills
        .filter((s) => s.level >= 55)
        .map((s) => ({ name: s.name, level: s.level })),
      builtProjects: profile.projects.map((p) => ({
        id: p.id,
        title: p.title,
        stack: p.stack,
        metric: p.metric,
        syncedToIdentity: p.syncedToIdentity,
      })),
      pendingMilestones: profile.milestones
        .filter((m) => m.status !== 'done')
        .map((m) => ({ id: m.id, title: m.title, horizon: m.horizon, unlocks: m.unlocks })),
      incompleteSkills: profile.learnQueue
        .filter((l) => !l.completed)
        .map((l) => ({
          id: l.id,
          title: l.title,
          skillTag: l.skillTag,
          durationHours: l.durationHours,
          unlockedProjectTitle: l.unlockedProjectTitle,
        })),
      unsyncedProjects: profile.projects
        .filter((p) => !p.syncedToIdentity)
        .map((p) => ({ id: p.id, title: p.title })),
      upcomingOpportunities: profile.opportunities.map((o) => ({
        id: o.id,
        title: o.title,
        category: o.category,
        roadmapPhase: o.roadmapPhase,
        registered: o.registered,
      })),
      topJobs: profile.jobs.map((j) => {
        const match = computeJobMatchScore(profile, j);
        return {
          id: j.id,
          company: j.company,
          role: j.role,
          matchScore: match.score,
          missingSkills: match.missingSkills,
          gapHeadline: match.gapHeadline,
        };
      }),
    };

    const history = messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-4)
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        text: m.text,
      }));

    try {
      if (isLiveN8n && n8nUrl.trim()) {
        const n8nRes = await postToN8nWebhook(n8nUrl, 'AGENT_CHAT', {
          message: trimmed,
          activeModule,
          studentSnapshot: snapshot,
          history,
        });

        onN8nRequestResult(n8nRes.ok);

        if (!n8nRes.ok) {
          throw new Error(
            n8nRes.error || `n8n webhook returned ${n8nRes.status} ${n8nRes.statusText}`
          );
        }

        const payload = n8nRes.data;
        const replyText =
          (typeof payload.reply === 'string' && payload.reply) ||
          (typeof payload.output === 'string' && payload.output) ||
          (typeof payload.response === 'string' && payload.response) ||
          (typeof payload.text === 'string' && payload.text) ||
          (typeof payload.message === 'string' && payload.message) ||
          JSON.stringify(payload);

        const actions: AgentAction[] = Array.isArray(payload.actions)
          ? (payload.actions as AgentAction[])
          : [];

        const assistantMsg: AgentMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          planTitle:
            typeof payload.planTitle === 'string'
              ? payload.planTitle
              : 'n8n Execution Plan',
          text: replyText,
          whyItMatters:
            typeof payload.whyItMatters === 'string' ? payload.whyItMatters : undefined,
          pendingActions: actions,
          suggestedChips: Array.isArray(payload.suggestedChips)
            ? (payload.suggestedChips as string[])
            : [],
          modelLabel: 'Live n8n',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        onAppendMessage(assistantMsg);
        return;
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 9500);

      let res: Response;
      try {
        res = await fetch('/api/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: trimmed,
            activeModule,
            studentSnapshot: snapshot,
            history,
          }),
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

      const data = await res.json();

      // If the API call lagged (504 timeout or server busy 502/503 transient lag), provide the reliable fallback plan
      if (res.status === 504 || data?.timedOut) {
        const fb = buildStateAwareFallbackPlan(trimmed, profile, breakdown);
        onAppendMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          planTitle: fb.planTitle,
          text: fb.reply,
          whyItMatters: fb.whyItMatters,
          pendingActions: fb.actions,
          suggestedChips: fb.suggestedChips,
          isFallback: true,
          modelLabel: 'Timeout Fallback',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        return;
      }

      if (!res.ok) {
        throw new Error(data?.error || `Agent request failed (${res.status})`);
      }

      const actions: AgentAction[] = Array.isArray(data.actions) ? data.actions : [];

      const assistantMsg: AgentMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        planTitle: data.planTitle || 'Structured Execution Plan',
        text: data.reply || 'Generated a tailored action plan from your current state.',
        whyItMatters: data.whyItMatters,
        pendingActions: actions,
        suggestedChips: Array.isArray(data.suggestedChips) ? data.suggestedChips : [],
        modelLabel: data.model || 'gemini-2.5-flash',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onAppendMessage(assistantMsg);
    } catch (err: unknown) {
      const isAbortTimeout =
        err instanceof DOMException && err.name === 'AbortError';
      if (isAbortTimeout) {
        const fb = buildStateAwareFallbackPlan(trimmed, profile, breakdown);
        onAppendMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          planTitle: fb.planTitle,
          text: fb.reply,
          whyItMatters: fb.whyItMatters,
          pendingActions: fb.actions,
          suggestedChips: fb.suggestedChips,
          isFallback: true,
          modelLabel: 'Timeout Fallback',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        return;
      }

      const msg = err instanceof Error ? err.message : 'Unable to reach AI Career Agent.';
      onAppendMessage({
        id: `e-${Date.now()}`,
        role: 'error',
        text: msg,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt && isOpen) {
      const p = pendingPrompt;
      onClearPendingPrompt();
      void sendToAgent(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt, isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 w-full sm:w-[368px] xl:static xl:w-[368px] bg-[#FFFFFF] dark:bg-[#18181B] border-l border-[#E4E4E7] dark:border-[#27272A] flex flex-col h-full shrink-0"
      aria-label="AI Career Agent Drawer"
    >
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between gap-3 shrink-0 bg-[#FAF9F6] dark:bg-[#111113]">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B] shrink-0" />
            <h2 className="font-display text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA] truncate">
              08. Career Agent
            </h2>
          </div>
          <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate mt-0.5">
            {isLiveN8n ? 'Live n8n Webhook' : 'Gemini 2.5 Flash'} · {profile.name} · {breakdown.overall}% ready
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-[#71717A] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] hover:bg-[#F4F2ED] dark:hover:bg-[#222226] rounded-md transition-colors shrink-0"
          aria-label="Collapse Career Agent"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Context-Aware Next Best Action */}
      <div className="p-4 border-b border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6]/60 dark:bg-[#111113]/60 shrink-0">
        <div className="flex items-center justify-between text-[11px] text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
          <span className="font-medium text-[#D97706] dark:text-[#F59E0B]">Next Best Action</span>
          <span className="font-mono tabular-nums">Target: {nextBest.targetModule}</span>
        </div>
        <div className="text-[13px] font-semibold text-[#18181B] dark:text-[#FAFAFA] leading-snug">
          {nextBest.title}
        </div>
        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed mt-1.5">
          {nextBest.reason}
        </p>
        <div className="flex items-center gap-2 mt-3">
          <button
            type="button"
            onClick={() => sendToAgent(nextBest.chipPrompt)}
            disabled={isLoading}
            className="px-3 py-1.5 bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            <span>Generate Action Plan</span>
            <ArrowRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule(nextBest.targetModule)}
            className="px-3 py-1.5 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] text-[#18181B] dark:text-[#FAFAFA] text-xs font-medium rounded-md hover:bg-[#F4F2ED] dark:hover:bg-[#222226] transition-colors whitespace-nowrap"
          >
            Open Stage
          </button>
        </div>
      </div>

      {/* Conversation Feed */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              Ask Gemini for a structured execution plan aware of your locked track, verified skills, and built projects—then click{' '}
              <span className="font-medium text-[#18181B] dark:text-[#FAFAFA]">Apply to Roadmap</span>.
            </p>
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                Quick Actions for {activeModule}
              </div>
              {contextChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendToAgent(chip)}
                  disabled={isLoading}
                  className="w-full text-left px-3 py-2 rounded-md border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#111113] hover:border-[#D97706] hover:bg-[#FFFFFF] dark:hover:bg-[#222226] text-xs text-[#18181B] dark:text-[#FAFAFA] transition-colors flex items-center justify-between gap-2"
                >
                  <span className="leading-snug">{chip}</span>
                  <CornerDownRight className="w-3 h-3 text-[#71717A] dark:text-[#A1A1AA] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="space-y-1.5">
              {msg.role === 'user' && (
                <div className="bg-[#F4F2ED] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-md px-3 py-2 text-xs text-[#18181B] dark:text-[#FAFAFA]">
                  <div className="flex items-center justify-between text-[10px] text-[#71717A] dark:text-[#A1A1AA] mb-1">
                    <span className="font-medium text-[#52525B] dark:text-[#D4D4D8]">{profile.name}</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  </div>
                  <p className="leading-relaxed">{msg.text}</p>
                </div>
              )}

              {msg.role === 'assistant' && (
                <div className="bg-[#FFFFFF] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md px-3 py-2.5 text-xs text-[#18181B] dark:text-[#FAFAFA] space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] text-[#71717A] dark:text-[#A1A1AA]">
                    <span className="font-medium text-[#D97706] dark:text-[#F59E0B]">
                      {msg.planTitle || 'Career Agent'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {msg.modelLabel ? `${msg.modelLabel} · ` : ''}
                      {msg.timestamp}
                    </span>
                  </div>

                  {msg.isFallback && (
                    <div className="px-2.5 py-1.5 bg-[#FAF9F6] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                      API lagged — generated reliable state-aware fallback plan.
                    </div>
                  )}

                  <p className="leading-relaxed text-[#18181B] dark:text-[#FAFAFA]">{msg.text}</p>

                  {msg.whyItMatters && (
                    <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#27272A] text-[11px] text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                      <span className="font-semibold text-[#18181B] dark:text-[#FAFAFA]">Why it matters: </span>
                      {msg.whyItMatters}
                    </div>
                  )}

                  {/* Proposed Structured Action Plan with "Apply to Roadmap" button */}
                  {msg.pendingActions && msg.pendingActions.length > 0 && (
                    <div className="pt-2.5 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                        <ListChecks className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B]" />
                        <span>Structured Plan Actions ({msg.pendingActions.length})</span>
                      </div>

                      <div className="space-y-1 bg-[#FAF9F6] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded p-2">
                        {msg.pendingActions.map((act, i) => (
                          <div
                            key={`${act.type}-${i}`}
                            className="text-[11px] text-[#18181B] dark:text-[#FAFAFA] flex items-start gap-1.5 leading-snug"
                          >
                            <span className="font-mono text-[#D97706] dark:text-[#F59E0B] shrink-0">→</span>
                            <span>{act.summaryLabel}</span>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleApplyMessagePlan(msg)}
                        className="w-full py-2 px-3 bg-[#D97706] hover:bg-[#B45309] text-[#FFFFFF] text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Apply to Roadmap</span>
                      </button>
                    </div>
                  )}

                  {/* Executed Audit Trail */}
                  {msg.appliedActions && msg.appliedActions.length > 0 && (
                    <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-1">
                      <div className="text-[10px] font-semibold text-[#16A34A] dark:text-emerald-400 flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        <span>Applied to Workspace</span>
                      </div>
                      {msg.appliedActions.map((act, i) => (
                        <div
                          key={`${act}-${i}`}
                          className="text-[11px] font-mono text-[#52525B] dark:text-[#A1A1AA] flex items-center gap-1.5"
                        >
                          <span aria-hidden="true">→</span>
                          <span>{act}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.suggestedChips && msg.suggestedChips.length > 0 && (
                    <div className="pt-1.5 flex flex-wrap gap-1.5">
                      {msg.suggestedChips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => sendToAgent(chip)}
                          disabled={isLoading}
                          className="px-2.5 py-1 rounded border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#18181B] hover:border-[#D97706] text-[11px] text-[#18181B] dark:text-[#FAFAFA] transition-colors text-left"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {msg.role === 'error' && (
                <div className="bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900/60 rounded-md px-3 py-2.5 text-xs text-[#991B1B] dark:text-red-200 space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <div className="leading-relaxed">{msg.text}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const fb = buildStateAwareFallbackPlan(
                        WEEKEND_CHIP,
                        profile,
                        breakdown
                      );
                      onAppendMessage({
                        id: `a-${Date.now()}`,
                        role: 'assistant',
                        planTitle: fb.planTitle,
                        text: fb.reply,
                        whyItMatters: fb.whyItMatters,
                        pendingActions: fb.actions,
                        suggestedChips: fb.suggestedChips,
                        isFallback: true,
                        modelLabel: 'Local Fallback',
                        timestamp: new Date().toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        }),
                      });
                    }}
                    className="px-2.5 py-1 bg-[#FFFFFF] dark:bg-[#18181B] border border-[#FECACA] dark:border-red-800/60 hover:border-[#991B1B] dark:hover:border-red-500 rounded text-[11px] font-medium text-[#991B1B] dark:text-red-200 transition-colors"
                  >
                    Generate State-Aware Fallback Plan
                  </button>
                </div>
              )}
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA] px-1 py-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D97706] dark:text-[#F59E0B]" />
            <span>Evaluating state with Gemini 2.5 Flash...</span>
          </div>
        )}
      </div>

      {/* Quick Chips Bar when conversation already started */}
      {messages.length > 0 && (
        <div className="px-4 py-2 border-t border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#111113] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {contextChips.slice(0, 2).map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => sendToAgent(chip)}
              disabled={isLoading}
              className="px-2.5 py-1 rounded border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:border-[#D97706] text-[11px] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors whitespace-nowrap shrink-0"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendToAgent(input);
        }}
        className="p-3 border-t border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] shrink-0"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for a weekend plan or roadmap update..."
            className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#D97706]"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="p-2 bg-[#D97706] text-[#FFFFFF] rounded-md hover:bg-[#B45309] transition-colors disabled:opacity-40 shrink-0"
            aria-label="Send to Career Agent"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </aside>
  );
};
