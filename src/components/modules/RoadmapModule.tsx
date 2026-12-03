import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  HelpCircle,
  ArrowUpRight,
  Compass,
} from 'lucide-react';
import { CAREER_TRACKS } from '../../data/mockProfiles';
import {
  MilestoneHorizon,
  MilestoneStatus,
  ModuleId,
  RoadmapMilestone,
  StudentState,
} from '../../types/careeros';

interface RoadmapModuleProps {
  profile: StudentState;
  onToggleMilestoneStatus: (id: string, nextStatus: MilestoneStatus) => void;
  onAddMilestone: (milestone: Omit<RoadmapMilestone, 'id'>) => void;
  onNavigateModule: (id: ModuleId) => void;
  onAskAgent: (prompt: string) => void;
}

const HORIZONS: MilestoneHorizon[] = [
  'Current Sprint',
  'Next 30 Days',
  'Semester Goal',
];

const PHASE_LABELS: Record<MilestoneHorizon, string> = {
  'Current Sprint': 'Phase 01 · Current Sprint',
  'Next 30 Days': 'Phase 02 · Next 30 Days',
  'Semester Goal': 'Phase 03 · Semester Goal',
};

export const RoadmapModule: React.FC<RoadmapModuleProps> = ({
  profile,
  onToggleMilestoneStatus,
  onAddMilestone,
  onNavigateModule,
  onAskAgent,
}) => {
  const [horizonFilter, setHorizonFilter] = useState<MilestoneHorizon | 'All'>(
    'All'
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newHorizon, setNewHorizon] = useState<MilestoneHorizon>('Current Sprint');
  const [newHours, setNewHours] = useState('4');
  const [newModule, setNewModule] = useState<ModuleId>('build');
  const [newUnlocks, setNewUnlocks] = useState('');

  const activeTrack = CAREER_TRACKS.find((t) => t.id === profile.targetTrack);
  const visibleHorizons = horizonFilter === 'All' ? HORIZONS : [horizonFilter];
  const doneCount = profile.milestones.filter((m) => m.status === 'done').length;
  const totalHoursLeft = profile.milestones
    .filter((m) => m.status !== 'done')
    .reduce((acc, m) => acc + m.hours, 0);

  const cycleStatus = (current: MilestoneStatus): MilestoneStatus => {
    if (current === 'done') return 'todo';
    return 'done';
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddMilestone({
      title: newTitle.trim(),
      horizon: newHorizon,
      status: 'todo',
      hours: Math.max(1, Number(newHours) || 3),
      connectedModule: newModule,
      unlocks: newUnlocks.trim() || 'Cross-Module Readiness Boost',
      whyMatters: 'Custom milestone added to sharpen execution focus this term.',
    });
    setNewTitle('');
    setNewUnlocks('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E7] dark:border-[#27272A]">
        <div>
          <div className="text-xs font-semibold text-[#B45309] dark:text-[#F59E0B] mb-1">
            02. Roadmap · Phased Execution Timeline
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#FAFAFA] text-balance">
            What&apos;s next on your path
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
            <span className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA] font-medium">
              {doneCount}/{profile.milestones.length}
            </span>{' '}
            nodes completed
            <span className="mx-2 text-[#52525B] dark:text-[#71717A]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA] font-medium">
              {totalHoursLeft}h
            </span>{' '}
            remaining
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            aria-expanded={showAddForm}
            onClick={() => setShowAddForm((prev) => !prev)}
            className="px-3.5 py-2 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Milestone</span>
          </button>
        </div>
      </div>

      {/* North Star Alignment Strip */}
      <div className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Compass className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
          <div className="min-w-0 text-xs">
            <span className="text-[#52525B] dark:text-[#A1A1AA] mr-1.5">North Star Track:</span>
            <span className="font-semibold text-[#18181B] dark:text-[#FAFAFA]">
              {activeTrack?.name ?? 'Select Track'}
            </span>
            <span className="mx-2 text-[#52525B] dark:text-[#71717A]" aria-hidden="true">
              ·
            </span>
            <span
              className={
                profile.calibration.trackLocked
                  ? 'text-[#15803D] dark:text-emerald-400 font-medium'
                  : 'text-[#B45309] dark:text-[#F59E0B] font-medium'
              }
            >
              {profile.calibration.trackLocked ? 'Locked' : 'Unlocked Draft'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateModule('discover')}
          className="text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] whitespace-nowrap self-start sm:self-auto rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
        >
          Recalibrate in Discover →
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#F4F2ED] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md">
          {(['All', ...HORIZONS] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={horizonFilter === tab}
              onClick={() => setHorizonFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                horizonFilter === tab
                  ? 'bg-[#FFFFFF] dark:bg-[#222226] text-[#18181B] dark:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#3F3F46]'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-transparent'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onAskAgent(
              'Review my pending milestones and explain which node unlocks the biggest Readiness jump.'
            )
          }
          className="text-xs font-semibold text-[#B45309] dark:text-[#F59E0B] hover:text-[#92400E] dark:hover:text-[#FBBF24] transition-colors whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
        >
          Prioritize with Career Agent →
        </button>
      </div>

      {/* Inline Add Milestone Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-5 space-y-4"
        >
          <div className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA]">
            New Roadmap Node
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="roadmap-milestone-title"
                className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1"
              >
                Milestone Title
              </label>
              <input
                id="roadmap-milestone-title"
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Deploy REST API with rate limiting on Railway"
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#52525B] dark:placeholder:text-[#A1A1AA] focus:border-[#B45309] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="roadmap-milestone-phase"
                className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1"
              >
                Phase
              </label>
              <select
                id="roadmap-milestone-phase"
                value={newHorizon}
                onChange={(e) => setNewHorizon(e.target.value as MilestoneHorizon)}
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] focus:border-[#B45309] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              >
                {HORIZONS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="roadmap-milestone-hours"
                className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1"
              >
                Est. Hours
              </label>
              <input
                id="roadmap-milestone-hours"
                type="number"
                min={1}
                max={60}
                value={newHours}
                onChange={(e) => setNewHours(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] font-mono focus:border-[#B45309] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="roadmap-milestone-stage"
                className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1"
              >
                Connected Stage
              </label>
              <select
                id="roadmap-milestone-stage"
                value={newModule}
                onChange={(e) => setNewModule(e.target.value as ModuleId)}
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] focus:border-[#B45309] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              >
                <option value="learn">03. Learn &amp; Upskill</option>
                <option value="build">04. Build &amp; Showcase</option>
                <option value="opportunities">05. Opportunities</option>
                <option value="identity">06. Professional Identity</option>
                <option value="jobs">07. Internships &amp; Jobs</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="roadmap-milestone-unlocks"
                className="block text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1"
              >
                What This Unlocks
              </label>
              <input
                id="roadmap-milestone-unlocks"
                type="text"
                value={newUnlocks}
                onChange={(e) => setNewUnlocks(e.target.value)}
                placeholder="e.g. Backend SWE Internships"
                className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#52525B] dark:placeholder:text-[#A1A1AA] focus:border-[#B45309] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#D97706] hover:bg-[#F59E0B] text-[#18181B] text-xs font-semibold rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            >
              Save Milestone
            </button>
          </div>
        </form>
      )}

      {/* Visual Phased Node Timeline */}
      <div className="space-y-8">
        {visibleHorizons.map((horizon) => {
          const items = profile.milestones.filter((m) => m.horizon === horizon);
          const phaseDone = items.filter((i) => i.status === 'done').length;

          return (
            <section key={horizon} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="font-display text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                  {PHASE_LABELS[horizon]}
                </h2>
                <span className="font-mono text-xs text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                  {phaseDone}/{items.length} nodes complete
                </span>
              </div>

              {items.length === 0 ? (
                <div className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-6 text-center text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  No nodes scheduled in {horizon}. Click &ldquo;Add Milestone&rdquo; to plan this phase.
                </div>
              ) : (
                <div className="relative pl-6 space-y-3">
                  {/* Vertical Timeline Spine */}
                  <div
                    className="absolute left-[11px] top-4 bottom-4 w-px bg-[#E4E4E7] dark:bg-[#27272A]"
                    aria-hidden="true"
                  />

                  {items.map((item) => {
                    const isDone = item.status === 'done';
                    const isInProgress = item.status === 'in_progress';

                    return (
                      <div key={item.id} className="relative">
                        {/* Timeline Node Marker */}
                        <button
                          type="button"
                          onClick={() =>
                            onToggleMilestoneStatus(item.id, cycleStatus(item.status))
                          }
                          aria-label={`Toggle completion of ${item.title}`}
                          aria-pressed={isDone}
                          className={`absolute -left-6 top-4 w-6 h-6 rounded-full border flex items-center justify-center transition-colors bg-[#FFFFFF] dark:bg-[#18181B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                            isDone
                              ? 'border-[#15803D] dark:border-emerald-500 text-[#15803D] dark:text-emerald-400'
                              : isInProgress
                              ? 'border-[#B45309] dark:border-[#F59E0B] text-[#B45309] dark:text-[#F59E0B]'
                              : 'border-[#D4D4D8] dark:border-[#3F3F46] text-[#52525B] dark:text-[#A1A1AA] hover:border-[#B45309]'
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          ) : isInProgress ? (
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Circle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>

                        {/* Node Card */}
                        <div
                          className={`border rounded-lg px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                            isDone
                              ? 'border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6]/60 dark:bg-[#18181B]/60'
                              : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E4E4E7] dark:border-[#27272A] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <input
                                id={`milestone-cb-${item.id}`}
                                type="checkbox"
                                checked={isDone}
                                onChange={() =>
                                  onToggleMilestoneStatus(
                                    item.id,
                                    isDone ? 'todo' : 'done'
                                  )
                                }
                                className="accent-[#B45309] dark:accent-[#D97706] cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                                aria-label={`Check off ${item.title}`}
                              />
                              <label
                                htmlFor={`milestone-cb-${item.id}`}
                                className={`text-sm font-medium leading-snug cursor-pointer ${
                                  isDone
                                    ? 'line-through text-[#52525B] dark:text-[#A1A1AA]'
                                    : 'text-[#18181B] dark:text-[#FAFAFA]'
                                }`}
                              >
                                {item.title}
                              </label>
                            </div>

                            <div className="mt-1.5 pl-6 text-xs text-[#52525B] dark:text-[#A1A1AA] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span
                                className={
                                  isDone
                                    ? 'text-[#15803D] dark:text-emerald-400 font-medium'
                                    : isInProgress
                                    ? 'text-[#B45309] dark:text-[#F59E0B] font-medium'
                                    : ''
                                }
                              >
                                {isDone
                                  ? 'Completed'
                                  : isInProgress
                                  ? 'In Progress'
                                  : 'Queued'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{item.hours}h</span>
                              <span aria-hidden="true">·</span>
                              <span>Unlocks: {item.unlocks}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pl-6 md:pl-0 shrink-0">
                            <button
                              type="button"
                              onClick={() => onNavigateModule(item.connectedModule)}
                              className="px-2.5 py-1 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#111113] hover:bg-[#F4F2ED] dark:hover:bg-[#222226] text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded transition-colors flex items-center gap-1 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                            >
                              <span>Open {item.connectedModule}</span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onAskAgent(
                                  `Explain why "${item.title}" matters for my ${activeTrack?.name ?? ''} North Star right now.`
                                )
                              }
                              className="px-2.5 py-1 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:border-[#B45309] text-[11px] font-medium text-[#18181B] dark:text-[#FAFAFA] rounded transition-colors flex items-center gap-1 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                            >
                              <HelpCircle className="w-3 h-3 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
                              <span>Why?</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
