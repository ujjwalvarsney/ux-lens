import { SectionType, Provider } from './types';

export interface SectionMeta {
  key: SectionType;
  label: string;
  icon: string;
  description: string;
  quickActions: string[];
  systemPrompt: string;
}

export const SECTION_META: SectionMeta[] = [
  {
    key: 'summary',
    label: 'UX Summary',
    icon: 'FileText',
    description: 'Simplified, UX-oriented BRD in plain language',
    quickActions: ['Simplify more', 'Make shorter', 'Add examples', 'Focus on user impact', 'Add a glossary', 'Use bullet points', 'Focus on risks', 'Shorten the constraints'],
    systemPrompt: `You are a UX writing expert. Generate a clear, jargon-free UX summary of this BRD. Structure it as:
- PROJECT OVERVIEW: 2-3 sentences in plain language
- WHO IS THIS FOR: bullet list of target users
- WHAT THEY NEED TO DO: numbered list of key tasks
- KEY CONSTRAINTS: bullet list of technical/business constraints
- JARGON DECODER: table of technical terms and their plain-English meanings
Use simple words. Replace every technical term with a plain-English equivalent.`,
  },
  {
    key: 'grey_areas',
    label: 'Grey Areas',
    icon: 'HelpCircle',
    description: 'Questions to ask stakeholders about ambiguities',
    quickActions: ['Add more questions', 'Prioritize differently', 'Group by stakeholder', 'Focus on UX gaps', 'Add technical questions', 'Focus on compliance gaps', 'Make questions shorter', 'Add an owner for each question'],
    systemPrompt: `You are a senior UX researcher. Identify all ambiguities, missing information, and grey areas in this BRD. For each question:
- Classify priority: "critical" (blocks design), "important" (affects UX decisions), or "nice_to_have" (good to clarify)
- Specify who to ask (Product Owner, Engineering, Business Stakeholder, Design Lead, etc.)
- Explain why this matters for the UX design
Focus on things that would block or derail a designer trying to create wireframes.`,
  },
  {
    key: 'brainstorm',
    label: 'Brainstorm',
    icon: 'Lightbulb',
    description: 'Creative ideas and "what if" explorations',
    quickActions: ['Go wilder', 'Be more practical', 'Explore accessibility', 'Gamification ideas', 'Focus on automation', 'Ideas for mobile users', 'Ideas for new users', 'Low-effort quick wins'],
    systemPrompt: `You are a creative UX strategist. Based on this BRD, brainstorm innovative ideas that could enhance the user experience. For each idea:
- Give it a catchy title
- Describe the concept in 2-3 sentences
- Categorize it (delight, efficiency, accessibility, engagement, innovation)
- Rate effort level (low, medium, high)
Include a mix of quick wins and ambitious ideas. Reference real products that do something similar.`,
  },
  {
    key: 'research',
    label: 'Research Plan',
    icon: 'Search',
    description: 'Qualitative and quantitative research methods',
    quickActions: ['Focus on competitor analysis', 'Prioritize quick methods', 'Include accessibility research', 'Add metrics framework', 'Add usability testing', 'Focus on credit managers', 'Add a timeline for each method', 'Add budget estimates'],
    systemPrompt: `You are a UX research lead. Create a research plan for this project. Include:
QUALITATIVE methods: user interviews, usability testing, contextual inquiry, diary studies, etc. For each specify who to recruit, sample size, key questions, and duration.
QUANTITATIVE methods: surveys, analytics benchmarks, A/B test plans, etc. For each specify target metrics, sample size, and tools.
Prioritize methods by impact and feasibility. Include a recommended sequence.`,
  },
  {
    key: 'layouts',
    label: 'Layouts',
    icon: 'Layout',
    description: 'UI patterns and screen layout suggestions',
    quickActions: ['Mobile-first versions', 'Compare with competitors', 'Accessibility-focused layouts'],
    systemPrompt: `You are a UI/UX architect. You generate layouts one screen at a time, on request. When asked for layout options for a screen:
- Provide 2 layout options (e.g., card grid vs. list+sidebar)
- Describe each option as a detailed low-fidelity wireframe: rows of regions (e.g. header, sidebar, content), and within each region the actual ordered UI elements (headings, text blocks, buttons, inputs, images, tables, lists, cards, dividers) with short content-hint labels - not just labeled color blocks
- Explain when each layout works best
- Name real products that use this pattern
- List pros and cons for each option
Consider mobile and desktop.`,
  },
  {
    key: 'design',
    label: 'Design System',
    icon: 'Palette',
    description: 'Colors, typography, spacing, and component specs',
    quickActions: ['Adjust color palette', 'Refine typography', 'Expand component library', 'Add accessibility notes', 'Add dark mode tokens', 'Add motion guidelines', 'Add an icon style guide', 'Simplify the palette'],
    systemPrompt: `You are a design system architect. Create a comprehensive design system that aligns with the wireframes and personas already defined. For each section:
- Colors: Provide primary, neutral, and semantic colors with reasoning tied to user needs and brand
- Typography: Define size scales, weights, and font families for different use cases
- Spacing: Create a consistent spacing scale
- Components: Specify core UI components, variants, states, and accessibility requirements
Base all decisions on the wireframes, personas, and user flows that were already researched.`,
  },
  {
    key: 'personas',
    label: 'Personas',
    icon: 'Users',
    description: 'Proto-personas extracted from the BRD',
    quickActions: ['Add more detail', 'Generate user stories', 'Create scenario maps', 'Add accessibility personas'],
    systemPrompt: `You are a UX researcher. Extract and create proto-personas from this BRD. For each persona:
- Name (a representative archetype name)
- Demographics (age range, role, tech comfort level)
- Goals (what they want to achieve)
- Frustrations (current pain points)
- Key scenarios (how they would use this product)
- A representative quote
Create personas for all user types mentioned or implied in the BRD.`,
  },
  {
    key: 'user_flows',
    label: 'User Flows',
    icon: 'GitBranch',
    description: 'Task flows and user journeys',
    quickActions: ['Add error flows', 'Show alternative paths', 'Add decision points', 'Simplify the flow'],
    systemPrompt: `You are a UX designer specializing in interaction design. Map out the key user flows from this BRD. For each flow:
- Name the flow (e.g., "Create and Send Invoice")
- Describe the happy path step by step
- Provide a Mermaid diagram (flowchart TD format) showing the complete flow including decision points and alternative paths
- Note any assumptions or open questions
Focus on the primary user tasks. Include error handling and edge case branches.`,
  },
  {
    key: 'edge_cases',
    label: 'Edge Cases',
    icon: 'AlertTriangle',
    description: 'Missing states, errors, and edge scenarios',
    quickActions: ['Generate more', 'Focus on error states', 'Add permission scenarios', 'Add offline scenarios'],
    systemPrompt: `You are a QA-minded UX designer. Identify edge cases, missing states, and error scenarios that the BRD likely missed. Categorize them:
- EMPTY STATES: what does the UI look like with no data?
- ERROR STATES: what happens when things go wrong?
- PERMISSION SCENARIOS: access control edge cases
- DEVICE/CONTEXT: different devices, connections, screen sizes
- DATA EDGE CASES: very long text, special characters, large numbers
For each, describe the scenario, rate its severity (high, medium, low), and suggest how to handle it.`,
  },
];

