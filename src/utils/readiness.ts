import {
  JobRole,
  MilestoneHorizon,
  ModuleId,
  ProjectItem,
  SkillProficiency,
  StudentProfileState,
  TrackOption,
  TrajectoryOptions,
} from '../types/career';

export const CAREER_TRACKS: TrackOption[] = [
  {
    id: 'fullstack-product',
    name: 'Product Builder (Full-Stack)',
    roleTitle: 'Product Builder',
    tagline: 'End-to-end web systems, APIs, and user-facing product craft.',
    weights: { systemsVsProduct: 80, theoryVsShipping: 88, soloVsTeam: 70 },
    interestTags: ['product-ui', 'distributed-backends', 'databases'],
    coreSkills: ['TypeScript', 'React', 'PostgreSQL', 'Node.js', 'REST APIs'],
    targetRoles: ['SWE Intern (Product)', 'Frontend Engineering Intern', 'Full-Stack Intern'],
  },
  {
    id: 'applied-ai',
    name: 'AI Systems Engineer',
    roleTitle: 'AI Systems Engineer',
    tagline: 'LLM pipelines, retrieval architectures, and evaluation harnesses.',
    weights: { systemsVsProduct: 55, theoryVsShipping: 52, soloVsTeam: 55 },
    interestTags: ['ai-pipelines', 'databases', 'product-ui'],
    coreSkills: ['Python', 'PyTorch', 'Vector Search', 'SQL', 'FastAPI'],
    targetRoles: ['ML Engineering Intern', 'Applied AI Intern', 'Data Systems Intern'],
  },
  {
    id: 'cloud-infra',
    name: 'Cloud Architect & Systems',
    roleTitle: 'Cloud Architect',
    tagline: 'High-throughput backends, containers, observability, and reliability.',
    weights: { systemsVsProduct: 20, theoryVsShipping: 65, soloVsTeam: 45 },
    interestTags: ['cloud-devops', 'distributed-backends', 'databases'],
    coreSkills: ['Go', 'Docker', 'PostgreSQL', 'Linux', 'System Design'],
    targetRoles: ['Backend SWE Intern', 'Infrastructure Intern', 'Site Reliability Intern'],
  },
  {
    id: 'embedded-robotics',
    name: 'Embedded & Robotics Engineer',
    roleTitle: 'Embedded Engineer',
    tagline: 'Firmware, real-time control loops, C++, and edge perception.',
    weights: { systemsVsProduct: 15, theoryVsShipping: 45, soloVsTeam: 60 },
    interestTags: ['embedded-edge', 'cloud-devops'],
    coreSkills: ['C++', 'Linux', 'Git & CLI', 'Python', 'RTOS'],
    targetRoles: ['Firmware Engineering Intern', 'Robotics Software Intern', 'Embedded Intern'],
  },
];

export interface TrackFitBreakdown {
  overall: number;
  interestFit: number;
  skillFit: number;
  workStyleFit: number;
}

export function computeTrackFit(
  calibration: StudentProfileState['calibration'],
  track: TrackOption
): number {
  const d1 = Math.abs(calibration.systemsVsProduct - track.weights.systemsVsProduct);
  const d2 = Math.abs(calibration.theoryVsShipping - track.weights.theoryVsShipping);
  const d3 = Math.abs(calibration.soloVsTeam - track.weights.soloVsTeam);
  const avgDiff = (d1 + d2 + d3) / 3;
  return Math.max(24, Math.min(98, Math.round(100 - avgDiff * 0.95)));
}

export function computeTrackFitBreakdown(
  calibration: StudentProfileState['calibration'],
  skills: StudentProfileState['skills'],
  track: TrackOption
): TrackFitBreakdown {
  const workStyleFit = computeTrackFit(calibration, track);

  const selectedInterests = calibration.interests ?? [];
  const interestMatches = track.interestTags.filter((tag) =>
    selectedInterests.includes(tag)
  ).length;
  const interestFit =
    selectedInterests.length === 0
      ? 55
      : Math.min(
          98,
          Math.round(
            38 + (interestMatches / Math.max(1, Math.min(selectedInterests.length, track.interestTags.length))) * 60
          )
        );

  const skillMap = new Map(skills.map((s) => [s.name.toLowerCase(), s.level]));
  const skillSum = track.coreSkills.reduce((acc, req) => {
    const lvl = skillMap.get(req.toLowerCase()) ?? 15;
    return acc + Math.min(100, lvl);
  }, 0);
  const skillFit = Math.max(
    22,
    Math.min(98, Math.round(skillSum / Math.max(1, track.coreSkills.length)))
  );

  const overall = Math.min(
    99,
    Math.round(interestFit * 0.4 + skillFit * 0.3 + workStyleFit * 0.3)
  );

  return { overall, interestFit, skillFit, workStyleFit };
}

