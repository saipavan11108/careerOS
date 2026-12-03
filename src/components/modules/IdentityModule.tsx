import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Printer,
  RefreshCw,
  AlertCircle,
  SlidersHorizontal,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { IdentityData, StudentState } from '../../types/careeros';
import { assembleAutoIdentity } from '../../utils/readiness';

interface IdentityModuleProps {
  profile: StudentState;
  onUpdateIdentity: (patch: Partial<IdentityData>) => void;
  onTailorToRole: (jobId: string | null) => void;
  onNavigateBuild: () => void;
  onAskAgent: (prompt: string) => void;
}

export const IdentityModule: React.FC<IdentityModuleProps> = ({
  profile,
  onUpdateIdentity,
  onTailorToRole,
  onNavigateBuild,
  onAskAgent,
}) => {
  const [copied, setCopied] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string>(
    profile.identity.tailoredRoleId || profile.jobs[0]?.id || ''
  );

  const activeTailoredId = profile.identity.tailoredRoleId ?? null;
  const assembled = useMemo(
    () => assembleAutoIdentity(profile, activeTailoredId),
    [profile, activeTailoredId]
  );

  const syncedProjects = assembled.prioritizedProjects;
  const unsyncedProjects = profile.projects.filter((p) => !p.syncedToIdentity);
  const verifiedSkills = assembled.prioritizedSkills;
  const requiredSkillSet = useMemo(
    () =>
      new Set(
        (assembled.tailoredJob?.requiredSkills ?? []).map((s) => s.toLowerCase())
      ),
    [assembled.tailoredJob]
  );

  const linkedinHandle =
    profile.identity.linkedinHandle ||
    `linkedin.com/in/${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  const effectiveJobSelection =
    profile.jobs.some((j) => j.id === selectedJobId)
      ? selectedJobId
      : profile.jobs[0]?.id || '';

  const buildMarkdownResume = () => {
    const lines: string[] = [
      `# ${profile.name}`,
      `${profile.identity.headline}`,
      `${profile.identity.university} · ${profile.major} · Class of ${profile.identity.graduationYear}`,
      profile.identity.showGpa ? `GPA: ${profile.identity.gpa}` : '',
      `GitHub: ${profile.identity.githubHandle} | LinkedIn: ${linkedinHandle} | Portfolio: ${profile.identity.portfolioSlug}`,
      '',
      '## Summary',
      profile.identity.summary,
      '',
      '## Verified Technical Skills',
      verifiedSkills.map((s) => `${s.name} (${s.level}%)`).join(' · '),
      '',
      '## Proof-of-Work Projects',
      ...syncedProjects.flatMap((p) => [
        `### ${p.title} (${p.dateLabel})`,
        `- Impact: ${p.outcome}`,
        `- Proof Metric: ${p.metric}`,
        `- Stack: ${p.stack.join(', ')} | ${p.repoUrl}`,
        '',
      ]),
    ];

    if (profile.identity.showCoursework && profile.identity.coursework.length > 0) {
      lines.push('## Relevant Coursework');
      lines.push(profile.identity.coursework.join(' · '));
    }

    return lines.filter((l) => l !== undefined).join('\n');
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownResume());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E7] dark:border-[#27272A]">
        <div>
          <div className="text-xs font-medium text-[#B45309] dark:text-[#F59E0B] mb-1">
            06. Professional Identity · Auto-Assembling Proof-of-Work Profile
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#FAFAFA] text-balance">
            Live proof-of-work resume
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
            Automatically updates your headline, verified skills, and impact bullets whenever you complete skills in Module 3 or ship builds in Module 4.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="px-3.5 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:bg-[#F4F2ED] dark:hover:bg-[#222226] text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" aria-hidden="true" />
                <span>Copied Markdown</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Markdown</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Tailor Resume to Role Bar */}
      <div className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-[#18181B] dark:text-[#FAFAFA]">
          <SlidersHorizontal className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold">Role Tailoring:</span>{' '}
            <span className="text-[#52525B] dark:text-[#A1A1AA]">
              {assembled.tailoredJob
                ? `Tailored for ${assembled.tailoredJob.company} — ${assembled.tailoredJob.role}`
                : 'General Track Auto-Assembly (prioritizes highest proficiency)'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {profile.jobs.length > 0 && (
            <>
              <label htmlFor="identity-tailor-role" className="sr-only">
                Select target internship role
              </label>
              <select
                id="identity-tailor-role"
                value={effectiveJobSelection}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] focus:border-[#D97706] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              >
                {profile.jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.company} — {job.role.split('(')[0].trim()}
                  </option>
                ))}
              </select>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              if (effectiveJobSelection) {
                onTailorToRole(effectiveJobSelection);
              }
            }}
            className="px-3.5 py-1.5 bg-[#D97706] hover:bg-[#F59E0B] text-[#18181B] text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tailor Resume to Role</span>
          </button>

          {activeTailoredId && (
            <button
              type="button"
              onClick={() => onTailorToRole(null)}
              className="px-2.5 py-1.5 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#222226] hover:bg-[#F4F2ED] dark:hover:bg-[#111113] text-xs text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Sync Alert if projects are waiting in Build */}
      {unsyncedProjects.length > 0 && (
        <div className="bg-[#FAF9F6] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-[#18181B] dark:text-[#FAFAFA]">
            <AlertCircle className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
            <span>
              <span className="font-semibold">{unsyncedProjects.length} project</span>{' '}
              ({unsyncedProjects.map((p) => p.title).join(', ')}) exists in Build &amp; Showcase but is not yet synced to your resume.
            </span>
          </div>
          <button
            type="button"
            onClick={onNavigateBuild}
            className="px-3 py-1.5 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>Open Build &amp; Sync</span>
          </button>
        </div>
      )}

      {/* 2-Column Controls + Live Resume Sheet */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Identity Controls */}
        <section
          aria-labelledby="identity-sync-controls-heading"
          className="xl:col-span-4 bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E4E4E7] dark:border-[#27272A] pb-3">
            <div>
              <h2
                id="identity-sync-controls-heading"
                className="font-display text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA]"
              >
                Live Sync Controls
              </h2>
              <div className="text-[11px] text-[#15803D] dark:text-emerald-400 font-medium mt-0.5">
                Auto-sync active across Modules 3 &amp; 4
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAgent(
                  `Critique my current headline ("${profile.identity.headline}") and summary for ${profile.targetTrack} recruiters.`
                )
              }
              className="text-[11px] font-medium text-[#B45309] dark:text-[#F59E0B] hover:text-[#92400E] dark:hover:text-[#FBBF24] rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            >
              AI Critique →
            </button>
          </div>

          <div>
            <label
              htmlFor="identity-headline"
              className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1"
            >
              GitHub / LinkedIn Headline (Auto-Updated)
            </label>
            <input
              id="identity-headline"
              type="text"
              value={profile.identity.headline}
              onChange={(e) => onUpdateIdentity({ headline: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] focus:border-[#D97706] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            />
          </div>

          <div>
            <label
              htmlFor="identity-summary"
              className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1"
            >
              Executive Summary
            </label>
            <textarea
              id="identity-summary"
              rows={4}
              value={profile.identity.summary}
              onChange={(e) => onUpdateIdentity({ summary: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] leading-relaxed focus:border-[#D97706] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            />
          </div>

          <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-2.5">
            <div className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
              Visibility &amp; Sync Audit
            </div>

            <label
              htmlFor="identity-show-gpa"
              className="flex items-center justify-between text-xs text-[#18181B] dark:text-[#FAFAFA] cursor-pointer"
            >
              <span>Show GPA ({profile.identity.gpa})</span>
              <input
                id="identity-show-gpa"
                type="checkbox"
                checked={profile.identity.showGpa}
                onChange={(e) => onUpdateIdentity({ showGpa: e.target.checked })}
                className="accent-[#D97706] rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              />
            </label>

            <label
              htmlFor="identity-show-coursework"
              className="flex items-center justify-between text-xs text-[#18181B] dark:text-[#FAFAFA] cursor-pointer"
            >
              <span>Show Relevant Coursework</span>
              <input
                id="identity-show-coursework"
                type="checkbox"
                checked={profile.identity.showCoursework}
                onChange={(e) =>
                  onUpdateIdentity({ showCoursework: e.target.checked })
                }
                className="accent-[#D97706] rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              />
            </label>

            <div className="pt-2 text-xs text-[#52525B] dark:text-[#A1A1AA] space-y-1 font-mono tabular-nums">
              <div className="flex justify-between">
                <span>Synced projects</span>
                <span className="text-[#18181B] dark:text-[#FAFAFA] font-medium">
                  {syncedProjects.length}/{profile.projects.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Verified skills (≥55%)</span>
                <span className="text-[#18181B] dark:text-[#FAFAFA] font-medium">
                  {verifiedSkills.length}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Editorial Live Resume Paper */}
        <section
          aria-label="Live proof-of-work resume preview"
          className="resume-print-sheet xl:col-span-8 bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-6 sm:p-8 space-y-6"
        >
          {/* Resume Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E4E4E7] dark:border-[#27272A]">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={profile.avatarPath}
                alt={`Resume headshot of ${profile.name}`}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-md object-cover border border-[#E4E4E7] dark:border-[#27272A] shrink-0 bg-[#F4F2ED] dark:bg-[#222226]"
              />
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-[#FAFAFA] truncate">
                  {profile.name}
                </h2>
                <div className="text-xs font-medium text-[#B45309] dark:text-[#F59E0B] mt-0.5">
                  {profile.identity.headline}
                </div>
                <div className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1 flex flex-wrap items-center gap-x-2">
                  <span>{profile.identity.githubHandle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{linkedinHandle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{profile.identity.portfolioSlug}</span>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right text-xs text-[#52525B] dark:text-[#A1A1AA] shrink-0">
              <div className="font-medium text-[#18181B] dark:text-[#FAFAFA]">
                {profile.identity.university}
              </div>
              <div>
                {profile.major} · {profile.identity.graduationYear}
              </div>
              {profile.identity.showGpa && (
                <div className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA] mt-0.5">
                  GPA {profile.identity.gpa}
                </div>
              )}
            </div>
          </div>

          {/* Summary */}
          <div>
            <h3 className="text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA] tracking-wide mb-1.5">
              Summary
            </h3>
            <p className="text-sm text-[#18181B] dark:text-[#FAFAFA] leading-relaxed">
              {profile.identity.summary}
            </p>
          </div>

          {/* Verified Skills */}
          <div>
            <h3 className="text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA] tracking-wide mb-2">
              Verified Technical Skills (Auto-Synced from Module 3)
            </h3>
            <div className="text-xs text-[#18181B] dark:text-[#FAFAFA] flex flex-wrap items-center gap-x-2 gap-y-1 leading-relaxed">
              {verifiedSkills.length === 0 ? (
                <span className="text-[#52525B] dark:text-[#A1A1AA]">
                  Complete modules in 03. Learn &amp; Upskill to surface verified skills here.
                </span>
              ) : (
                verifiedSkills.map((skill, idx) => {
                  const isRoleMatch = requiredSkillSet.has(skill.name.toLowerCase());
                  return (
                    <React.Fragment key={skill.name}>
                      <span
                        className={
                          isRoleMatch
                            ? 'font-semibold text-[#B45309] dark:text-[#F59E0B]'
                            : 'font-medium text-[#18181B] dark:text-[#FAFAFA]'
                        }
                      >
                        {skill.name}{' '}
                        <span className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                          ({skill.level}%)
                        </span>
                      </span>
                      {idx < verifiedSkills.length - 1 && (
                        <span className="text-[#71717A] dark:text-[#71717A]" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </div>

          {/* Synced Proof-of-Work */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA] tracking-wide">
              Proof-of-Work Impact Bullets (Auto-Synced from Module 4)
            </h3>
            {syncedProjects.length === 0 ? (
              <div className="p-4 border border-dashed border-[#E4E4E7] dark:border-[#27272A] rounded-md text-xs text-[#52525B] dark:text-[#A1A1AA]">
                No projects synced yet. Mark a build complete in 04. Build &amp; Showcase to populate your resume automatically.
              </div>
            ) : (
              <div className="space-y-4">
                {syncedProjects.map((project) => (
                  <div
                    key={project.id}
                    className="pb-4 border-b border-[#E4E4E7] dark:border-[#27272A] last:border-b-0 last:pb-0"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                          {project.title}
                        </div>
                        {project.auditReport && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#16A34A]/40 dark:border-emerald-500/40 bg-[#F0FDF4] dark:bg-emerald-950/50 text-[#15803D] dark:text-emerald-300 text-[10px] font-semibold shadow-[0_0_12px_rgba(22,163,74,0.22)]">
                            <ShieldCheck className="w-3 h-3 text-[#15803D] dark:text-emerald-400" aria-hidden="true" />
                            <span>
                              Verified Proof-of-Work · {project.auditReport.architectureScore}/100
                            </span>
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-xs text-[#52525B] dark:text-[#A1A1AA] tabular-nums shrink-0">
                        {project.dateLabel}
                      </div>
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                      <li>• {project.outcome}</li>
                      <li>
                        • <span className="font-mono font-medium text-[#B45309] dark:text-[#F59E0B] tabular-nums">{project.metric}</span>{' '}
                        <span className="text-[#52525B] dark:text-[#A1A1AA]">({project.stack.join(' / ')})</span>
                      </li>
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Coursework */}
          {profile.identity.showCoursework && (
            <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#27272A]">
              <h3 className="text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA] tracking-wide mb-1.5">
                Relevant Coursework
              </h3>
              <div className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                {profile.identity.coursework.join(' · ')}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
