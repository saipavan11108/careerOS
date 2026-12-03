import React, { useState } from 'react';
import { Check, Search, BookOpen, ArrowRight, Hammer } from 'lucide-react';
import { StudentState } from '../../types/careeros';

interface LearnModuleProps {
  profile: StudentState;
  onToggleLearnItem: (id: string) => void;
  onAskAgent: (prompt: string) => void;
  onNavigateBuild: () => void;
  onNavigateJobs: () => void;
}

export const LearnModule: React.FC<LearnModuleProps> = ({
  profile,
  onToggleLearnItem,
  onAskAgent,
  onNavigateBuild,
  onNavigateJobs,
}) => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [query, setQuery] = useState('');

  const filteredItems = profile.learnQueue.filter((item) => {
    if (filter === 'pending' && item.completed) return false;
    if (filter === 'completed' && !item.completed) return false;
    if (
      query.trim() &&
      !item.title.toLowerCase().includes(query.toLowerCase()) &&
      !item.skillTag.toLowerCase().includes(query.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const completedCount = profile.learnQueue.filter((l) => l.completed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E7] dark:border-[#27272A]">
        <div>
          <div className="text-xs font-semibold text-[#B45309] dark:text-[#F59E0B] mb-1">
            03. Learn &amp; Upskill · Gap-Mapped Skill Cards
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#FAFAFA] text-balance">
            Close the exact gaps in your Roadmap
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
            Every skill card maps to a missing Roadmap gap. Marking a skill Completed unlocks concrete Proof-of-Work projects in Module 4.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNavigateBuild}
            className="px-3.5 py-2 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            <Hammer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Unlocked Builds</span>
          </button>
          <button
            type="button"
            onClick={onNavigateJobs}
            className="px-3.5 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:bg-[#F4F2ED] dark:hover:bg-[#222226] text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            <span>Job Match</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Live Skill Proficiency Strip */}
      <section className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA]">
            Live Skill Proficiency
          </h2>
          <span className="text-xs text-[#52525B] dark:text-[#A1A1AA] font-mono tabular-nums">
            {completedCount}/{profile.learnQueue.length} skills completed
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {profile.skills.slice(0, 8).map((skill) => (
            <div key={skill.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#18181B] dark:text-[#FAFAFA] truncate">{skill.name}</span>
                <span className="font-mono tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                  {skill.level}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#F4F2ED] dark:bg-[#222226] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    skill.level >= 70
                      ? 'bg-[#18181B] dark:bg-[#FAFAFA]'
                      : skill.level >= 55
                      ? 'bg-[#D97706]'
                      : 'bg-[#71717A] dark:bg-[#52525B]'
                  }`}
                  style={{ width: `${skill.level}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#F4F2ED] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md self-start">
          {(
            [
              { id: 'all', label: 'All Skill Cards' },
              { id: 'pending', label: 'Roadmap Gaps' },
              { id: 'completed', label: 'Completed' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                filter === tab.id
                  ? 'bg-[#FFFFFF] dark:bg-[#222226] text-[#18181B] dark:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#3F3F46]'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <label htmlFor="learn-search-input" className="sr-only">
            Filter skills or titles
          </label>
          <Search className="w-3.5 h-3.5 text-[#52525B] dark:text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            id="learn-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by skill or title..."
            aria-label="Filter by skill or title"
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] placeholder:text-[#52525B] dark:placeholder:text-[#A1A1AA] focus:border-[#B45309] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          />
        </div>
      </div>

      {/* Learn Cards List */}
      <section aria-labelledby="learn-cards-heading">
        <h2 id="learn-cards-heading" className="sr-only">
          Gap-Mapped Skill Cards
        </h2>
        <div className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#52525B] dark:text-[#A1A1AA]">
              No skill cards match your current filter.
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-[#FAF9F6]/60 dark:hover:bg-[#222226]/50 transition-colors"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    <span className="font-semibold text-[#B45309] dark:text-[#F59E0B]">{item.skillTag}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.format}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.provider}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA] font-medium">
                      Est. {item.durationHours}h
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA] flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-[#52525B] dark:text-[#A1A1AA] shrink-0" aria-hidden="true" />
                    <span>{item.title}</span>
                  </h3>

                  <div className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                    <span className="font-semibold text-[#18181B] dark:text-[#FAFAFA]">Why you need this: </span>
                    {item.whyMatters}
                  </div>

                  <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] flex flex-wrap items-center gap-x-3 gap-y-1">
                    {item.roadmapGap && (
                      <span>
                        Roadmap gap: <span className="text-[#18181B] dark:text-[#FAFAFA]">{item.roadmapGap}</span>
                      </span>
                    )}
                    {item.unlockedProjectTitle && (
                      <span>
                        {item.completed ? 'Unlocked in Build: ' : 'Unlocks in Build: '}
                        <button
                          type="button"
                          onClick={onNavigateBuild}
                          className="text-[#B45309] dark:text-[#F59E0B] hover:text-[#92400E] dark:hover:text-[#FBBF24] font-semibold underline-offset-2 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                        >
                          {item.unlockedProjectTitle}
                        </button>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAgent(
                        `Give me a focused study checklist for "${item.title}" (${item.skillTag}) so I can build "${item.unlockedProjectTitle ?? 'a real project'}" next.`
                      )
                    }
                    className="px-3 py-1.5 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#111113] hover:border-[#B45309] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                  >
                    Study Plan
                  </button>

                  <button
                    type="button"
                    aria-pressed={item.completed}
                    onClick={() => onToggleLearnItem(item.id)}
                    className={`px-3.5 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                      item.completed
                        ? 'bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113] font-medium hover:bg-[#27272A] dark:hover:bg-[#E4E4E7]'
                        : 'bg-[#D97706] text-[#18181B] font-semibold hover:bg-[#F59E0B]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{item.completed ? 'Completed' : 'Mark Completed'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