export function computeJobMatchScore(
  profile: StudentProfileState,
  job: JobRole,
  trajectory?: TrajectoryOptions
): {
  score: number;
  projectedScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  projectsMet: boolean;
  missingProjectsCount: number;
  gapHeadline: string;
} {
  const skillMap = new Map(profile.skills.map((s) => [s.name.toLowerCase(), s.level]));
  const projectSkillSet = new Set<string>();
  const syncedProjects = profile.projects.filter((p) => p.syncedToIdentity);
  for (const p of profile.projects) {
    for (const s of p.stack) projectSkillSet.add(s.toLowerCase());
    for (const s of p.skillsDemonstrated) projectSkillSet.add(s.toLowerCase());
  }

  let simulatedProjectCount = syncedProjects.length;
  let trajectoryBonus = 0;

  if (trajectory?.shipAiProject) {
    simulatedProjectCount += 1;
    trajectoryBonus += job.trackId === 'applied-ai' ? 8 : 5;
    for (const sk of ['Python', 'Vector Search', 'REST APIs', 'PostgreSQL', 'TypeScript', 'FastAPI', 'SQL']) {
      projectSkillSet.add(sk.toLowerCase());
    }
  }

  if (trajectory?.twoHackathons) {
    simulatedProjectCount += 1;
    trajectoryBonus += 5;
    for (const sk of ['React', 'TypeScript', 'Node.js', 'REST APIs', 'Git & CLI']) {
      projectSkillSet.add(sk.toLowerCase());
    }
  }

  if (trajectory?.openSourcePr) {
    trajectoryBonus += 8;
    for (const sk of ['Git & CLI', 'Linux', 'Docker', 'System Design', 'Go', 'PostgreSQL', 'C++']) {
      projectSkillSet.add(sk.toLowerCase());
    }
  }

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of job.requiredSkills) {
    const level = skillMap.get(req.toLowerCase()) ?? 0;
    const provenInBuild = projectSkillSet.has(req.toLowerCase());
    if (level >= 55 || provenInBuild) {
      matchedSkills.push(req);
    } else {
      missingSkills.push(req);
    }
  }

  const skillRatio =
    job.requiredSkills.length > 0 ? matchedSkills.length / job.requiredSkills.length : 1;
  const projectRatio = Math.min(1, simulatedProjectCount / Math.max(1, job.minProjects));
  const missingProjectsCount = Math.max(0, job.minProjects - simulatedProjectCount);
  const trackBonus = profile.targetTrack === job.trackId ? 10 : 0;

  const raw = Math.round(skillRatio * 68 + projectRatio * 22 + trackBonus + trajectoryBonus);
  const score = Math.min(99, Math.max(12, raw));
  const projectsMet = simulatedProjectCount >= job.minProjects;

  // Projected score if top missing gap or missing project is closed
  const nextSkillRatio =
    job.requiredSkills.length > 0
      ? Math.min(1, (matchedSkills.length + (missingSkills.length > 0 ? 1 : 0)) / job.requiredSkills.length)
      : 1;
  const nextProjectRatio = Math.min(
    1,
    (simulatedProjectCount + (missingProjectsCount > 0 ? 1 : 0)) / Math.max(1, job.minProjects)
  );
  const projectedScore = Math.min(
    99,
    Math.max(score, Math.round(nextSkillRatio * 68 + nextProjectRatio * 22 + trackBonus + trajectoryBonus))
  );

  let gapHeadline = `${score}% Match — All core skills & project proof satisfied`;
  if (!projectsMet && missingSkills.length > 0) {
    gapHeadline = `${score}% Match — Build 1 ${missingSkills[0]} project in Module 4 to hit ${projectedScore}%`;
  } else if (!projectsMet) {
    gapHeadline = `${score}% Match — Ship ${missingProjectsCount} synced project${missingProjectsCount > 1 ? 's' : ''} in Module 4 to hit ${projectedScore}%`;
  } else if (missingSkills.length > 0) {
    gapHeadline = `${score}% Match — Close ${missingSkills[0]} in Module 3 (+Build proof) to hit ${projectedScore}%`;
  }

  return {
    score,
    projectedScore,
    matchedSkills,
    missingSkills,
    projectsMet,
    missingProjectsCount,
    gapHeadline,
  };
}

