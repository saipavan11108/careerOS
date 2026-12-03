import React, { useEffect, useState } from 'react';
import {
  Check,
  Lock,
  Unlock,
  ArrowRight,
  Loader2,
  Activity,
  ChevronRight,
  ChevronLeft,
  Timer,
  Flame,
  RotateCcw,
} from 'lucide-react';
import {
  CAREER_TRACKS,
  CRISIS_CHOICES,
  INTEREST_OPTIONS,
  SKILL_CATALOG,
} from '../../data/mockProfiles';
import { CrisisChoice, StudentState, TrackId } from '../../types/careeros';
import { computeTrackFitBreakdown } from '../../utils/readiness';

interface DiscoverModuleProps {
  profile: StudentState;
  isLiveN8n: boolean;
  isRunningDiagnostic: boolean;
  lastDiagnosticOutput: string | null;
  onUpdateCalibration: (patch: Partial<StudentState['calibration']>) => void;
  onToggleSkillProficiency: (skillName: string) => void;
  onSelectTrack: (trackId: TrackId, lock: boolean) => void;
  onRunDiagnostic: () => void;
  onAskAgent: (prompt: string) => void;
  onNavigateRoadmap: () => void;
}

type DiagnosticStep = 1 | 2 | 3;
type DiscoverMode = 'diagnostic' | 'crisis';

