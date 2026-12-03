import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = 3000;

interface AgentRequestBody {
  message: string;
  activeModule: string;
  studentSnapshot: {
    name: string;
    label: string;
    year: string;
    major: string;
    targetTrack: string;
    trackLocked?: boolean;
    readinessScore: number;
    completedSkills?: Array<{ name: string; level: number }>;
    builtProjects?: Array<{
      id: string;
      title: string;
      stack: string[];
      metric: string;
      syncedToIdentity: boolean;
    }>;
    pendingMilestones: Array<{ id: string; title: string; horizon: string; unlocks: string }>;
    incompleteSkills: Array<{
      id: string;
      title: string;
      skillTag: string;
      durationHours?: number;
      unlockedProjectTitle?: string;
    }>;
    unsyncedProjects: Array<{ id: string; title: string }>;
    upcomingOpportunities: Array<{
      id: string;
      title: string;
      category?: string;
      roadmapPhase?: string;
      registered: boolean;
    }>;
    topJobs: Array<{
      id: string;
      company: string;
      role: string;
      matchScore: number;
      missingSkills: string[];
      gapHeadline?: string;
    }>;
  };
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}

const agentResponseSchema = {
  type: Type.OBJECT,
  properties: {
    planTitle: {
      type: Type.STRING,
      description: 'Short 3-6 word title for this structured execution plan, e.g. "Weekend Internship-Readiness Plan".',
    },
    reply: {
      type: Type.STRING,
      description: 'Concise, specific, action-oriented response referencing the student track, completed skills, and projects (2-4 sentences). Plain prose, no markdown clutter or emojis.',
    },
    whyItMatters: {
      type: Type.STRING,
      description: 'One concise sentence explaining how this plan connects across modules (Discover -> Roadmap -> Learn -> Build -> Identity -> Jobs).',
    },
    actions: {
      type: Type.ARRAY,
      description: 'Specific CareerOS actions in this structured plan that the user can execute immediately by clicking Apply to Roadmap.',
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            description: 'One of: COMPLETE_MILESTONE, ADD_MILESTONE, COMPLETE_LEARN_ITEM, ADD_PROJECT, SYNC_PROJECT, REGISTER_OPPORTUNITY, SAVE_OR_APPLY_JOB, LOCK_TRACK, NAVIGATE_MODULE',
          },
          targetId: {
            type: Type.STRING,
            description: 'Exact ID of existing milestone, learn item, project, opportunity, job, track, or module when modifying an existing item.',
          },
          title: {
            type: Type.STRING,
            description: 'Title when adding a new milestone or project.',
          },
          detail: {
            type: Type.STRING,
            description: 'Short description, outcome, or unlocks text when adding a new milestone or project.',
          },
          horizon: {
            type: Type.STRING,
            description: 'For ADD_MILESTONE: "Current Sprint", "Next 30 Days", or "Semester Goal".',
          },
          moduleId: {
            type: Type.STRING,
            description: 'For NAVIGATE_MODULE: one of discover, roadmap, learn, build, opportunities, identity, jobs.',
          },
          summaryLabel: {
            type: Type.STRING,
            description: 'Short human-readable audit label of what this action changes, e.g. "Roadmap · Add Postgres weekend sprint" or "Identity · Sync TransitFlow".',
          },
        },
        required: ['type', 'summaryLabel'],
      },
    },
    suggestedChips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-3 short follow-up prompt chips (under 7 words each) tailored to the student next move.',
    },
  },
  required: ['planTitle', 'reply', 'whyItMatters', 'actions', 'suggestedChips'],
};

app.post('/api/agent', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(503).json({
      error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable live Career Agent responses.',
    });
    return;
  }

  const body = req.body as AgentRequestBody;
  if (!body || !body.message || !body.studentSnapshot) {
    res.status(400).json({ error: 'Invalid request payload.' });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = `You are the AI Career Agent inside CareerOS, a precision career operating system for university students.
Your tone is sharp, grounded, practical, and direct—like a senior engineering mentor connecting daily learning to real proof-of-work and internship outcomes.
Never use buzzwords, hype, emojis, or generic advice. Always reference the student's actual selected track, completed skills, built projects, unsynced projects, and internship gaps using exact IDs from studentSnapshot.
Whenever the student asks for a plan (such as a weekend sprint, internship prep, closing skill gaps, or clicking a quick action), emit 1 to 4 concrete executable actions in "actions" so the user can click "Apply to Roadmap" to execute them across CareerOS immediately.`;

    const contextPrompt = `Active Module: ${body.activeModule}
Full Student State Snapshot:
${JSON.stringify(body.studentSnapshot, null, 2)}

Recent Conversation:
${(body.history ?? []).slice(-4).map((h) => `${h.role.toUpperCase()}: ${h.text}`).join('\n')}

User Request: ${body.message}`;

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        const timeoutErr = new Error('Gemini API call timed out after 12 seconds.') as Error & { status?: number };
        timeoutErr.status = 504;
        reject(timeoutErr);
      }, 12000);
    });

    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contextPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: agentResponseSchema,
        },
      }),
      timeoutPromise,
    ]);

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    res.json({ ...parsed, model: 'gemini-2.5-flash' });
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
    const message = errorObj?.message || 'Failed to reach Career Agent model.';
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: message,
      timedOut: status === 504,
    });
  }
});

app.post('/api/n8n/proxy', async (req, res) => {
  const { url, payload } = req.body as { url?: string; payload?: Record<string, unknown> };
  if (!url || typeof url !== 'string') {
    res.status(400).json({ error: 'Missing n8n webhook URL.' });
    return;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url.trim());
  } catch {
    res.status(400).json({ error: 'Invalid webhook URL format.' });
    return;
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    res.status(400).json({ error: 'Webhook URL must use http:// or https://.' });
    return;
  }

  const host = parsedUrl.hostname.toLowerCase();
  if (
    host === '169.254.169.254' ||
    host === 'metadata.google.internal' ||
    host.endsWith('.internal')
  ) {
    res.status(400).json({ error: 'Disallowed webhook host.' });
    return;
  }

  try {
    const upstream = await fetch(parsedUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload ?? {}),
    });

    const rawText = await upstream.text();
    let parsedData: unknown = {};
    if (rawText) {
      try {
        parsedData = JSON.parse(rawText);
      } catch {
        parsedData = { message: rawText };
      }
    }

    res.status(200).json({
      ok: upstream.ok,
      status: upstream.status,
      statusText: upstream.statusText,
      data: parsedData,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to connect to n8n webhook.';
    res.status(502).json({ error: msg });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    process.stdout.write(`CareerOS server listening on http://localhost:${PORT}\n`);
  });
}

startServer();