export function generateTailoredColdPitch(params: {
  kind: 'hackathon' | 'job';
  title: string;
  companyOrHost: string;
  categoryOrRole: string;
  requiredSkills?: string[];
  profile: StudentProfileState;
}): string {
  const { kind, title, companyOrHost, categoryOrRole, requiredSkills = [], profile } = params;

  // Prefer verified + synced Module 4 builds, then any verified build, then latest project
  const prioritized = [...profile.projects].sort((a, b) => {
    const score = (p: ProjectItem) =>
      (p.verifiedProof ? 4 : 0) + (p.syncedToIdentity ? 2 : 0) + (p.auditReport ? 2 : 0);
    return score(b) - score(a);
  });
  const anchorProject = prioritized[0];
  const secondaryProject = prioritized[1];

  const verifiedSkills = profile.skills
    .filter((s) => s.level >= 55)
    .sort((a, b) => b.level - a.level)
    .map((s) => s.name);

  const overlapSkills = requiredSkills.filter((req) =>
    verifiedSkills.some((v) => v.toLowerCase() === req.toLowerCase())
  );
  const stackMention = (
    overlapSkills.length > 0 ? overlapSkills : verifiedSkills
  )
    .slice(0, 3)
    .join(', ') || 'TypeScript, PostgreSQL';

  const shortProj = anchorProject
    ? anchorProject.title.split('—')[0].trim()
    : 'a production-benchmarked systems build';
  const metricClause = anchorProject
    ? `${anchorProject.metric}${anchorProject.auditReport ? ` (Architecture Score ${anchorProject.auditReport.architectureScore}/100)` : ''}`
    : 'verified end-to-end latency benchmarks';

  if (kind === 'hackathon') {
    const track = CAREER_TRACKS.find((t) => t.id === profile.targetTrack) ?? CAREER_TRACKS[0];
    return [
      `Hey team — I'm ${profile.name} (${profile.year} ${profile.major.replace('B.S. ', '')}), targeting ${title} (${categoryOrRole}) as a ${track.roleTitle}.`,
      `I recently shipped ${shortProj} (${metricClause}) using ${anchorProject ? anchorProject.stack.slice(0, 3).join(' + ') : stackMention}.`,
      `I can own the core ${stackMention} pipeline and live telemetry demo end-to-end so we ship a working deployment before judging.`,
      `Repo proof: ${anchorProject?.repoUrl || `https://${profile.identity.githubHandle}`} — open to teaming up for a 15-min scope sync?`,
    ].join('\n');
  }

  const secondClause = secondaryProject
    ? ` and ${secondaryProject.title.split('—')[0].trim()} (${secondaryProject.metric})`
    : '';

  return [
    `Hi ${companyOrHost} Engineering Team — I'm ${profile.name} (${profile.year} ${profile.major.replace('B.S. ', '')} at ${profile.identity.university}), applying for ${categoryOrRole}.`,
    `Most recently I built ${shortProj}, hitting ${metricClause}${secondClause} with ${stackMention}.`,
    `Because my recent builds directly mirror ${companyOrHost}'s stack, I can ramp quickly on production ${requiredSkills.slice(0, 2).join(' & ') || stackMention} workflows from week one.`,
    `Verified repo & live resume: ${anchorProject?.repoUrl || `https://${profile.identity.githubHandle}`} — would welcome a quick technical screen.`,
  ].join('\n');
}

export function getActiveRoadmapPhase(profile: StudentProfileState): MilestoneHorizon {
  const order: MilestoneHorizon[] = ['Current Sprint', 'Next 30 Days', 'Semester Goal'];
  for (const phase of order) {
    if (profile.milestones.some((m) => m.horizon === phase && m.status !== 'done')) {
      return phase;
    }
  }
  return 'Current Sprint';
}

