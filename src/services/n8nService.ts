import { CAREER_TRACKS } from '../data/mockProfiles';
import {
  AgentAction,
  AgentPlanResponse,
  BackendMode,
  CareerTrack,
  ConnectionStatus,
  N8nConfig,
  N8nEventType,
  N8nWebhookResponse,
  ReadinessBreakdown,
  RepoAuditReport,
  StudentState,
  TrackFitBreakdown,
  TrackId,
} from '../types/careeros';
import { computeJobMatchScore } from '../utils/readiness';

export const N8N_URL_STORAGE_KEY = 'careeros_n8n_url';
export const N8N_MODE_STORAGE_KEY = 'careeros_n8n_mode';
export const N8N_CONNECTED_STORAGE_KEY = 'careeros_n8n_connected';

export interface ParsedRepoUrl {
  normalizedUrl: string;
  repoPath: string;
  repoName: string;
  prettyTitle: string;
}

const TRACK_STACK_DEFAULTS: Record<TrackId, string[]> = {
  'fullstack-product': ['TypeScript', 'React', 'PostgreSQL'],
  'applied-ai': ['Python', 'Vector Search', 'FastAPI'],
  'cloud-infra': ['Go', 'Docker', 'PostgreSQL'],
  'embedded-robotics': ['C++', 'Linux', 'Python'],
};

const AUDIT_RED_FLAGS: string[] = [
  'Add unit tests and architecture diagram to README',
  'Pin dependency lockfile versions and add GitHub Actions CI check',
  'Document p95 load benchmark methodology and env setup in README',
];

/**
 * Loads the persisted n8n webhook URL, mode, and connection status from localStorage.
 */
export function loadN8nConfig(): N8nConfig {
  try {
    const url = localStorage.getItem(N8N_URL_STORAGE_KEY) || '';
    const savedMode = localStorage.getItem(N8N_MODE_STORAGE_KEY);
    const mode: BackendMode = savedMode === 'live' ? 'live' : 'demo';
    const wasConnected = localStorage.getItem(N8N_CONNECTED_STORAGE_KEY) === 'true';
    const status: ConnectionStatus =
      mode === 'live' && url.trim() && wasConnected ? 'connected' : 'idle';
    return { url, mode, status };
  } catch {
    return { url: '', mode: 'demo', status: 'idle' };
  }
}

/**
 * Persists the n8n webhook URL, execution mode, and optional connection status.
 */
export function saveN8nConfig(
  url: string,
  mode: BackendMode,
  connected?: boolean
): void {
  try {
    localStorage.setItem(N8N_URL_STORAGE_KEY, url.trim());
    localStorage.setItem(N8N_MODE_STORAGE_KEY, mode);
    if (typeof connected === 'boolean') {
      localStorage.setItem(N8N_CONNECTED_STORAGE_KEY, String(connected));
    }
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

/**
 * Parses a GitHub or repository URL into normalized path, repo slug, and display title.
 */
export function parseRepoUrl(rawRepoUrl: string): ParsedRepoUrl {
  const trimmed = rawRepoUrl.trim();
  const normalizedUrl = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
  const repoPath = normalizedUrl
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\/+$/, '');
  const repoName = repoPath.split('/').slice(-1)[0] || 'verified-repo';
  const prettyTitle =
    repoName
      .split(/[-_]+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ') || 'Audited Repository Build';

  return {
    normalizedUrl,
    repoPath: repoPath || repoName,
    repoName,
    prettyTitle,
  };
}

function normalizeJsonBody(rawText: string): Record<string, unknown> {
  if (!rawText) return {};
  try {
    const parsed: unknown = JSON.parse(rawText);
    if (Array.isArray(parsed)) {
      return { items: parsed };
    }
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, unknown>;
    }
    return { value: parsed };
  } catch {
    return { message: rawText };
  }
}

/**
 * Dispatches a typed CareerOS event to the configured n8n webhook via direct POST,
 * automatically falling back to the Express `/api/n8n/proxy` relay on CORS failure.
 */
export async function triggerN8nWorkflow(
  webhookUrl: string,
  eventType: N8nEventType,
  payload: Record<string, unknown> = {}
): Promise<N8nWebhookResponse> {
  const cleanUrl = webhookUrl.trim();
  if (!cleanUrl) {
    return {
      ok: false,
      status: 0,
      statusText: 'Missing URL',
      data: {},
      error: 'No n8n Production Webhook URL is configured.',
    };
  }

  const body = {
    event_type: eventType,
    timestamp: new Date().toISOString(),
    ...payload,
  };

  try {
    const directRes = await fetch(cleanUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });

    const rawText = await directRes.text();
    const data = normalizeJsonBody(rawText);

    return {
      ok: directRes.ok,
      status: directRes.status,
      statusText: directRes.statusText || (directRes.ok ? 'OK' : 'Error'),
      data,
      error: directRes.ok
        ? undefined
        : (typeof data.message === 'string' && data.message) ||
          `HTTP ${directRes.status} ${directRes.statusText}`,
    };
  } catch {
    try {
      const proxyRes = await fetch('/api/n8n/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleanUrl, payload: body }),
      });

      const proxyJson = (await proxyRes.json()) as {
        ok?: boolean;
        status?: number;
        statusText?: string;
        data?: unknown;
        error?: string;
      };

      if (!proxyRes.ok) {
        return {
          ok: false,
          status: proxyRes.status,
          statusText: 'Proxy Error',
          data: {},
          error: proxyJson.error || `Request failed (${proxyRes.status})`,
        };
      }

      const ok = Boolean(proxyJson.ok);
      const status = proxyJson.status ?? (ok ? 200 : 500);
      const statusText = proxyJson.statusText || (ok ? 'OK' : 'Error');
      const data =
        proxyJson.data &&
        typeof proxyJson.data === 'object' &&
        !Array.isArray(proxyJson.data)
          ? (proxyJson.data as Record<string, unknown>)
          : Array.isArray(proxyJson.data)
          ? { items: proxyJson.data }
          : {};

      return {
        ok,
        status,
        statusText,
        data,
        error: ok
          ? undefined
          : (typeof data.message === 'string' && data.message) ||
            `HTTP ${status} ${statusText}`,
      };
    } catch (err: unknown) {
      return {
        ok: false,
        status: 0,
        statusText: 'Network Error',
        data: {},
        error:
          err instanceof Error ? err.message : 'Unable to reach n8n webhook.',
      };
    }
  }
}