export const DiscoverModule: React.FC<DiscoverModuleProps> = ({
  profile,
  isLiveN8n,
  isRunningDiagnostic,
  lastDiagnosticOutput,
  onUpdateCalibration,
  onToggleSkillProficiency,
  onSelectTrack,
  onRunDiagnostic,
  onAskAgent,
  onNavigateRoadmap,
}) => {
  const [step, setStep] = useState<DiagnosticStep>(1);
  const [mode, setMode] = useState<DiscoverMode>('diagnostic');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [crisisActive, setCrisisActive] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<CrisisChoice | null>(null);
  const [decisionTimeUsed, setDecisionTimeUsed] = useState<number | null>(null);

  useEffect(() => {
    if (mode !== 'crisis' || !crisisActive || selectedChoice) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, crisisActive, selectedChoice]);

  const handleOpenCrisisMode = () => {
    setMode('crisis');
    if (!selectedChoice) {
      setSecondsLeft(60);
      setCrisisActive(true);
    }
  };

  const handleResetCrisis = () => {
    setSelectedChoice(null);
    setDecisionTimeUsed(null);
    setSecondsLeft(60);
    setCrisisActive(true);
  };

  const handlePickCrisisChoice = (choice: CrisisChoice) => {
    const elapsed = Math.max(1, 60 - secondsLeft);
    setSelectedChoice(choice);
    setDecisionTimeUsed(elapsed);
    setCrisisActive(false);
    onUpdateCalibration(choice.calibrationPatch);
    onSelectTrack(choice.trackId, true);
  };

  const rankedTracks = [...CAREER_TRACKS]
    .map((track) => ({
      track,
      breakdown: computeTrackFitBreakdown(
        profile.calibration,
        profile.skills,
        track
      ),
    }))
    .sort((a, b) => b.breakdown.overall - a.breakdown.overall)
    .slice(0, 3);

  const topTrack = rankedTracks[0];
  const selectedInterests = profile.calibration.interests ?? [];

  const toggleInterest = (interestId: string) => {
    const exists = selectedInterests.includes(interestId);
    const next = exists
      ? selectedInterests.filter((id) => id !== interestId)
      : [...selectedInterests, interestId];
    onUpdateCalibration({ interests: next });
  };

  const getSkillLevel = (name: string): number => {
    return (
      profile.skills.find((s) => s.name.toLowerCase() === name.toLowerCase())
        ?.level ?? 0
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E4E7] dark:border-[#27272A]">
        <div>
          <div className="text-xs font-semibold text-[#B45309] dark:text-[#F59E0B] mb-1">
            01. Discover · Clarity Engine
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] dark:text-[#FAFAFA] text-balance">
            Calibrate your North Star track
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] mt-1.5">
            Complete the 3-step diagnostic or test drive a 60-second engineering crisis to generate ranked tracks and lock your Roadmap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRunDiagnostic}
            disabled={isRunningDiagnostic}
            className="px-3.5 py-2 bg-[#D97706] hover:bg-[#F59E0B] text-[#18181B] text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            {isRunningDiagnostic ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {isRunningDiagnostic
                ? 'Running Diagnostic...'
                : isLiveN8n
                ? 'Run Diagnostic (n8n)'
                : 'Generate Fit Report'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onAskAgent(
                `Review my 3-step diagnostic (${selectedInterests.join(', ')} | ${profile.calibration.systemsVsProduct}/100 product) and explain why ${topTrack.track.name} ranks #1.`
              )
            }
            className="px-3.5 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:bg-[#F4F2ED] dark:hover:bg-[#222226] text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          >
            Ask Agent
          </button>

          {profile.calibration.trackLocked && (
            <button
              type="button"
              onClick={onNavigateRoadmap}
              className="px-3.5 py-2 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            >
              <span>View Roadmap</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {lastDiagnosticOutput && (
        <div className="bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg px-4 py-3 text-xs text-[#18181B] dark:text-[#FAFAFA]">
          <span className="font-semibold text-[#B45309] dark:text-[#F59E0B] mr-2">Diagnostic Summary:</span>
          <span>{lastDiagnosticOutput}</span>
        </div>
      )}

      {/* Main 2-column 3-Step Diagnostic / Crisis Simulator + Top 3 Ranked Tracks */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive 3-Step Diagnostic OR 60s Crisis Simulator */}
        <section className="xl:col-span-5 bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg overflow-hidden">
          {/* Mode Toggle Bar */}
          <div className="px-4 py-2.5 border-b border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#111113] flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 p-0.5 bg-[#F4F2ED] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-md w-full">
              <button
                type="button"
                aria-pressed={mode === 'diagnostic'}
                onClick={() => setMode('diagnostic')}
                className={`flex-1 py-1.5 px-2 text-[11px] font-medium rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                  mode === 'diagnostic'
                    ? 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#18181B] dark:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#3F3F46]'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] border border-transparent'
                }`}
              >
                3-Step Diagnostic
              </button>
              <button
                type="button"
                aria-pressed={mode === 'crisis'}
                onClick={handleOpenCrisisMode}
                className={`flex-1 py-1.5 px-2 text-[11px] font-semibold rounded transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                  mode === 'crisis'
                    ? 'bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113]'
                    : 'text-[#92400E] dark:text-[#F59E0B] hover:text-[#78350F] dark:hover:text-[#FBBF24] border border-transparent'
                }`}
              >
                <Flame className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Test Drive a Role (60s Crisis Challenge)</span>
              </button>
            </div>
          </div>

          {mode === 'crisis' ? (
            <div className="p-5 space-y-4">
              {/* Crisis Header + Countdown */}
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-[#B45309] dark:text-[#F59E0B] uppercase tracking-wider">
                    Live Incident Simulation
                  </div>
                  <h2 className="font-display text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA] mt-0.5">
                    Tuesday 11:42 PM · Production Alert
                  </h2>
                </div>
                <div
                  className={`px-2.5 py-1 rounded border font-mono text-xs font-semibold tabular-nums flex items-center gap-1.5 shrink-0 ${
                    secondsLeft <= 15 && !selectedChoice
                      ? 'bg-[#FEF2F2] dark:bg-red-950/40 border-[#DC2626]/30 dark:border-red-500/40 text-[#B91C1C] dark:text-red-300'
                      : 'bg-[#FAF9F6] dark:bg-[#111113] border-[#E4E4E7] dark:border-[#27272A] text-[#18181B] dark:text-[#FAFAFA]'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
                  <span>{String(secondsLeft).padStart(2, '0')}s</span>
                </div>
              </div>

              <div className="bg-[#FAF9F6] dark:bg-[#222226] border border-[#E4E4E7] dark:border-[#27272A] rounded-md p-3.5 text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                Your campus startup&apos;s release just spiked traffic 6x. Checkout API p99 latency jumped to <span className="font-mono text-[#18181B] dark:text-[#FAFAFA] font-semibold">4.2s</span>, user onboarding dropped <span className="font-mono text-[#18181B] dark:text-[#FAFAFA] font-semibold">38%</span>, and AI search answers started timing out. What do you tackle in the next 15 minutes?
              </div>

              {selectedChoice ? (
                <div className="bg-[#FAF9F6] dark:bg-[#222226] border border-[#B45309] dark:border-[#D97706] rounded-md p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#15803D] dark:text-emerald-400 uppercase tracking-wide">
                      Builder Archetype Unlocked · Locked Roadmap
                    </span>
                    {decisionTimeUsed !== null && (
                      <span className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                        Resolved in {decisionTimeUsed}s
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-[#18181B] dark:text-[#FAFAFA]">
                      {selectedChoice.archetype}
                    </h3>
                    <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1 leading-relaxed">
                      {selectedChoice.archetypeSummary}
                    </p>
                  </div>

                  <div className="text-xs bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-[#52525B] dark:text-[#A1A1AA]">Locked North Star:</span>
                    <span className="font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                      {CAREER_TRACKS.find((t) => t.id === selectedChoice.trackId)?.name}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleResetCrisis}
                      className="px-3 py-1.5 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:bg-[#F4F2ED] dark:hover:bg-[#111113] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded-md transition-colors flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Replay 60s Challenge</span>
                    </button>
                    <button
                      type="button"
                      onClick={onNavigateRoadmap}
                      className="px-3.5 py-1.5 bg-[#18181B] dark:bg-[#FAFAFA] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                    >
                      <span>Open Locked Roadmap</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
                    Pick 1 tactical move to reveal your Builder Archetype &amp; lock Roadmap:
                  </div>
                  {CRISIS_CHOICES.map((choice, idx) => (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => handlePickCrisisChoice(choice)}
                      className="w-full text-left px-3.5 py-3 rounded-md border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] hover:bg-[#FAF9F6] dark:hover:bg-[#222226] hover:border-[#B45309] dark:hover:border-[#F59E0B] transition-colors space-y-1 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA] group-hover:text-[#B45309] dark:group-hover:text-[#F59E0B] transition-colors">
                          {idx + 1}. {choice.label}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#B45309] dark:group-hover:text-[#F59E0B] shrink-0" aria-hidden="true" />
                      </div>
                      <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                        {choice.actionDetail}
                      </div>
                    </button>
                  ))}
                  {secondsLeft === 0 && (
                    <div className="text-[11px] text-[#B45309] dark:text-[#F59E0B] font-medium flex items-center justify-between pt-1">
                      <span>Clock hit 00s — pick your instinct move to lock your track.</span>
                      <button
                        type="button"
                        onClick={handleResetCrisis}
                        className="underline hover:text-[#92400E] dark:hover:text-[#FBBF24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 rounded"
                      >
                        Reset 60s
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Stepper Header */}
              <div className="grid grid-cols-3 border-b border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#111113]">
                {(
                  [
                    { num: 1 as const, label: '01. Interests' },
                    { num: 2 as const, label: '02. Skills' },
                    { num: 3 as const, label: '03. Work Style' },
                  ] as const
                ).map((s) => {
                  const active = step === s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      aria-current={active ? 'step' : undefined}
                      onClick={() => setStep(s.num)}
                      className={`py-3 px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                        active
                          ? 'border-[#B45309] dark:border-[#D97706] text-[#18181B] dark:text-[#FAFAFA] bg-[#FFFFFF] dark:bg-[#18181B]'
                          : 'border-transparent text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>

              <div className="p-5 space-y-5">
                {step === 1 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                        Step 1: What problems excite you?
                      </h2>
                      <span className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                        {selectedInterests.length} selected
                      </span>
                    </div>

                    <div className="space-y-2">
                      {INTEREST_OPTIONS.map((opt) => {
                        const checked = selectedInterests.includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={checked}
                            onClick={() => toggleInterest(opt.id)}
                            className={`w-full text-left px-3.5 py-2.5 rounded-md border transition-colors flex items-start justify-between gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                              checked
                                ? 'bg-[#FAF9F6] dark:bg-[#222226] border-[#B45309] dark:border-[#D97706]'
                                : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E4E4E7] dark:border-[#27272A] hover:bg-[#FAF9F6] dark:hover:bg-[#222226]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                                {opt.label}
                              </div>
                              <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                                {opt.detail}
                              </div>
                            </div>
                            <div
                              aria-hidden="true"
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                                checked
                                  ? 'bg-[#D97706] border-[#D97706] text-[#18181B]'
                                  : 'border-[#D4D4D8] dark:border-[#3F3F46] bg-[#FFFFFF] dark:bg-[#111113]'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" aria-hidden="true" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

            {step === 2 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                    Step 2: Select your current skills
                  </h2>
                  <span className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                    {profile.skills.filter((s) => s.level >= 55).length} active
                  </span>
                </div>
                <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                  Click skills you already use comfortably (≥55% proficiency) to calibrate Skill Overlap and unlock matching builds.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SKILL_CATALOG.map((skillName) => {
                    const level = getSkillLevel(skillName);
                    const isKnown = level >= 55;
                    return (
                      <button
                        key={skillName}
                        type="button"
                        aria-pressed={isKnown}
                        onClick={() => onToggleSkillProficiency(skillName)}
                        className={`px-3 py-2 rounded-md border text-left transition-colors flex items-center justify-between gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                          isKnown
                            ? 'bg-[#18181B] dark:bg-[#FAFAFA] border-[#18181B] dark:border-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113]'
                            : 'bg-[#FAF9F6] dark:bg-[#222226] border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA] hover:border-[#B45309] dark:hover:border-[#F59E0B] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
                        }`}
                      >
                        <span className="text-xs font-medium truncate">{skillName}</span>
                        <span
                          className={`font-mono text-[10px] tabular-nums shrink-0 ${
                            isKnown ? 'text-[#FDE68A] dark:text-[#92400E] font-semibold' : 'text-[#52525B] dark:text-[#A1A1AA]'
                          }`}
                        >
                          {isKnown ? `${level}%` : '+'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                    Step 3: Calibrate work style
                  </h2>
                  <span className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                    {profile.calibration.trackLocked ? 'Locked' : 'Drafting'}
                  </span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="slider-systems-product" className="sr-only">
                      Low-Level Systems vs User-Facing Product
                    </label>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#52525B] dark:text-[#A1A1AA]">Low-Level Systems</span>
                      <span className="font-mono font-medium text-[#18181B] dark:text-[#FAFAFA] tabular-nums">
                        {profile.calibration.systemsVsProduct}
                      </span>
                      <span className="text-[#52525B] dark:text-[#A1A1AA]">User-Facing Product</span>
                    </div>
                    <input
                      id="slider-systems-product"
                      type="range"
                      min={0}
                      max={100}
                      value={profile.calibration.systemsVsProduct}
                      onChange={(e) =>
                        onUpdateCalibration({ systemsVsProduct: Number(e.target.value) })
                      }
                      className="w-full accent-[#B45309] dark:accent-[#D97706] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                      aria-label="Low-Level Systems vs User-Facing Product"
                    />
                  </div>

                  <div>
                    <label htmlFor="slider-theory-shipping" className="sr-only">
                      Research and Theory vs Rapid Shipping
                    </label>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#52525B] dark:text-[#A1A1AA]">Research &amp; Theory</span>
                      <span className="font-mono font-medium text-[#18181B] dark:text-[#FAFAFA] tabular-nums">
                        {profile.calibration.theoryVsShipping}
                      </span>
                      <span className="text-[#52525B] dark:text-[#A1A1AA]">Rapid Shipping</span>
                    </div>
                    <input
                      id="slider-theory-shipping"
                      type="range"
                      min={0}
                      max={100}
                      value={profile.calibration.theoryVsShipping}
                      onChange={(e) =>
                        onUpdateCalibration({ theoryVsShipping: Number(e.target.value) })
                      }
                      className="w-full accent-[#B45309] dark:accent-[#D97706] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                      aria-label="Research and Theory vs Rapid Shipping"
                    />
                  </div>

                  <div>
                    <label htmlFor="slider-solo-team" className="sr-only">
                      Solo Deep Focus vs Cross-Functional Team
                    </label>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#52525B] dark:text-[#A1A1AA]">Solo Deep Focus</span>
                      <span className="font-mono font-medium text-[#18181B] dark:text-[#FAFAFA] tabular-nums">
                        {profile.calibration.soloVsTeam}
                      </span>
                      <span className="text-[#52525B] dark:text-[#A1A1AA]">Cross-Functional Team</span>
                    </div>
                    <input
                      id="slider-solo-team"
                      type="range"
                      min={0}
                      max={100}
                      value={profile.calibration.soloVsTeam}
                      onChange={(e) =>
                        onUpdateCalibration({ soloVsTeam: Number(e.target.value) })
                      }
                      className="w-full accent-[#B45309] dark:accent-[#D97706] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                      aria-label="Solo Deep Focus vs Cross-Functional Team"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A]">
                  <label
                    htmlFor="curiosity-notes"
                    className="block text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] mb-1.5"
                  >
                    Semester Focus Notes
                  </label>
                  <textarea
                    id="curiosity-notes"
                    rows={2}
                    value={profile.calibration.curiosityNotes}
                    onChange={(e) =>
                      onUpdateCalibration({ curiosityNotes: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] rounded-md text-[#18181B] dark:text-[#FAFAFA] leading-relaxed focus:border-[#B45309] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                  />
                </div>
              </div>
            )}

            {/* Stepper Footer Navigation */}
            <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as DiagnosticStep) : s))}
                className="px-3 py-1.5 border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] rounded-md hover:bg-[#FAF9F6] dark:hover:bg-[#222226] transition-colors flex items-center gap-1 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s < 3 ? ((s + 1) as DiagnosticStep) : s))}
                  className="px-3.5 py-1.5 bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113] text-xs font-medium rounded-md hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                >
                  <span>Next Step</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRunDiagnostic}
                  disabled={isRunningDiagnostic}
                  className="px-3.5 py-1.5 bg-[#D97706] text-[#18181B] text-xs font-semibold rounded-md hover:bg-[#F59E0B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                >
                  {isRunningDiagnostic ? 'Analyzing...' : 'Refresh Top 3 Tracks'}
                </button>
              )}
            </div>
          </div>
          </>
          )}
        </section>

        {/* Right: Top 3 Ranked Tracks with Fit Breakdown */}
        <section className="xl:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="font-display text-base font-semibold text-[#18181B] dark:text-[#FAFAFA]">
              Top 3 Ranked Career Tracks
            </h2>
            <span className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              {profile.calibration.crisisArchetype ? (
                <>
                  Archetype:{' '}
                  <span className="font-semibold text-[#B45309] dark:text-[#F59E0B]">
                    {profile.calibration.crisisArchetype}
                  </span>
                </>
              ) : (
                'Selecting a North Star tailors Modules 2–7'
              )}
            </span>
          </div>

          <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg overflow-hidden">
            {rankedTracks.map(({ track, breakdown }, index) => {
              const isActive = profile.targetTrack === track.id;
              const isLockedHere = isActive && profile.calibration.trackLocked;

              return (
                <div
                  key={track.id}
                  className={`p-5 transition-colors ${
                    isLockedHere
                      ? 'bg-[#FAF9F6] dark:bg-[#222226]'
                      : isActive
                      ? 'bg-[#FAF9F6]/60 dark:bg-[#222226]/60'
                      : 'bg-[#FFFFFF] dark:bg-[#18181B]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                        <span className="font-mono font-semibold text-[#18181B] dark:text-[#FAFAFA] tabular-nums">
                          #{index + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#B45309] dark:text-[#F59E0B] font-semibold">
                          {breakdown.overall}% Overall Fit
                        </span>
                        {isLockedHere && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#15803D] dark:text-emerald-400">
                              Locked North Star
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-base font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                        {track.name}
                      </h3>
                      <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
                        {track.tagline}
                      </p>

                      {/* Fit Breakdown Grid */}
                      <div className="grid grid-cols-3 gap-3 pt-2 pb-1">
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-[#52525B] dark:text-[#A1A1AA] mb-1">
                            <span>Interests</span>
                            <span className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA]">
                              {breakdown.interestFit}%
                            </span>
                          </div>
                          <div className="h-1 bg-[#F4F2ED] dark:bg-[#222226] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#D97706]"
                              style={{ width: `${breakdown.interestFit}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[11px] text-[#52525B] dark:text-[#A1A1AA] mb-1">
                            <span>Skill Overlap</span>
                            <span className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA]">
                              {breakdown.skillFit}%
                            </span>
                          </div>
                          <div className="h-1 bg-[#F4F2ED] dark:bg-[#222226] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#18181B] dark:bg-[#FAFAFA]"
                              style={{ width: `${breakdown.skillFit}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[11px] text-[#52525B] dark:text-[#A1A1AA] mb-1">
                            <span>Work Style</span>
                            <span className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA]">
                              {breakdown.workStyleFit}%
                            </span>
                          </div>
                          <div className="h-1 bg-[#F4F2ED] dark:bg-[#222226] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#52525B] dark:bg-[#71717A]"
                              style={{ width: `${breakdown.workStyleFit}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-1 text-xs text-[#52525B] dark:text-[#A1A1AA] flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-[#52525B] dark:text-[#A1A1AA]">Core skills:</span>
                        {track.coreSkills.map((skill, idx) => (
                          <React.Fragment key={skill}>
                            <span className="font-medium text-[#18181B] dark:text-[#FAFAFA]">{skill}</span>
                            {idx < track.coreSkills.length - 1 && (
                              <span className="text-[#52525B] dark:text-[#71717A]" aria-hidden="true">
                                ·
                              </span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>

                      <div className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                        Target roles: {track.targetRoles.join(' / ')}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      <button
                        type="button"
                        aria-pressed={isLockedHere}
                        onClick={() => onSelectTrack(track.id, !isLockedHere)}
                        className={`px-3.5 py-2 rounded-md text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                          isLockedHere
                            ? 'bg-[#D97706] text-[#18181B] font-semibold hover:bg-[#F59E0B]'
                            : 'bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113] font-medium hover:bg-[#27272A] dark:hover:bg-[#E4E4E7]'
                        }`}
                      >
                        {isLockedHere ? (
                          <>
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Locked North Star</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lock as North Star</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