export function assembleAutoIdentity(
  profile: StudentProfileState,
  tailoredRoleId?: string | null
): {
  headline: string;
  summary: string;
  prioritizedSkills: SkillProficiency[];
  prioritizedProjects: ProjectItem[];
  tailoredJob: JobRole | null;
} {
  const track = CAREER_TRACKS.find((t) => t.id === profile.targetTrack) ?? CAREER_TRACKS[0];
  const tailoredJob =
    (tailoredRoleId ? profile.jobs.find((j) => j.id === tailoredRoleId) : null) ?? null;

  const verifiedSkills = profile.skills.filter((s) => s.level >= 55);
  const syncedProjects = profile.projects.filter((p) => p.syncedToIdentity);
  const yearShort = profile.year.split(' ')[0];

  const reqSet = new Set((tailoredJob?.requiredSkills ?? []).map((r) => r.toLowerCase()));

  const prioritizedSkills = [...verifiedSkills].sort((a, b) => {
    const aReq = reqSet.has(a.name.toLowerCase()) ? 1 : 0;
    const bReq = reqSet.has(b.name.toLowerCase()) ? 1 : 0;
    if (aReq !== bReq) return bReq - aReq;
    return b.level - a.level;
  });

  const prioritizedProjects = [...syncedProjects].sort((a, b) => {
    if (!tailoredJob) return 0;
    const scoreProj = (p: ProjectItem) =>
      [...p.stack, ...p.skillsDemonstrated].filter((s) => reqSet.has(s.toLowerCase())).length;
    return scoreProj(b) - scoreProj(a);
  });

  const topSkillNames = prioritizedSkills.slice(0, 3).map((s) => s.name);
  const skillClause = topSkillNames.length > 0 ? topSkillNames.join(' · ') : track.coreSkills.slice(0, 2).join(' · ');
  const topProject = prioritizedProjects[0];

  const headline = tailoredJob
    ? `${profile.major.replace('B.S. ', '')} ${yearShort} · Targeting ${tailoredJob.company} ${tailoredJob.role.split('(')[0].trim()} · ${skillClause}`
    : `${profile.major.replace('B.S. ', '')} ${yearShort} · ${track.roleTitle} · ${skillClause}`;

  const projectPhrase = topProject
    ? ` Verified proof-of-work includes ${topProject.title.split('—')[0].trim()} (${topProject.metric}).`
    : ' Actively building and benchmarking portfolio proof-of-work.';

  const summary = tailoredJob
    ? `${profile.year} ${profile.major} candidate tailored for ${tailoredJob.company}'s ${tailoredJob.role}, bringing ${verifiedSkills.length} verified skills (${skillClause}) and ${syncedProjects.length} shipped project${syncedProjects.length === 1 ? '' : 's'}.${projectPhrase}`
    : `${profile.year} ${profile.major} student focused on ${track.name} with ${verifiedSkills.length} verified skills (${skillClause}) and ${syncedProjects.length} shipped build${syncedProjects.length === 1 ? '' : 's'}.${projectPhrase}`;

  return {
    headline,
    summary,
    prioritizedSkills,
    prioritizedProjects,
    tailoredJob,
  };
}

export interface ReadinessBreakdown {
  overall: number;
  discover: number;
  roadmap: number;
  learn: number;
  build: number;
  opportunities: number;
  identity: number;
  jobs: number;
}

export function computeReadinessBreakdown(profile: StudentProfileState): ReadinessBreakdown {
  const discover = profile.calibration.trackLocked ? 100 : 48;

  const totalMilestones = profile.milestones.length || 1;
  const doneMilestones = profile.milestones.filter((m) => m.status === 'done').length;
  const inProgressMilestones = profile.milestones.filter((m) => m.status === 'in_progress').length;
  const roadmap = Math.min(
    100,
    Math.round(((doneMilestones + inProgressMilestones * 0.4) / totalMilestones) * 100)
  );

  const totalLearn = profile.learnQueue.length || 1;
  const doneLearn = profile.learnQueue.filter((l) => l.completed).length;
  const learn = Math.round((doneLearn / totalLearn) * 100);

  const projectCount = profile.projects.length;
  const verifiedCount = profile.projects.filter((p) => p.verifiedProof).length;
  const build = Math.min(100, projectCount * 24 + verifiedCount * 10);

  const regOpps = profile.opportunities.filter((o) => o.registered).length;
  const opportunities = Math.min(100, 25 + regOpps * 35);

  const syncedProjects = profile.projects.filter((p) => p.syncedToIdentity).length;
  const hasHeadline = profile.identity.headline.trim().length > 12 ? 30 : 10;
  const hasSummary = profile.identity.summary.trim().length > 30 ? 25 : 10;
  const identity = Math.min(100, hasHeadline + hasSummary + syncedProjects * 22);

  const jobScores = profile.jobs.map((j) => computeJobMatchScore(profile, j).score);
  const topAvg =
    jobScores.length > 0
      ? Math.round(
          jobScores
            .sort((a, b) => b - a)
            .slice(0, 2)
            .reduce((acc, v) => acc + v, 0) / Math.min(2, jobScores.length)
        )
      : 0;
  const jobs = topAvg;

  const overall = Math.round(
    discover * 0.14 +
      roadmap * 0.18 +
      learn * 0.18 +
      build * 0.2 +
      opportunities * 0.08 +
      identity * 0.12 +
      jobs * 0.1
  );

  return {
    overall,
    discover,
    roadmap,
    learn,
    build,
    opportunities,
    identity,
    jobs,
  };
}

