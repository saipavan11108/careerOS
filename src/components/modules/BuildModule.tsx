import React, { useMemo, useState } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldCheck,
  ExternalLink,
  Check,
  Loader2,
  Hammer,
  Lock,
  ArrowRight,
  GitBranch,
  AlertTriangle,
  ScanSearch,
} from 'lucide-react';
import {
  ProjectItem,
  ProjectSuggestion,
  RepoAuditReport,
  StudentProfileState,
} from '../../types/career';
import { PROOF_OF_WORK_CATALOG } from '../../utils/trackBlueprints';

interface BuildModuleProps {
  profile: StudentProfileState;
  isLiveN8n: boolean;
  isShippingProject: boolean;
  isAuditingRepo: boolean;
  latestAudit: RepoAuditReport | null;
  onAuditRepo: (repoUrl: string) => void;
  onToggleSyncProject: (id: string) => void;
  onToggleVerifyProject: (id: string) => void;
  onAddProject: (project: Omit<ProjectItem, 'id'>) => void;
  onAskAgent: (prompt: string) => void;
  onNavigateLearn: () => void;
  onNavigateIdentity: () => void;
}

export const BuildModule: React.FC<BuildModuleProps> = ({
  profile,
  isLiveN8n,
  isShippingProject,
  isAuditingRepo,
  latestAudit,
  onAuditRepo,
  onToggleSyncProject,
  onToggleVerifyProject,
  onAddProject,
  onAskAgent,
  onNavigateLearn,
  onNavigateIdentity,
}) => {
  const [showCreator, setShowCreator] = useState(false);
  const [title, setTitle] = useState('');
  const [outcome, setOutcome] = useState('');
  const [stackInput, setStackInput] = useState('TypeScript, React, PostgreSQL');
  const [metric, setMetric] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [syncImmediately, setSyncImmediately] = useState(true);

  // GitHub Proof-of-Work Auditor state
  const [auditRepoInput, setAuditRepoInput] = useState(
    profile.projects[0]?.repoUrl || `https://${profile.identity.githubHandle}/latency-inspector`
  );

  // Inline "Mark as Built & Add Repo Link" state for Proof-of-Work Generator cards
  const [activeSuggestionId, setActiveSuggestionId] = useState<string | null>(null);
  const [repoDraft, setRepoDraft] = useState('');
  const [metricDraft, setMetricDraft] = useState('');

  const syncedCount = profile.projects.filter((p) => p.syncedToIdentity).length;

  // Determine learned skills from completed Learn cards OR skill proficiency >= 55%
  const learnedSkillSet = useMemo(() => {
    const set = new Set<string>();
    for (const s of profile.skills) {
      if (s.level >= 55) set.add(s.name.toLowerCase());
    }
    for (const l of profile.learnQueue) {
      if (l.completed) set.add(l.skillTag.toLowerCase());
    }
    return set;
  }, [profile.skills, profile.learnQueue]);

  const builtTitles = useMemo(
    () => new Set(profile.projects.map((p) => p.title.toLowerCase())),
    [profile.projects]
  );

  const { unlockedIdeas, lockedIdeas } = useMemo(() => {
    const unlocked: ProjectSuggestion[] = [];
    const locked: ProjectSuggestion[] = [];

    // Prioritize track-matched suggestions first
    const sorted = [...PROOF_OF_WORK_CATALOG].sort((a, b) => {
      const aMatch = a.trackId === profile.targetTrack ? 0 : 1;
      const bMatch = b.trackId === profile.targetTrack ? 0 : 1;
      return aMatch - bMatch;
    });

    for (const idea of sorted) {
      if (builtTitles.has(idea.title.toLowerCase())) continue;
      if (learnedSkillSet.has(idea.requiredSkill.toLowerCase())) {
        unlocked.push(idea);
      } else if (idea.trackId === profile.targetTrack) {
        locked.push(idea);
      }
    }

    return {
      unlockedIdeas: unlocked.slice(0, 4),
      lockedIdeas: locked.slice(0, 2),
    };
  }, [learnedSkillSet, builtTitles, profile.targetTrack]);

  const handleOpenMarkBuilt = (idea: ProjectSuggestion) => {
    setActiveSuggestionId(idea.id);
    const slug = idea.title
      .toLowerCase()
      .replace(/^build a\s+/, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    setRepoDraft(`https://${profile.identity.githubHandle}/${slug}`);
    setMetricDraft(idea.suggestedMetric);
  };

  const handleConfirmSuggestionBuilt = (
    e: React.FormEvent,
    idea: ProjectSuggestion
  ) => {
    e.preventDefault();
    onAddProject({
      title: idea.title,
      outcome: idea.outcome,
      stack: idea.stack,
      metric: metricDraft.trim() || idea.suggestedMetric,
      repoUrl: repoDraft.trim() || `https://${profile.identity.githubHandle}`,
      syncedToIdentity: true,
      verifiedProof: true,
      dateLabel: 'Dec 2026',
      skillsDemonstrated: idea.stack.slice(0, 3),
    });
    setActiveSuggestionId(null);
    setRepoDraft('');
    setMetricDraft('');
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !outcome.trim()) return;
    const stack = stackInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onAddProject({
      title: title.trim(),
      outcome: outcome.trim(),
      stack: stack.length > 0 ? stack : ['TypeScript'],
      metric: metric.trim() || 'Live deployment verified',
      repoUrl: repoUrl.trim() || 'https://github.com/student/project',
      syncedToIdentity: syncImmediately,
      verifiedProof: Boolean(metric.trim()),
      dateLabel: 'Dec 2026',
      skillsDemonstrated: stack.slice(0, 3),
    });

    setTitle('');
    setOutcome('');
    setMetric('');
    setRepoUrl('');
    setShowCreator(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E7] dark:border-[#27272A]">
        <div>
          <div className="text-xs font-medium text-[#D97706] dark:text-[#F59E0B] mb-1">
            04. Build &amp; Showcase · Proof-of-Work Generator
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#FAFAFA] text-balance">
            Ship concrete proof-of-work
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
            <span className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA] font-medium">
              {syncedCount}/{profile.projects.length}
            </span>{' '}
            shipped builds synced to Module 6 (Professional Identity).
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isShippingProject && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#D97706] dark:text-[#F59E0B] font-medium">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Syncing with n8n...</span>
            </span>
          )}
          <button
            type="button"
            onClick={onNavigateIdentity}
            className="px-3.5 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:bg-[#F4F2ED] dark:hover:bg-[#222226] text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] rounded-md transition-colors whitespace-nowrap"
          >
            Preview Resume
          </button>
          <button
            type="button"
            onClick={() => setShowCreator((prev) => !prev)}
            className="px-3.5 py-2 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isLiveN8n ? 'Ship Custom (n8n)' : 'Log Custom Build'}</span>
          </button>
        </div>
      </div>

      {/* Real GitHub Proof-of-Work Auditor */}
      <section className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#18181B] dark:text-[#FAFAFA] flex items-center gap-2">
              <ScanSearch className="w-4 h-4 text-[#D97706] dark:text-[#F59E0B]" />
              <span>GitHub Proof-of-Work Auditor</span>
            </h2>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
              Audit any repository for engineering rigor, extract a resume-ready impact bullet, and sync a Verified Proof-of-Work badge directly to Module 6.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#71717A] dark:text-[#A1A1AA] shrink-0">
            {isLiveN8n ? 'Live n8n: AUDIT_REPO' : 'Demo Mode Audit Engine'}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!auditRepoInput.trim() || isAuditingRepo) return;
            onAuditRepo(auditRepoInput.trim());
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <GitBranch className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={auditRepoInput}
              onChange={(e) => setAuditRepoInput(e.target.value)}
              placeholder="Verify GitHub Repo (e.g. https://github.com/username/repo)"
              aria-label="Verify GitHub Repo"
              className="w-full pl-9 pr-3 py-2 text-xs font-mono bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#D97706]"
            />
          </div>
          <button
            type="submit"
            disabled={isAuditingRepo || !auditRepoInput.trim()}
            className="px-4 py-2 bg-[#D97706] hover:bg-[#B45309] text-[#FFFFFF] text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60 shrink-0"
          >
            {isAuditingRepo ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5" />
            )}
            <span>
              {isAuditingRepo ? 'Auditing Repo...' : 'Run AI Code & Impact Audit'}
            </span>
          </button>
        </form>

        {/* Quick Repo Examples */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
          <span>Quick verify:</span>
          {[
            `https://${profile.identity.githubHandle}/rag-eval-harness`,
            `https://${profile.identity.githubHandle}/distributed-rate-limiter`,
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setAuditRepoInput(sample)}
              className="px-2 py-0.5 bg-[#FAF9F6] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#D97706] dark:hover:border-[#D97706] rounded font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors truncate max-w-[280px]"
            >
              {sample.replace('https://', '')}
            </button>
          ))}
        </div>

        {/* Engineering Audit Report Card */}
        {(() => {
          const displayedAudit =
            latestAudit || profile.projects.find((p) => p.auditReport)?.auditReport || null;
          if (!displayedAudit) return null;

          return (
            <div className="bg-[#FAF9F6] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E4E4E7] dark:border-[#27272A]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                    Engineering Audit Report Card
                  </span>
                  <span className="font-mono text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                    · {displayedAudit.repoName}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#16A34A]/40 dark:border-emerald-500/40 bg-[#F0FDF4] dark:bg-emerald-950/50 text-[#15803D] dark:text-emerald-300 text-[11px] font-semibold shadow-[0_0_12px_rgba(22,163,74,0.24)]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] dark:text-emerald-400" />
                    <span>Verified Proof-of-Work</span>
                  </span>
                  <button
                    type="button"
                    onClick={onNavigateIdentity}
                    className="text-[11px] font-medium text-[#D97706] dark:text-[#F59E0B] hover:text-[#B45309] dark:hover:text-[#FBBF24] underline"
                  >
                    Synced to Module 6 →
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-3 bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md p-3">
                  <div className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] font-medium">
                    Architecture Score
                  </div>
                  <div className="font-mono text-2xl font-bold text-[#18181B] dark:text-[#FAFAFA] tabular-nums mt-1">
                    {displayedAudit.architectureScore}
                    <span className="text-xs font-normal text-[#71717A] dark:text-[#A1A1AA]">/100</span>
                  </div>
                  <div className="h-1.5 bg-[#F4F2ED] dark:bg-[#222226] rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full bg-[#16A34A] dark:bg-emerald-500"
                      style={{ width: `${displayedAudit.architectureScore}%` }}
                    />
                  </div>
                </div>

                <div className="md:col-span-5 bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md p-3 space-y-1">
                  <div className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] font-medium">
                    Resume-Ready Impact Bullet
                  </div>
                  <p className="text-xs text-[#18181B] dark:text-[#FAFAFA] leading-relaxed">
                    {displayedAudit.impactBullet}
                  </p>
                </div>

                <div className="md:col-span-4 bg-[#FFFBEB] dark:bg-amber-950/40 border border-[#D97706]/30 dark:border-amber-500/35 rounded-md p-3 space-y-1">
                  <div className="text-[11px] text-[#B45309] dark:text-amber-300 font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B]" />
                    <span>1 Red Flag to Fix</span>
                  </div>
                  <p className="text-xs text-[#18181B] dark:text-[#FAFAFA] leading-relaxed">
                    {displayedAudit.redFlag}
                  </p>
                </div>
              </div>
            </div>
          );
        })()}
      </section>

      {/* Custom Project Form */}
      {showCreator && (
        <form
          onSubmit={handleSubmitCustom}
          className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-5 space-y-4"
        >
          <div className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA]">
            Log Custom Proof-of-Work Build
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[#71717A] dark:text-[#A1A1AA] mb-1">
                Project Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. QueryWatch — Postgres Slow-Query Inspector"
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#D97706]"
              />
            </div>

            <div>
              <label className="block text-[11px] text-[#71717A] dark:text-[#A1A1AA] mb-1">
                Tech Stack (comma separated)
              </label>
              <input
                type="text"
                value={stackInput}
                onChange={(e) => setStackInput(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] focus:outline-none focus:border-[#D97706]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[#71717A] dark:text-[#A1A1AA] mb-1">
              1-Line Outcome Statement (for Resume &amp; Showcase)
            </label>
            <input
              type="text"
              required
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="Built a query analyzer that surfaces missing B-tree indexes across 50k+ SQL logs."
              className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#D97706]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[#71717A] dark:text-[#A1A1AA] mb-1">
                Quantified Metric
              </label>
              <input
                type="text"
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
                placeholder="e.g. 62% faster p95 query time · 120 stars"
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#D97706]"
              />
            </div>

            <div>
              <label className="block text-[11px] text-[#71717A] dark:text-[#A1A1AA] mb-1">
                Repository / Demo URL
              </label>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#D97706]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <label className="flex items-center gap-2 text-xs text-[#18181B] dark:text-[#FAFAFA] cursor-pointer">
              <input
                type="checkbox"
                checked={syncImmediately}
                onChange={(e) => setSyncImmediately(e.target.checked)}
                className="accent-[#D97706]"
              />
              <span>Auto-sync directly into Professional Identity (Resume)</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCreator(false)}
                className="px-3 py-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-[#FFFFFF] text-xs font-medium rounded-md transition-colors"
              >
                Publish Build
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Proof-of-Work Generator Section */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div>
            <h2 className="font-display text-base font-semibold text-[#18181B] dark:text-[#FAFAFA] flex items-center gap-2">
              <Hammer className="w-4 h-4 text-[#D97706] dark:text-[#F59E0B]" />
              <span>Proof-of-Work Generator (Unlocked by Your Learned Skills)</span>
            </h2>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
              Non-generic engineering builds calibrated to your completed skills. Marking one built pushes it directly into Module 6.
            </p>
          </div>
        </div>

        {unlockedIdeas.length === 0 ? (
          <div className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              Complete any skill card in <span className="font-semibold text-[#18181B] dark:text-[#FAFAFA]">03. Learn &amp; Upskill</span> to unlock tailored mini-projects here.
            </div>
            <button
              type="button"
              onClick={onNavigateLearn}
              className="px-3.5 py-2 bg-[#D97706] hover:bg-[#B45309] text-[#FFFFFF] text-xs font-medium rounded-md transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Open Learn Queue
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {unlockedIdeas.map((idea) => {
              const isAddingRepo = activeSuggestionId === idea.id;

              return (
                <div
                  key={idea.id}
                  className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                      <span className="font-semibold text-[#D97706] dark:text-[#F59E0B]">
                        Unlocked by {idea.requiredSkill}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        ~{idea.estimatedHours}h build
                      </span>
                    </div>

                    <h3 className="font-display text-base font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                      {idea.title}
                    </h3>

                    <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                      {idea.outcome}
                    </p>

                    <div className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] flex flex-wrap items-center gap-x-2">
                      <span>Stack:</span>
                      <span className="text-[#18181B] dark:text-[#FAFAFA] font-medium">
                        {idea.stack.join(' · ')}
                      </span>
                    </div>
                  </div>

                  {isAddingRepo ? (
                    <form
                      onSubmit={(e) => handleConfirmSuggestionBuilt(e, idea)}
                      className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-2.5"
                    >
                      <div>
                        <label className="block text-[11px] text-[#71717A] dark:text-[#A1A1AA] mb-1">
                          GitHub Repo or Live Demo URL
                        </label>
                        <input
                          type="url"
                          required
                          value={repoDraft}
                          onChange={(e) => setRepoDraft(e.target.value)}
                          placeholder="https://github.com/username/repo"
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none focus:border-[#D97706]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#71717A] dark:text-[#A1A1AA] mb-1">
                          Quantified Proof Metric
                        </label>
                        <input
                          type="text"
                          value={metricDraft}
                          onChange={(e) => setMetricDraft(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded text-[#18181B] dark:text-[#FAFAFA] focus:outline-none focus:border-[#D97706]"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setActiveSuggestionId(null)}
                          className="px-2.5 py-1 text-xs text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-[#FFFFFF] text-xs font-medium rounded-md transition-colors"
                        >
                          Save &amp; Push to Identity
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onAskAgent(
                            `Give me an architecture spec and acceptance checklist to ship "${idea.title}" in ${idea.estimatedHours} hours.`
                          )
                        }
                        className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors"
                      >
                        Architecture Spec →
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenMarkBuilt(idea)}
                        className="px-3 py-1.5 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors whitespace-nowrap"
                      >
                        Mark as Built &amp; Add Repo Link
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Locked Upcoming Ideas Preview */}
        {lockedIdeas.length > 0 && (
          <div className="bg-[#FAF9F6] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <Lock className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA] shrink-0 mt-0.5 sm:mt-0" />
              <span>
                Complete{' '}
                <span className="font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                  {lockedIdeas.map((l) => l.requiredSkill).join(' & ')}
                </span>{' '}
                in Module 3 to unlock{' '}
                <span className="text-[#18181B] dark:text-[#FAFAFA] font-medium">
                  {lockedIdeas[0].title}
                </span>
                .
              </span>
            </div>
            <button
              type="button"
              onClick={onNavigateLearn}
              className="text-xs font-medium text-[#D97706] dark:text-[#F59E0B] hover:text-[#B45309] dark:hover:text-[#FBBF24] flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>Unlock in Learn</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        )}
      </section>

      {/* Shipped Portfolio Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-base font-semibold text-[#18181B] dark:text-[#FAFAFA]">
            Shipped Projects ({profile.projects.length})
          </h2>
          <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Synced projects appear live in 06. Professional Identity
          </span>
        </div>

        {profile.projects.map((project) => (
          <article
            key={project.id}
            className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  <span className="font-mono tabular-nums">{project.dateLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      project.syncedToIdentity
                        ? 'text-[#16A34A] dark:text-emerald-400 font-medium'
                        : 'text-[#D97706] dark:text-[#F59E0B] font-medium'
                    }
                  >
                    {project.syncedToIdentity
                      ? 'Synced to Module 6 (Identity)'
                      : 'Not Synced to Resume'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {project.verifiedProof ? 'Benchmark Verified' : 'Unverified Draft'}
                  </span>
                  {project.auditReport && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#16A34A]/40 dark:border-emerald-500/40 bg-[#F0FDF4] dark:bg-emerald-950/50 text-[#15803D] dark:text-emerald-300 text-[10px] font-semibold shadow-[0_0_10px_rgba(22,163,74,0.2)]">
                        <ShieldCheck className="w-3 h-3 text-[#16A34A] dark:text-emerald-400" />
                        <span>Verified Proof-of-Work ({project.auditReport.architectureScore}/100)</span>
                      </span>
                    </>
                  )}
                </div>

                <h3 className="font-display text-lg font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                  {project.title}
                </h3>
                <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                  {project.outcome}
                </p>
              </div>

              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#27272A] px-3 py-1.5 rounded-md transition-colors shrink-0 self-start"
              >
                <span>Source Repo</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#E4E4E7] dark:border-[#27272A]">
              <div className="space-y-1">
                <div className="font-mono text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] tabular-nums">
                  Proof metric: {project.metric}
                </div>
                <div className="text-xs text-[#71717A] dark:text-[#A1A1AA] flex flex-wrap items-center gap-x-2">
                  <span>Stack:</span>
                  {project.stack.map((tech, idx) => (
                    <React.Fragment key={tech}>
                      <span className="text-[#52525B] dark:text-[#D4D4D8] font-medium">{tech}</span>
                      {idx < project.stack.length - 1 && (
                        <span className="text-[#D4D4D8] dark:text-[#3F3F46]" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onAskAgent(
                      `Rewrite the outcome for "${project.title}" into a high-impact technical resume bullet and suggest one stronger metric.`
                    )
                  }
                  className="px-3 py-1.5 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:border-[#D97706] dark:hover:border-[#D97706] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded-md transition-colors whitespace-nowrap"
                >
                  Polish Bullet
                </button>

                <button
                  type="button"
                  onClick={() => onToggleVerifyProject(project.id)}
                  className={`px-3 py-1.5 border rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    project.verifiedProof
                      ? 'border-[#E4E4E7] dark:border-[#3F3F46] bg-[#FAF9F6] dark:bg-[#222226] text-[#18181B] dark:text-[#FAFAFA]'
                      : 'border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#D97706] dark:text-[#F59E0B]" />
                  <span>{project.verifiedProof ? 'Verified' : 'Verify Proof'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSyncProject(project.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    project.syncedToIdentity
                      ? 'bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7]'
                      : 'bg-[#D97706] text-[#FFFFFF] hover:bg-[#B45309]'
                  }`}
                >
                  {project.syncedToIdentity ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Synced</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Sync to Identity</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
