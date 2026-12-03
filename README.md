## Hack2skill Evaluation Mapping

| Rubric Parameter | Implementation Evidence |
| :--- | :--- |
| **Problem Alignment** | Unifies all 8 student career stages (Discover → Roadmap → Upskill → Proof-of-Work → Opportunities → Identity → Jobs → AI Agent) in a single reactive state engine. |
| **Agentic Architecture** | Event-driven webhook routing via **n8n** (`n8n/careeros-agent-workflow.json`) + **Google Gemini (`gemini-2.5-flash`)** + real-time GitHub API repo auditing. |
| **Testing & Verification** | Automated **Vitest** test suite (`src/__tests__/careeros.test.ts`) executed automatically on every push via **GitHub Actions CI** (`.github/workflows/ci.yml`). |
| **Security & Reliability** | Zero hardcoded API keys, browser `localStorage` webhook config, and automatic **Demo Fallback Mode** for offline resilience. |

## Running Automated Tests

```bash
npm install
npm test
5. **Preview your formatting (Optional):** Click the **Preview** tab at the top-left of the editor box to verify the table renders cleanly.
6. **Save the file:**
   * Click the green **Commit changes...** button in the top-right corner.
   * In the popup window, leave the default message (`Update README.md`) and click **Commit changes**.

Once committed, your `README.md` is ready—go ahead and re-submit your repository on **Hack2skill**!