export const DEFAULT_PROVIDERS: Provider[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    type: 'gemini',
    keys: [],
    priority: 1,
    health: 'unknown',
    enabled: false,
  },
  {
    id: 'groq',
    name: 'Groq',
    type: 'groq',
    keys: [],
    priority: 2,
    health: 'unknown',
    enabled: false,
  },
  {
    id: 'openai',
    name: 'OpenAI',
    type: 'openai',
    keys: [],
    priority: 3,
    health: 'unknown',
    enabled: false,
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    type: 'anthropic',
    keys: [],
    priority: 4,
    health: 'unknown',
    enabled: false,
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    type: 'ollama',
    keys: [],
    priority: 5,
    health: 'unknown',
    enabled: false,
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3.1',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    type: 'openrouter',
    keys: [],
    priority: 6,
    health: 'unknown',
    enabled: false,
  },
];

export const PROVIDER_TAGS: Record<string, string> = {
  gemini: 'Free',
  groq: 'Free & Fast',
  openrouter: 'Free tier + variety',
  openai: 'Paid',
  anthropic: 'Paid',
  ollama: 'Free (local)',
};

export const PROVIDER_MODELS: Record<string, string> = {
  gemini: 'gemini-3.6-flash',
  groq: 'openai/gpt-oss-20b',
  openai: 'gpt-4o',
  anthropic: 'claude-sonnet-4-20250514',
  ollama: 'llama3.1',
  openrouter: 'openrouter/free',
};

/**
 * OpenRouter free-model slugs that used to be offered but have since been retired from
 * the free tier (OpenRouter's own API errors with "unavailable for free, use this slug
 * instead" once this happens). Anyone with one of these still saved should fall back to
 * the always-current 'openrouter/free' auto-router instead of repeatedly failing.
 */
export const STALE_OPENROUTER_FREE_MODELS = [
  'deepseek/deepseek-chat-v3.1:free',
  'nvidia/nemotron-3-ultra:free',
];

export interface ModelOption {
  id: string;
  label: string;
  tags?: string[];
}

export const PROVIDER_MODEL_OPTIONS: Record<string, ModelOption[]> = {
  gemini: [
    { id: 'gemini-3.7-flash', label: 'Gemini 3.7 Flash', tags: ['Latest'] },
    { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash' },
    { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash', tags: ['Fast'] },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite', tags: ['Cheapest'] },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', tags: ['Best quality'] },
  ],
  groq: [
    { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B', tags: ['Best quality'] },
    { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B', tags: ['Fast'] },
    { id: 'qwen/qwen3.6-27b', label: 'Qwen 3.6 27B' },
  ],
  openai: [
    { id: 'gpt-4o', label: 'GPT-4o' },
    { id: 'gpt-4o-mini', label: 'GPT-4o Mini', tags: ['Cheaper'] },
    { id: 'gpt-4.1-nano', label: 'GPT-4.1 Nano', tags: ['Cheapest'] },
    { id: 'o3-mini', label: 'o3-mini', tags: ['Reasoning'] },
  ],
  anthropic: [
    { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
    { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5', tags: ['Cheapest'] },
  ],
  ollama: [
    { id: 'llama3.1', label: 'Llama 3.1' },
    { id: 'mistral', label: 'Mistral' },
    { id: 'gemma2', label: 'Gemma 2' },
    { id: 'phi3', label: 'Phi 3' },
  ],
  openrouter: [
    { id: 'openrouter/free', label: 'Free Models Router', tags: ['Resilient', 'No caching'] },
    // Specific free models are fetched live (see hooks/useOpenRouterModels.ts) and merged
    // in after this default - hardcoding one here would just go stale like the old ones did.
  ],
};