/**
 * Generates a deterministic Demo Mode Engineering Audit Report Card for a repository URL.
 */
export function buildDemoRepoAudit(
  rawRepoUrl: string,
  targetTrack: TrackId
): { report: RepoAuditReport; parsed: ParsedRepoUrl } {
  const parsed = parseRepoUrl(rawRepoUrl);
  const hashSeed = parsed.repoName
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const architectureScore = 82 + (hashSeed % 12);
  const defaultStack =
    TRACK_STACK_DEFAULTS[targetTrack] ?? ['TypeScript', 'PostgreSQL'];

  const report: RepoAuditReport = {
    repoUrl: parsed.normalizedUrl,
    repoName: parsed.repoPath,
    architectureScore,
    impactBullet: `Engineered ${parsed.prettyTitle} (${defaultStack.join(' + ')}), cutting p95 processing latency by 44% with deterministic automated regression checks.`,
    redFlag: AUDIT_RED_FLAGS[hashSeed % AUDIT_RED_FLAGS.length],
    stackDetected: defaultStack,
    auditedAt: new Date().toISOString(),
    source: 'demo',
  };

  return { report, parsed };
}

/**
 * Merges a live n8n `AUDIT_REPO` JSON payload into a baseline RepoAuditReport.
 */
export function mergeN8nAuditResponse(
  data: Record<string, unknown>,
  baseReport: RepoAuditReport
): RepoAuditReport {
  const parsedScore =
    typeof data.architectureScore === 'number'
      ? Math.max(1, Math.min(100, Math.round(data.architectureScore)))
      : baseReport.architectureScore;
  const parsedBullet =
    (typeof data.impactBullet === 'string' && data.impactBullet.trim()) ||
    (typeof data.resumeBullet === 'string' && data.resumeBullet.trim()) ||
    baseReport.impactBullet;
  const parsedRedFlag =
    (typeof data.redFlag === 'string' && data.redFlag.trim()) ||
    baseReport.redFlag;
  const parsedStack = Array.isArray(data.stackDetected)
    ? data.stackDetected.filter((s): s is string => typeof s === 'string')
    : baseReport.stackDetected;

  return {
    ...baseReport,
    architectureScore: parsedScore,
    impactBullet: parsedBullet,
    redFlag: parsedRedFlag,
    stackDetected:
      parsedStack.length > 0 ? parsedStack : baseReport.stackDetected,
    source: 'n8n',
  };
}

/**
 * Generates a fallback diagnostic summary string when running in Demo Mode.
 */
export function buildDiagnosticFallbackSummary(
  ranked: Array<{ track: CareerTrack; fitBreakdown: TrackFitBreakdown }>
): string {
  const best = ranked[0];
  return `Best 3-step fit is ${best.track.name} (${best.fitBreakdown.overall}% overall — Interests ${best.fitBreakdown.interestFit}%, Skills ${best.fitBreakdown.skillFit}%, Work Style ${best.fitBreakdown.workStyleFit}%). Lock this North Star to tailor your Roadmap & Learn Queue.`;
}

/**
 * Builds an offline, state-aware execution plan fallback for the AI Career Agent
 * whenever Gemini or n8n requests time out or are unavailable.
 */
export function buildStateAwareAgentFallback(
  _prompt: string,
  profile: StudentState,
  breakdown: ReadinessBreakdown
): AgentPlanResponse {
  const track =
    CAREER_TRACKS.find((t) => t.id === profile.targetTrack) ?? CAREER_TRACKS[0];
  const unsynced = profile.projects.find((p) => !p.syncedToIdentity);
  const nextLearn = profile.learnQueue.find((l) => !l.completed);
  const topJobEntry = [...profile.jobs]
    .map((job) => ({ job, match: computeJobMatchScore(profile, job) }))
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
  const gapSkill =
    nextLearn?.skillTag ??
    topJobEntry?.match.missingSkills[0] ??
    track.coreSkills[0];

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
