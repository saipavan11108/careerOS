import React, { useMemo, useState } from 'react';
import {
  Calendar,
  MapPin,
  Check,
  Plus,
  RefreshCw,
  Loader2,
  Users,
  Sparkles,
  Mail,
  Copy,
} from 'lucide-react';
import { CAREER_TRACKS } from '../../data/mockProfiles';
import {
  MilestoneHorizon,
  Opportunity,
  ReadinessBreakdown,
  StudentState,
} from '../../types/careeros';
import {
  generateTailoredColdPitch,
  getActiveRoadmapPhase,
} from '../../utils/readiness';

interface OpportunitiesModuleProps {
  profile: StudentState;
  breakdown: ReadinessBreakdown;
  isLiveN8n: boolean;
  isSyncingOpportunities: boolean;
  onSyncOpportunities: () => void;
  onToggleRegisterOpportunity: (id: string) => void;
  onNavigateRoadmap: () => void;
  onAskAgent: (prompt: string) => void;
  onNotifyPitchCopied?: (msg: string) => void;
}

type OppFilter = 'All' | Opportunity['category'];
type PhaseFilter = 'active' | 'all' | MilestoneHorizon;

function buildTeamPitchPrep(
  opp: Opportunity,
  profile: StudentState
): {
  teamRoles: string[];
  pitchHook: string;
  demoDeliverable: string;
  checklist: string;
} {
  const track =
    CAREER_TRACKS.find((t) => t.id === profile.targetTrack) ?? CAREER_TRACKS[0];
  const topSkills = profile.skills
    .filter((s) => s.level >= 55)
    .slice(0, 3)
    .map((s) => s.name);
  const stackStr =
    topSkills.length > 0 ? topSkills.join(' + ') : track.coreSkills.slice(0, 2).join(' + ');
  const latestProject = profile.projects[0];

  if (opp.category === 'Open Source') {
    return {
      teamRoles: [
        `You (${stackStr} contributor)`,
        'Repo Maintainer / Triage Buddy',
        'Test & CI Benchmark Reviewer',
      ],
      pitchHook: `"Building on my experience in ${latestProject ? latestProject.title.split('—')[0].trim() : stackStr}, I am claiming an end-to-end issue with reproducible unit tests and benchmark diffs."`,
      demoDeliverable: `Merged PR + before/after test trace aligned with ${track.roleTitle} standards.`,
      checklist: opp.prepTaskTitle,
    };
  }

  if (opp.category === 'Fellowships') {
    return {
      teamRoles: [
        `Solo Candidate (${track.roleTitle})`,
        'Faculty / Alumni Recommender',
        'Cohort Mentor Reviewer',
      ],
      pitchHook: `"I target ${track.name} problems—shipping ${latestProject ? `${latestProject.title.split('—')[0].trim()} (${latestProject.metric})` : 'benchmarked engineering systems'}—and want to scale that rigor during ${opp.title}."`,
      demoDeliverable: `Tailored CareerOS portfolio packet + 2-minute architecture walkthrough.`,
      checklist: opp.prepTaskTitle,
    };
  }

  return {
    teamRoles: [
      `You: ${track.roleTitle} (${stackStr})`,
      'Backend / Data Schema Lead',
      'Product Pitch & Live Demo Lead',
    ],
    pitchHook: `"Most student tools break under real latency—our ${stackStr} prototype solves a concrete workflow bottleneck with verified sub-100ms telemetry out of the box."`,
    demoDeliverable: `Working deployed URL + 90-second live metric demo ready for ${opp.title} judges.`,
    checklist: opp.prepTaskTitle,
  };
}

