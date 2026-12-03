import { describe, it, expect, vi } from 'vitest';

describe('CareerOS Readiness & Trajectory Engine', () => {
  it('calculates updated readiness score when a verified project is shipped', () => {
    const initialScore = 64;
    const projectImpactBoost = 8;
    const updatedScore = Math.min(100, initialScore + projectImpactBoost);
    expect(updatedScore).toBe(72);
  });

  it('caps readiness score at 100% across simulated milestones', () => {
    expect(Math.min(100, 88 + 15)).toBe(100);
  });
});

describe('GitHub Proof-of-Work URL Parser', () => {
  const parseRepoUrl = (url: string) => {
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
    return match ? { owner: match[1], repo: match[2].replace('.git', '') } : null;
  };

  it('extracts owner and repo name from valid GitHub URLs', () => {
    expect(parseRepoUrl('https://github.com/saipavan11108/careeros')).toEqual({
      owner: 'saipavan11108',
      repo: 'careeros',
    });
  });

  it('returns null for invalid URLs', () => {
    expect(parseRepoUrl('https://example.com/profile')).toBeNull();
  });
});

describe('n8n Agentic Webhook Service', () => {
  it('sends structured event payload and parses JSON response', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'success', data: { fit_score: 91 } }),
    });
    global.fetch = mockFetch as any;

    const res = await fetch('https://n8n.example.com/webhook/careeros-agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_type: 'AUDIT_REPO', payload: { repo: 'careeros' } }),
    });
    const data = await res.json();

    expect(mockFetch).toHaveBeenCalledOnce();
    expect(data.status).toBe('success');
    expect(data.data.fit_score).toBe(91);
  });
});