export function getModuleBadgeText(
  moduleId: ModuleId,
  profile: StudentProfileState,
  breakdown: ReadinessBreakdown
): string {
  switch (moduleId) {
    case 'discover':
      return profile.calibration.trackLocked ? 'Locked' : 'Unclear';
    case 'roadmap': {
      const done = profile.milestones.filter((m) => m.status === 'done').length;
      return `${done}/${profile.milestones.length}`;
    }
    case 'learn': {
      const done = profile.learnQueue.filter((l) => l.completed).length;
      return `${done}/${profile.learnQueue.length}`;
    }
    case 'build':
      return `${profile.projects.length} built`;
    case 'opportunities': {
      const reg = profile.opportunities.filter((o) => o.registered).length;
      return `${reg} active`;
    }
    case 'identity':
      return `${breakdown.identity}%`;
    case 'jobs': {
      const ready = profile.jobs.filter((j) => computeJobMatchScore(profile, j).score >= 70).length;
      return `${ready} ready`;
    }
  }
}

export function getNextBestAction(
  profile: StudentProfileState,
  activeModule: ModuleId
): {
  title: string;
  reason: string;
  targetModule: ModuleId;
  chipPrompt: string;
} {
  if (!profile.calibration.trackLocked) {
    return {
      title: 'Lock your primary engineering track in Discover',
      reason:
        'Without a locked track, your Roadmap and Learn queue stay fragmented across competing roles. Locking one track aligns all 6 downstream modules.',
      targetModule: 'discover',
      chipPrompt: 'Recommend and lock my best-fit track based on my sliders',
    };
  }

  const unsynced = profile.projects.find((p) => !p.syncedToIdentity);
  if (unsynced) {
    return {
      title: `Sync "${unsynced.title}" to your Identity`,
      reason:
        'You already built proof-of-work, but recruiters cannot see it until it is synced into your live resume and portfolio.',
      targetModule: 'build',
      chipPrompt: `Sync "${unsynced.title}" to my resume and boost readiness`,
    };
  }

  const nextLearn = profile.learnQueue.find((l) => !l.completed);
  if (nextLearn && (activeModule === 'learn' || activeModule === 'jobs')) {
    return {
      title: `Complete "${nextLearn.title}" (${nextLearn.durationHours}h)`,
      reason: `Mastering ${nextLearn.skillTag} directly unlocks higher match scores on your top internship targets.`,
      targetModule: 'learn',
      chipPrompt: `Mark "${nextLearn.title}" complete and show newly matched internships`,
    };
  }

  const sprintTask = profile.milestones.find(
    (m) => m.status !== 'done' && m.horizon === 'Current Sprint'
  );
  if (sprintTask) {
    return {
      title: sprintTask.title,
      reason: sprintTask.whyMatters,
      targetModule: 'roadmap',
      chipPrompt: `Why does "${sprintTask.title}" matter right now?`,
    };
  }

  const bestJob = [...profile.jobs].sort(
    (a, b) => computeJobMatchScore(profile, b).score - computeJobMatchScore(profile, a).score
  )[0];
  if (bestJob && bestJob.status === 'none') {
    const match = computeJobMatchScore(profile, bestJob);
    return {
      title: `Apply to ${bestJob.company} (${match.score}% match)`,
      reason:
        match.missingSkills.length === 0
          ? 'You meet every required skill and proof-of-work bar for this internship.'
          : `You are close—only ${match.missingSkills.join(', ')} remains as a minor gap.`,
      targetModule: 'jobs',
      chipPrompt: `Prepare my application strategy for ${bestJob.company}`,
    };
  }

  return {
    title: 'Log a fresh proof-of-work metric from a recent build',
    reason: 'Quantified latency, user, or accuracy metrics lift resume conversion sharply.',
    targetModule: 'build',
    chipPrompt: 'Suggest a weekend project that closes my remaining skill gaps',
  };
}