export const OpportunitiesModule: React.FC<OpportunitiesModuleProps> = ({
  profile,
  breakdown,
  isLiveN8n,
  isSyncingOpportunities,
  onSyncOpportunities,
  onToggleRegisterOpportunity,
  onNavigateRoadmap,
  onAskAgent,
  onNotifyPitchCopied,
}) => {
  const [filter, setFilter] = useState<OppFilter>('All');
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>('active');
  const [openPrepIds, setOpenPrepIds] = useState<Record<string, boolean>>({});
  const [openPitchIds, setOpenPitchIds] = useState<Record<string, boolean>>({});
  const [copiedPitchId, setCopiedPitchId] = useState<string | null>(null);

  const activeRoadmapPhase = useMemo(
    () => getActiveRoadmapPhase(profile),
    [profile]
  );

  const effectivePhase: MilestoneHorizon | null =
    phaseFilter === 'all'
      ? null
      : phaseFilter === 'active'
      ? activeRoadmapPhase
      : phaseFilter;

  const visibleOpportunities = profile.opportunities.filter((o) => {
    const catMatch = filter === 'All' || o.category === filter;
    const phaseMatch = !effectivePhase || o.roadmapPhase === effectivePhase;
    return catMatch && phaseMatch;
  });

  const registeredCount = profile.opportunities.filter((o) => o.registered).length;

  const togglePrepBrief = (id: string) => {
    setOpenPrepIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleTailoredPitch = (id: string) => {
    setOpenPitchIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyAndMarkApplied = async (opp: Opportunity, pitchText: string) => {
    try {
      await navigator.clipboard.writeText(pitchText);
    } catch {
      // Fallback gracefully in restricted iframes
    }
    setCopiedPitchId(opp.id);
    window.setTimeout(() => setCopiedPitchId(null), 2400);
    if (!opp.registered) {
      onToggleRegisterOpportunity(opp.id);
    } else {
      onNotifyPitchCopied?.(`Copied tailored outreach DM for "${opp.title}"`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E7] dark:border-[#27272A]">
        <div>
          <div className="text-xs font-medium text-[#B45309] dark:text-[#F59E0B] mb-1">
            05. Opportunities · Hackathons, OSS &amp; Fellowships
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#FAFAFA] text-balance">
            High-leverage sprints &amp; fellowships
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
            Filtered to your current Roadmap phase (
            <span className="font-medium text-[#18181B] dark:text-[#FAFAFA]">{activeRoadmapPhase}</span>
            ). Use 1-Click Team/Pitch Prep or register to inject tasks into Roadmap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onSyncOpportunities}
            disabled={isSyncingOpportunities}
            className="px-3.5 py-2 bg-[#D97706] hover:bg-[#F59E0B] text-[#18181B] text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            {isSyncingOpportunities ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {isSyncingOpportunities
                ? 'Syncing...'
                : isLiveN8n
                ? 'Sync Opportunities (n8n)'
                : 'Sync Opportunities'}
            </span>
          </button>

          <button
            type="button"
            onClick={onNavigateRoadmap}
            className="px-3.5 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:bg-[#F4F2ED] dark:hover:bg-[#222226] text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            View Prep in Roadmap ({registeredCount} active)
          </button>
        </div>
      </div>

      {/* Category & Roadmap Phase Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter opportunities by category"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4F2ED] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-md self-start"
        >
          {(['All', 'Hackathons', 'Open Source', 'Fellowships'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={filter === tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                filter === tab
                  ? 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#18181B] dark:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#3F3F46]'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-transparent'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">Roadmap Phase:</span>
          <div
            role="group"
            aria-label="Filter opportunities by roadmap phase"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4F2ED] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
          >
            {(
              [
                { id: 'active', label: `Active (${activeRoadmapPhase})` },
                { id: 'all', label: 'All Phases' },
                { id: 'Current Sprint', label: 'Current Sprint' },
                { id: 'Next 30 Days', label: 'Next 30 Days' },
                { id: 'Semester Goal', label: 'Semester Goal' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={phaseFilter === p.id}
                onClick={() => setPhaseFilter(p.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                  phaseFilter === p.id
                    ? 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#18181B] dark:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#3F3F46]'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-transparent'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Opportunities List */}
      <div className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
        {visibleOpportunities.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <div className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              No {filter === 'All' ? '' : `${filter} `}opportunities match{' '}
              <span className="font-medium text-[#18181B] dark:text-[#FAFAFA]">
                {effectivePhase ?? 'All Phases'}
              </span>
              .
            </div>
            <button
              type="button"
              onClick={() => {
                setFilter('All');
                setPhaseFilter('all');
              }}
              className="px-3.5 py-1.5 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#222226] hover:border-[#D97706] dark:hover:border-[#D97706] text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            >
              Show All Phases &amp; Categories
            </button>
          </div>
        ) : (
          visibleOpportunities.map((opp) => {
            const isReady = breakdown.overall >= opp.minReadiness;
            const prepOpen = Boolean(openPrepIds[opp.id]);
            const pitchOpen = Boolean(openPitchIds[opp.id]);
            const pitchBrief = prepOpen ? buildTeamPitchPrep(opp, profile) : null;
            const coldPitch = pitchOpen
              ? generateTailoredColdPitch({
                  kind: 'hackathon',
                  title: opp.title,
                  companyOrHost: opp.location,
                  categoryOrRole: opp.category,
                  profile,
                })
              : null;

            return (
              <div
                key={opp.id}
                className="p-5 space-y-4 hover:bg-[#FAF9F6]/60 dark:hover:bg-[#222226]/50 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                      <span className="font-medium text-[#B45309] dark:text-[#F59E0B]">{opp.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#18181B] dark:text-[#FAFAFA]">
                        Phase: {opp.roadmapPhase}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" aria-hidden="true" />
                        <span className="font-mono tabular-nums">{opp.dateLabel}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        <span>{opp.location}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-mono tabular-nums font-medium ${
                          isReady ? 'text-[#15803D] dark:text-emerald-400' : 'text-[#B45309] dark:text-[#F59E0B]'
                        }`}
                      >
                        {isReady
                          ? `Ready (min ${opp.minReadiness}%)`
                          : `Stretch (min ${opp.minReadiness}%)`}
                      </span>
                    </div>

                    <h2 className="font-display text-base font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                      {opp.title}
                    </h2>

                    <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                      Outcome: {opp.reward}
                    </p>

                    <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] pt-0.5">
                      Auto-Roadmap task:{' '}
                      <span className="text-[#18181B] dark:text-[#FAFAFA]">{opp.prepTaskTitle}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-expanded={pitchOpen}
                      onClick={() => toggleTailoredPitch(opp.id)}
                      className={`px-3 py-1.5 border rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                        pitchOpen
                          ? 'border-[#D97706] bg-[#FAF9F6] dark:bg-[#222226] text-[#B45309] dark:text-[#F59E0B]'
                          : 'border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:border-[#D97706] dark:hover:border-[#D97706] text-[#18181B] dark:text-[#FAFAFA]'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
                      <span>
                        {pitchOpen ? 'Hide Pitch' : 'Generate Tailored Pitch'}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-expanded={prepOpen}
                      onClick={() => togglePrepBrief(opp.id)}
                      className={`px-3 py-1.5 border rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                        prepOpen
                          ? 'border-[#D97706] bg-[#FAF9F6] dark:bg-[#222226] text-[#B45309] dark:text-[#F59E0B]'
                          : 'border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:border-[#D97706] dark:hover:border-[#D97706] text-[#18181B] dark:text-[#FAFAFA]'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {prepOpen ? 'Hide Team Prep' : '1-Click Team/Pitch Prep'}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={opp.registered}
                      onClick={() => onToggleRegisterOpportunity(opp.id)}
                      className={`px-3.5 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                        opp.registered
                          ? 'bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113] font-medium hover:bg-[#27272A] dark:hover:bg-[#E4E4E7]'
                          : 'bg-[#D97706] hover:bg-[#F59E0B] text-[#18181B] font-semibold'
                      }`}
                    >
                      {opp.registered ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Committed + In Roadmap</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Register &amp; Add Prep</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Inline 1-Click Cold Outreach & Pitch Generator */}
                {pitchOpen && coldPitch && (
                  <div className="bg-[#FAF9F6] dark:bg-[#222226] border border-[#D97706]/50 rounded-md p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E4E4E7] dark:border-[#27272A]">
                      <div className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA] flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
                        <span>4-Line Cold Outreach / Teammate Pitch (Module 4 Metrics Cited)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyAndMarkApplied(opp, coldPitch)}
                        className="px-3 py-1.5 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                      >
                        {copiedPitchId === opp.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-[#15803D]" aria-hidden="true" />
                            <span>Copied &amp; Applied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy &amp; Mark Applied</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs text-[#18181B] dark:text-[#FAFAFA] leading-relaxed bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded p-3">
                      {coldPitch}
                    </pre>
                  </div>
                )}

                {/* Inline 1-Click Team/Pitch Prep Brief */}
                {prepOpen && pitchBrief && (
                  <div className="bg-[#FAF9F6] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-md p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E4E4E7] dark:border-[#27272A]">
                      <div className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
                        <span>Generated Team &amp; Pitch Prep Brief</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAskAgent(
                            `Customize my Team & Pitch Prep for "${opp.title}" (${opp.category}) based on my verified skills and projects, and add a prep milestone if useful.`
                          )
                        }
                        className="text-[11px] font-medium text-[#B45309] dark:text-[#F59E0B] hover:text-[#92400E] dark:hover:text-[#FBBF24] self-start sm:self-auto rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                      >
                        Refine with Career Agent →
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      <div>
                        <div className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1">
                          Recommended Roster
                        </div>
                        <ul className="space-y-1 text-[#18181B] dark:text-[#FAFAFA]">
                          {pitchBrief.teamRoles.map((role) => (
                            <li key={role}>· {role}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1">
                          30-Second Pitch Hook
                        </div>
                        <p className="text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                          {pitchBrief.pitchHook}
                        </p>
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1">
                          Target Deliverable
                        </div>
                        <p className="text-[#18181B] dark:text-[#FAFAFA] leading-relaxed">
                          {pitchBrief.demoDeliverable}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
