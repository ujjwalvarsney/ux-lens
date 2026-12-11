# UX Lens

Turn complex, ambiguous Business Requirements Documents (BRDs) into clear, actionable UX direction — summaries, research plans, personas, wireframes, and more. Free to use with AI (BYOK: Gemini, Groq, OpenRouter) or 100% locally via Ollama for top-tier privacy.

## Features

- **BRD Input & Parsing**: Paste text or drop `.pdf`, `.docx`, `.txt`, or `.md` files (parsed client-side). Includes BRD revision history and automatic outdated-section tracking when requirements change.
- **9 Structured UX Deliverables**:
  1. **UX Summary** — Plain-language overview, target users, key tasks, constraints, and jargon decoder.
  2. **Grey Areas** — Prioritized stakeholder questions (`critical`, `important`, `nice_to_have`) to unblock design.
  3. **Brainstorm** — Categorized UX ideas with effort ratings and real-world precedents.
  4. **Research Plan** — Qualitative and quantitative methods, participant profiles, sample sizes, and interview questions.
  5. **Layouts** — Screen-by-screen wireframe options with optional realistic dummy content.
  6. **Design System** — Color palette, typography scale, spacing, and component specs aligned with your personas and flows.
  7. **Personas** — Proto-personas with goals, frustrations, and key scenarios.
  8. **User Flows** — Task flows with rendered Mermaid diagrams.
  9. **Edge Cases** — Empty states, error states, permissions, device/context, and data edge scenarios.
- **Grounded Chat & Quick Actions**: Ask questions across the BRD and completed sections in **Chat**, or refine any individual section with one-click quick actions.
- **Optional Web Research**: Connect **Tavily** or **Brave Search** in Settings to ground real-world references with cited URLs.
- **Exports & Figma Integration**:
  - Export **Stakeholder**, **Design**, or **Full** reports as Markdown (`.md`) or PDF.
  - Connect Figma in Settings or use the companion plugin in `figma-plugin/` to push layouts and design tokens into Figma.

## Privacy & AI Providers

- **Browser-Local Storage**: Projects, BRD revisions, chat threads, and API keys are stored locally in your browser (`localStorage`) — no backend database is used.
- **Multi-Provider Failover (BYOK)**: Configure **Google Gemini**, **Groq**, **OpenRouter**, **OpenAI**, **Anthropic**, or **Ollama** in priority order. If one provider fails, UX Lens automatically falls back to the next.
- **100% Local / Offline Mode**: Pair **Ollama** with **Web Research: Off** so confidential BRDs never leave your machine.

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4, Radix UI, Lucide Icons
- **AI & Validation**: Vercel AI SDK (`ai`, `@ai-sdk/*`), Zod
- **Document & Diagram Rendering**: `pdfjs-dist`, `mammoth`, `mermaid`, `react-markdown`, `diff`

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), go to **Settings → AI providers**, and add an API key (or point to your local Ollama instance).

## Deploying on Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Keep the default Next.js build settings (no environment variables are required) and click **Deploy**.
