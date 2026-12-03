import React, { useState } from 'react';
import {
  Briefcase,
  ArrowUpRight,
  Check,
  Bookmark,
  Sparkles,
  Sliders,
  Mail,
  Copy,
  RotateCcw,
} from 'lucide-react';
import { JobRole, StudentState, TrajectoryOptions } from '../../types/careeros';
import { computeJobMatchScore, generateTailoredColdPitch } from '../../utils/readiness';

interface JobsModuleProps {
  profile: StudentState;
  onUpdateJobStatus: (id: string, status: JobRole['status']) => void;
  onTailorResumeToJob: (jobId: string) => void;
  onNavigateLearn: () => void;
  onNavigateBuild: () => void;
  onAskAgent: (prompt: string) => void;
  onNotifyPitchCopied?: (msg: string) => void;
}

type JobFilter = 'all' | 'ready' | 'stretch' | 'tracked';

const DEFAULT_TRAJECTORY: TrajectoryOptions = {
  shipAiProject: false,
  twoHackathons: false,
  openSourcePr: false,
};

export const JobsModule: React.FC<JobsModuleProps> = ({
  profile,
  onUpdateJobStatus,
  onTailorResumeToJob,
  onNavigateLearn,
  onNavigateBuild,
  onAskAgent,
  onNotifyPitchCopied,
}) => {
  const [filter, setFilter] = useState<JobFilter>('all');
  const [trajectory, setTrajectory] = useState<TrajectoryOptions>(DEFAULT_TRAJECTORY);
  const [openPitchIds, setOpenPitchIds] = useState<Record<string, boolean>>({});
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);

  const hasSimActive =
    trajectory.shipAiProject || trajectory.twoHackathons || trajectory.openSourcePr;

  const enrichedJobs = profile.jobs
    .map((job) => ({
      job,
      baseMatch: computeJobMatchScore(profile, job),
      match: computeJobMatchScore(profile, job, trajectory),
    }))
    .sort((a, b) => b.match.score - a.match.score);

  const visibleJobs = enrichedJobs.filter(({ job, match }) => {
    if (filter === 'ready') return match.score >= 70;
    if (filter === 'stretch') return match.score < 70;
    if (filter === 'tracked') return job.status !== 'none';
    return true;
  });

  const readyCount = enrichedJobs.filter((j) => j.match.score >= 70).length;
  const flippedCount = enrichedJobs.filter(
    (j) => j.baseMatch.score < 70 && j.match.score >= 70
  ).length;
  const syncedProjectsCount = profile.projects.filter((p) => p.syncedToIdentity).length;

  const toggleSimOption = (key: keyof TrajectoryOptions) => {
    setTrajectory((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const togglePitch = (jobId: string) => {
    setOpenPitchIds((prev) => ({ ...prev, [jobId]: !prev[jobId] }));
  };

  const handleCopyAndMarkApplied = async (job: JobRole, pitchText: string) => {
    try {
      await navigator.clipboard.writeText(pitchText);
    } catch {
      // Fallback gracefully in restricted iframes
    }
    setCopiedJobId(job.id);
    window.setTimeout(() => setCopiedJobId(null), 2400);
    onUpdateJobStatus(job.id, 'applied');
    onNotifyPitchCopied?.(`Copied tailored pitch & marked ${job.company} as Applied`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E7] dark:border-[#27272A]">
        <div>
          <div className="text-xs font-medium text-[#B45309] dark:text-[#F59E0B] mb-1">
            07. Internships &amp; Jobs · Readiness-Matched
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#FAFAFA] text-balance">
            Apply where your proof-of-work converts
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
            <span className="font-mono tabular-nums font-medium text-[#18181B] dark:text-[#FAFAFA]">
              {readyCount}/{enrichedJobs.length}
            </span>{' '}
            roles meet ≥70% readiness match across{' '}
            <span className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA]">
              {syncedProjectsCount}
            </span>{' '}
            synced projects and verified skills.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onAskAgent(
              'Review my job match scores and build a concrete weekend plan to hit 90%+ on my top internship target.'
            )
          }
          className="px-3.5 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:border-[#D97706] dark:hover:border-[#D97706] text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
        >
          Ask Agent to Optimize Match
        </button>
      </div>

      {/* Interactive 90-Day 'What-If' Trajectory Simulator */}
      <section
        aria-labelledby="jobs-trajectory-heading"
        className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2
              id="jobs-trajectory-heading"
              className="font-display text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA] flex items-center gap-2"
            >
              <Sliders className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
              <span>90-Day Trajectory Simulator (What-If Readiness Modeler)</span>
            </h2>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
              Toggle upcoming milestones to recalculate Readiness Match % in real time and see locked roles flip to Interview Ready.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasSimActive && (
              <span className="font-mono text-xs font-semibold text-[#15803D] dark:text-emerald-400 tabular-nums">
                {flippedCount > 0
                  ? `+${flippedCount} flipped Interview Ready`
                  : 'Simulation active'}
              </span>
            )}
            {hasSimActive && (
              <button
                type="button"
                onClick={() => setTrajectory(DEFAULT_TRAJECTORY)}
                className="px-2.5 py-1 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#222226] hover:bg-[#F4F2ED] dark:hover:bg-[#111113] text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                key: 'shipAiProject' as const,
                label: '+ Ship 1 Verified AI Project',
                detail: 'Adds AI pipeline project + Python/Vector Search proof',
              },
              {
                key: 'twoHackathons' as const,
                label: '+ Participate in 2 Hackathons',
                detail: 'Adds rapid shipping proof + React/TypeScript/API stack',
              },
              {
                key: 'openSourcePr' as const,
                label: '+ Contribute to Open Source',
                detail: 'Adds Git/Docker/System Design rigor & OSS boost',
              },
            ] as const
          ).map((opt) => {
            const active = trajectory[opt.key];
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSimOption(opt.key)}
                className={`text-left px-3.5 py-3 rounded-md border transition-colors flex items-start justify-between gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                  active
                    ? 'bg-[#FAF9F6] dark:bg-[#222226] border-[#D97706]'
                    : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E4E4E7] dark:border-[#27272A] hover:bg-[#FAF9F6] dark:hover:bg-[#222226]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                    {opt.label}
                  </div>
                  <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-0.5 leading-snug">
                    {opt.detail}
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                    active
                      ? 'bg-[#D97706] border-[#D97706] text-[#18181B]'
                      : 'border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#111113]'
                  }`}
                >
                  {active && <Check className="w-3 h-3" aria-hidden="true" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter Tabs */}
      <div
        role="group"
        aria-label="Filter roles by readiness or application status"
        className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4F2ED] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-md"
      >
        {(
          [
            { id: 'all', label: 'All Roles' },
            { id: 'ready', label: 'Interview Ready (≥70%)' },
            { id: 'stretch', label: 'Gap Detected (<70%)' },
            { id: 'tracked', label: 'Saved & Applied' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
              filter === tab.id
                ? 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#18181B] dark:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#3F3F46]'
                : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Role Cards */}
      <div className="space-y-4">
        {visibleJobs.length === 0 ? (
          <div className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-8 text-center text-xs text-[#52525B] dark:text-[#A1A1AA]">
            No roles match this filter. Try switching tabs or toggling 90-Day Trajectory milestones above.
          </div>
        ) : (
          visibleJobs.map(({ job, baseMatch, match }) => {
            const isReady = match.score >= 70;
            const justFlipped = baseMatch.score < 70 && match.score >= 70;
            const scoreDelta = match.score - baseMatch.score;
            const pitchOpen = Boolean(openPitchIds[job.id]);
            const coldPitch = pitchOpen
              ? generateTailoredColdPitch({
                  kind: 'job',
                  title: job.role,
                  companyOrHost: job.company,
                  categoryOrRole: job.role,
                  requiredSkills: job.requiredSkills,
                  profile,
                })
              : null;

            return (
              <article
                key={job.id}
                className={`bg-[#FFFFFF] dark:bg-[#18181B] border rounded-lg p-5 space-y-4 transition-colors ${
                  justFlipped
                    ? 'border-[#16A34A] dark:border-emerald-500 ring-1 ring-[#16A34A]/20 dark:ring-emerald-500/25'
                    : 'border-[#E4E4E7] dark:border-[#27272A]'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                      <span className="font-semibold text-[#18181B] dark:text-[#FAFAFA]">{job.company}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{job.compensation}</span>
                      <span aria-hidden="true">·</span>
                      <span>Deadline {job.deadline}</span>
                    </div>

                    <h2 className="font-display text-lg font-semibold text-[#18181B] dark:text-[#FAFAFA] flex flex-wrap items-center gap-2">
                      <Briefcase className="w-4 h-4 text-[#52525B] dark:text-[#A1A1AA] shrink-0" aria-hidden="true" />
                      <span>{job.role}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          isReady
                            ? 'bg-[#F0FDF4] dark:bg-emerald-950/50 border-[#16A34A]/35 dark:border-emerald-500/40 text-[#15803D] dark:text-emerald-300'
                            : 'bg-[#FFFBEB] dark:bg-amber-950/40 border-[#D97706]/35 dark:border-amber-500/40 text-[#92400E] dark:text-amber-300'
                        }`}
                      >
                        {justFlipped
                          ? 'Flipped: Gap Detected → Interview Ready'
                          : isReady
                          ? 'Interview Ready'
                          : 'Gap Detected'}
                      </span>
                    </h2>
                  </div>

                  {/* Readiness Match % Readout */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-left md:text-right">
                      <div
                        className={`font-mono text-xl font-bold tabular-nums leading-none ${
                          isReady ? 'text-[#15803D] dark:text-emerald-400' : 'text-[#B45309] dark:text-[#F59E0B]'
                        }`}
                      >
                        {match.score}% Match
                      </div>
                      <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-1 font-mono tabular-nums">
                        {scoreDelta > 0
                          ? `Simulated: ${baseMatch.score}% → ${match.score}% (+${scoreDelta}%)`
                          : isReady
                          ? 'Ready to Apply'
                          : 'Gap Detected'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Exact Gap-to-Next-Milestone Callout */}
                <div className="bg-[#FAF9F6] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-md px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs font-medium text-[#18181B] dark:text-[#FAFAFA]">
                    {match.gapHeadline}
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${job.company} ${job.role} readiness match`}
                    aria-valuenow={match.score}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="w-full sm:w-32 h-1.5 bg-[#E4E4E7] dark:bg-[#27272A] rounded-full overflow-hidden shrink-0"
                  >
                    <div
                      className={`h-full transition-all duration-300 ${
                        isReady ? 'bg-[#16A34A] dark:bg-emerald-500' : 'bg-[#D97706]'
                      }`}
                      style={{ width: `${match.score}%` }}
                    />
                  </div>
                </div>

                {/* Transparent Match Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                  <div>
                    <div className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1">
                      Verified Proof &amp; Skills
                    </div>
                    <div className="text-[#18181B] dark:text-[#FAFAFA]">
                      {match.matchedSkills.length > 0
                        ? match.matchedSkills.join(' · ')
                        : 'No core skills ≥55% yet'}
                      <span className="text-[#52525B] dark:text-[#A1A1AA]">
                        {' '}
                        ·{' '}
                        {match.projectsMet
                          ? `${syncedProjectsCount}/${job.minProjects} projects met`
                          : `${syncedProjectsCount}/${job.minProjects} synced projects`}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1">
                      Exact Missing Gaps
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {match.missingSkills.length === 0 && match.projectsMet ? (
                        <span className="text-[#15803D] dark:text-emerald-400 font-medium">
                          All core requirements satisfied
                        </span>
                      ) : (
                        <>
                          {match.missingSkills.length > 0 && (
                            <button
                              type="button"
                              onClick={onNavigateLearn}
                              className="text-[#B45309] dark:text-[#F59E0B] hover:text-[#92400E] dark:hover:text-[#FBBF24] font-medium inline-flex items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                            >
                              <span>Learn {match.missingSkills.join(', ')} (Module 3)</span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                          {(!match.projectsMet || match.missingSkills.length > 0) && (
                            <button
                              type="button"
                              onClick={onNavigateBuild}
                              className="text-[#18181B] dark:text-[#FAFAFA] hover:text-[#B45309] dark:hover:text-[#F59E0B] font-medium inline-flex items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                            >
                              <span>Ship Proof in Module 4</span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline 1-Click Cold Outreach & Pitch Generator */}
                {pitchOpen && coldPitch && (
                  <div className="bg-[#FAF9F6] dark:bg-[#222226] border border-[#D97706]/50 rounded-md p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E4E4E7] dark:border-[#27272A]">
                      <div className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA] flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
                        <span>4-Line Recruiter Cold Email / DM (Module 4 Metrics Cited)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyAndMarkApplied(job, coldPitch)}
                        className="px-3 py-1.5 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                      >
                        {copiedJobId === job.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-[#15803D]" aria-hidden="true" />
                            <span>Copied &amp; Marked Applied</span>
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

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E4E4E7] dark:border-[#27272A]">
                  <div className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    Application status:{' '}
                    <span className="font-medium text-[#18181B] dark:text-[#FAFAFA] capitalize">
                      {job.status === 'none' ? 'Not started' : job.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-expanded={pitchOpen}
                      onClick={() => togglePitch(job.id)}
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
                      onClick={() => onTailorResumeToJob(job.id)}
                      className="px-3 py-1.5 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:border-[#D97706] dark:hover:border-[#D97706] text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                    >
                      <Sparkles className="w-3 h-3 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
                      <span>Tailor Resume</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onAskAgent(
                          `Give me a weekend action plan to close my gaps for ${job.company} (${job.role}, currently ${match.score}% match) so I can hit ${match.projectedScore}%+.`
                        )
                      }
                      className="px-3 py-1.5 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:border-[#D97706] dark:hover:border-[#D97706] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                    >
                      Agent Plan
                    </button>

                    <button
                      type="button"
                      aria-pressed={job.status === 'saved'}
                      onClick={() =>
                        onUpdateJobStatus(
                          job.id,
                          job.status === 'saved' ? 'none' : 'saved'
                        )
                      }
                      className={`px-3 py-1.5 border rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                        job.status === 'saved'
                          ? 'border-[#18181B] dark:border-[#FAFAFA] bg-[#FAF9F6] dark:bg-[#222226] text-[#18181B] dark:text-[#FAFAFA]'
                          : 'border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{job.status === 'saved' ? 'Saved' : 'Save'}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={job.status === 'applied' || job.status === 'interviewing'}
                      onClick={() =>
                        onUpdateJobStatus(
                          job.id,
                          job.status === 'applied' || job.status === 'interviewing'
                            ? 'saved'
                            : 'applied'
                        )
                      }
                      className={`px-3.5 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                        job.status === 'applied' || job.status === 'interviewing'
                          ? 'bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113] font-medium hover:bg-[#27272A] dark:hover:bg-[#E4E4E7]'
                          : 'bg-[#D97706] hover:bg-[#F59E0B] text-[#18181B] font-semibold'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {job.status === 'interviewing'
                          ? 'Interviewing'
                          : job.status === 'applied'
                          ? 'Applied'
                          : 'Mark Applied'}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
