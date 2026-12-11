import { z } from 'zod';
import { SectionType } from './types';

export const SourceSchema = z.object({
  title: z.string().describe('Title of the source'),
  url: z.string().describe('URL of the source'),
});

const sourcesField = z.array(SourceSchema).optional().describe(
  'Real sources from web search backing specific claims above, when research was available - omit if none'
);

export const SummarySchema = z.object({
  overview: z.string().describe('2-3 sentence project overview in plain language'),
  targetAudience: z.array(z.object({
    group: z.string().describe('User group name'),
    description: z.string().describe('Brief description of this user group'),
  })).describe('Target user groups'),
  keyTasks: z.array(z.object({
    task: z.string().describe('Task name'),
    description: z.string().describe('What the user needs to do'),
  })).describe('Primary user tasks'),
  constraints: z.array(z.string()).describe('Technical and business constraints'),
  jargon: z.array(z.object({
    term: z.string().describe('Technical term from the BRD'),
    definition: z.string().describe('Plain-English definition'),
  })).describe('Jargon decoder entries'),
  sources: sourcesField,
});

export const GreyAreasSchema = z.object({
  questions: z.array(z.object({
    text: z.string().describe('The question to ask'),
    priority: z.enum(['critical', 'important', 'nice_to_have']).describe('Priority level'),
    askWho: z.string().describe('Who should answer this question'),
    context: z.string().describe('Why this matters for UX design'),
  })).describe('Questions about ambiguities in the BRD'),
  sources: sourcesField,
});

export const BrainstormSchema = z.object({
  ideas: z.array(z.object({
    title: z.string().describe('Catchy idea title'),
    description: z.string().describe('2-3 sentence description'),
    category: z.enum(['delight', 'efficiency', 'accessibility', 'engagement', 'innovation']).describe('Idea category'),
    effort: z.enum(['low', 'medium', 'high']).describe('Implementation effort'),
    precedent: z.object({
      name: z.string().describe('Real product that does something similar'),
      source: SourceSchema.optional().describe('Source backing this specific claim, only when grounded research actually found one'),
    }).optional().describe('A real product precedent, if one exists'),
  })).describe('Brainstormed ideas'),
  sources: sourcesField,
});

export const ResearchPlanSchema = z.object({
  qualMethods: z.array(z.object({
    method: z.string().describe('Research method name'),
    description: z.string().describe('What this method will reveal'),
    participants: z.string().describe('Who to recruit and how many'),
    duration: z.string().describe('How long this takes'),
    keyQuestions: z.array(z.string()).describe('Sample questions to ask'),
  })).describe('Qualitative research methods'),
  quantMethods: z.array(z.object({
    method: z.string().describe('Research method name'),
    description: z.string().describe('What this method will measure'),
    sampleSize: z.string().describe('Target sample size'),
    metrics: z.array(z.string()).describe('Key metrics to track'),
  })).describe('Quantitative research methods'),
  sources: sourcesField,
});

const WireframeElementSchema = z.object({
  type: z.enum(['heading', 'text', 'button', 'input', 'image', 'avatar', 'table', 'list', 'card', 'icon', 'divider'])
    .describe('The kind of UI element this is'),
  label: z.string().describe('Short label or content hint for this element, e.g. "Search customers" for an input, "Submit" for a button'),
});

const LayoutBlockSchema = z.object({
  label: z.string().describe('Region name, e.g. "Nav", "Sidebar", "Content"'),
  widthFraction: z.number().min(0.05).max(1).describe('Relative width of this block within its row, from 0.05 to 1'),
  elements: z.array(WireframeElementSchema).describe('The actual UI elements inside this region, in order, top to bottom'),
});

const LayoutRowSchema = z.object({
  blocks: z.array(LayoutBlockSchema),
});

const LayoutOptionSchema = z.object({
  name: z.string().describe('Layout option name'),
  description: z.string().describe('How this layout works'),
  rows: z.array(LayoutRowSchema).describe('Detailed wireframe: rows of proportionally-sized regions, each containing an ordered list of real UI elements'),
  bestFor: z.string().describe('When this layout works best'),
  usedBy: z.array(z.object({
    name: z.string().describe('Real product name'),
    source: SourceSchema.optional().describe('Source backing this specific claim, only when grounded research actually found one'),
  })).describe('Real products using this pattern'),
  pros: z.array(z.string()).describe('Advantages'),
  cons: z.array(z.string()).describe('Disadvantages'),
});

export const ScreenLayoutSchema = z.object({
  screenName: z.string().describe('Name of the screen'),
  options: z.array(LayoutOptionSchema).describe('Layout options for this screen'),
  sources: sourcesField,
});

export const LayoutsSchema = z.object({
  screens: z.array(ScreenLayoutSchema).describe('Screen layout suggestions'),
});

export const ScreenSuggestionsSchema = z.object({
  screens: z.array(z.object({
    name: z.string().describe('Short screen name, e.g. "Customer Risk List"'),
    description: z.string().describe('One-line description of this screen\'s purpose'),
  })).describe('Candidate screens for this product, ordered by importance, 3-6 screens'),
});

export const DummyContentSchema = z.object({
  rows: z.array(LayoutRowSchema).describe(
    'The exact same rows/blocks/elements structure as the input layout, with each element\'s label replaced by realistic sample content'
  ),
});

export const DesignSystemSchema = z.object({
  overview: z.string().describe('Brief overview of the design system philosophy and goals'),
  colors: z.object({
    primary: z.array(z.object({
      name: z.string().describe('Color name or role (e.g., "Primary Blue", "Success Green")'),
      hex: z.string().describe('Hex color code'),
      usage: z.string().describe('When and where to use this color'),
    })).describe('Primary color palette'),
    neutral: z.array(z.object({
      name: z.string().describe('Neutral color name (e.g., "Gray 100", "Black")'),
      hex: z.string().describe('Hex color code'),
      usage: z.string().describe('Typical usage for this neutral'),
    })).describe('Neutral colors (grays, blacks, whites)'),
    semantic: z.array(z.object({
      name: z.string().describe('Semantic color role (e.g., "Error", "Warning", "Info")'),
      hex: z.string().describe('Hex color code'),
      usage: z.string().describe('When to use this semantic color'),
    })).describe('Semantic colors for status/feedback'),
  }).describe('Color palette organized by role'),
  typography: z.object({
    scales: z.array(z.object({
      name: z.string().describe('Scale name (e.g., "Heading 1", "Body", "Caption")'),
      fontSize: z.string().describe('Font size (e.g., "32px", "2rem")'),
      lineHeight: z.string().describe('Line height (e.g., "1.2", "40px")'),
      fontWeight: z.string().describe('Font weight (e.g., "700", "bold")'),
      usage: z.string().describe('When this scale should be used'),
    })).describe('Typography scale with sizes and weights'),
    fontFamily: z.object({
      primary: z.string().describe('Primary font family (e.g., "Inter, sans-serif")'),
      monospace: z.string().describe('Monospace font for code (e.g., "Fira Code, monospace")'),
    }).describe('Font families used'),
  }).describe('Typography system'),
  spacing: z.object({
    scale: z.array(z.object({
      name: z.string().describe('Scale name (e.g., "xs", "sm", "md", "lg")'),
      value: z.string().describe('Spacing value (e.g., "4px", "0.25rem")'),
      usage: z.string().describe('Typical usage for this spacing'),
    })).describe('Spacing scale'),
  }).describe('Spacing scale'),
  components: z.array(z.object({
    name: z.string().describe('Component name (e.g., "Button", "Card", "Modal")'),
    description: z.string().describe('Component purpose'),
    variants: z.array(z.object({
      name: z.string().describe('Variant name (e.g., "primary", "secondary", "ghost")'),
      description: z.string().describe('When to use this variant'),
    })).optional().describe('Available variants, if the component has any'),
    states: z.array(z.string()).describe('Component states (e.g., "default", "hover", "active", "disabled")'),
    accessibility: z.string().describe('Accessibility notes for this component'),
  })).describe('Core UI components and their specifications'),
  rationale: z.object({
    colorChoices: z.string().describe('Reasoning behind color palette (accessibility, brand, user groups)'),
    typographyChoices: z.string().describe('Reasoning behind typography selections'),
    spacingRationale: z.string().describe('Why this spacing scale was chosen'),
  }).optional().describe('Design decisions and reasoning'),
  sources: sourcesField,
});

const PersonaItemFields = z.object({
  name: z.string().describe('Persona archetype name'),
  age: z.string().describe('Age range'),
  role: z.string().describe('Job role or life role'),
  demographics: z.string().describe('Key demographic details'),
  goals: z.array(z.string()).describe('What they want to achieve'),
  frustrations: z.array(z.string()).describe('Current pain points'),
  keyScenarios: z.array(z.string()).describe('How they would use the product'),
  quote: z.string().describe('A representative quote from this persona'),
});
export const PersonaItemSchema = PersonaItemFields.extend({ sources: sourcesField });
export const PersonasSchema = z.object({
  personas: z.array(PersonaItemFields).describe('Proto-personas from the BRD'),
  sources: sourcesField,
});
export const PersonaSuggestionsSchema = z.object({
  items: z.array(z.object({
    name: z.string().describe('Short persona/user-type name, e.g. "Busy Sales Rep"'),
    description: z.string().describe('One-line description of this user type'),
  })).describe('Candidate user types for this product, ordered by importance, 3-6 items'),
});

const UserFlowItemFields = z.object({
  name: z.string().describe('Flow name'),
  description: z.string().describe('What this flow covers'),
  mermaidCode: z.string().describe('Mermaid flowchart code (flowchart TD format)'),
  notes: z.array(z.string()).describe('Assumptions or open questions about this flow'),
});
export const UserFlowItemSchema = UserFlowItemFields.extend({ sources: sourcesField });
export const UserFlowsSchema = z.object({
  flows: z.array(UserFlowItemFields).describe('Key user flows'),
  sources: sourcesField,
});
export const UserFlowSuggestionsSchema = z.object({
  items: z.array(z.object({
    name: z.string().describe('Short flow name, e.g. "Create and Send Invoice"'),
    description: z.string().describe('One-line description of what this flow covers'),
  })).describe('Candidate key user flows for this product, ordered by importance, 3-6 items'),
});

const EdgeCaseCategoryFields = z.object({
  name: z.string().describe('Category name (e.g., Empty States, Error States)'),
  items: z.array(z.object({
    description: z.string().describe('Description of the edge case'),
    severity: z.enum(['high', 'medium', 'low']).describe('How important this is to handle'),
    recommendation: z.string().describe('Suggested approach to handle this'),
  })).describe('Edge cases in this category'),
});
export const EdgeCaseItemSchema = EdgeCaseCategoryFields.extend({ sources: sourcesField });
export const EdgeCasesSchema = z.object({
  categories: z.array(EdgeCaseCategoryFields).describe('Categorized edge cases'),
  sources: sourcesField,
});
export const EdgeCaseSuggestionsSchema = z.object({
  items: z.array(z.object({
    name: z.string().describe('Short category name, e.g. "Empty States"'),
    description: z.string().describe('One-line description of what this category covers'),
  })).describe('Candidate edge-case categories for this product, ordered by importance, 3-6 items'),
});

export type SourceData = z.infer<typeof SourceSchema>;
export type SummaryData = z.infer<typeof SummarySchema>;
export type GreyAreasData = z.infer<typeof GreyAreasSchema>;
export type BrainstormData = z.infer<typeof BrainstormSchema>;
export type ResearchPlanData = z.infer<typeof ResearchPlanSchema>;
export type LayoutsData = z.infer<typeof LayoutsSchema>;
export type ScreenLayoutData = z.infer<typeof ScreenLayoutSchema>;
export type ScreenSuggestionsData = z.infer<typeof ScreenSuggestionsSchema>;
export type DummyContentData = z.infer<typeof DummyContentSchema>;
export type DesignSystemData = z.infer<typeof DesignSystemSchema>;
export type PersonasData = z.infer<typeof PersonasSchema>;
export type PersonaItemData = z.infer<typeof PersonaItemSchema>;
export type PersonaSuggestionsData = z.infer<typeof PersonaSuggestionsSchema>;
export type UserFlowsData = z.infer<typeof UserFlowsSchema>;
export type UserFlowItemData = z.infer<typeof UserFlowItemSchema>;
export type UserFlowSuggestionsData = z.infer<typeof UserFlowSuggestionsSchema>;
export type EdgeCasesData = z.infer<typeof EdgeCasesSchema>;
export type EdgeCaseItemData = z.infer<typeof EdgeCaseItemSchema>;
export type EdgeCaseSuggestionsData = z.infer<typeof EdgeCaseSuggestionsSchema>;

export const SECTION_SCHEMAS: Record<SectionType, z.ZodTypeAny> = {
  summary: SummarySchema,
  grey_areas: GreyAreasSchema,
  brainstorm: BrainstormSchema,
  research: ResearchPlanSchema,
  layouts: LayoutsSchema,
  design: DesignSystemSchema,
  personas: PersonasSchema,
  user_flows: UserFlowsSchema,
  edge_cases: EdgeCasesSchema,
};

/**
 * Layouts' conversational flow needs schemas narrower than the whole-section
 * shape (a single screen, or just a set of rows to fill with sample content) -
 * this resolves those by an explicit key, falling back to the normal
 * per-section schema for everything else (including "generate all screens").
 */
const SCHEMA_KEY_MAP: Record<string, z.ZodTypeAny> = {
  layouts_screen_suggestions: ScreenSuggestionsSchema,
  layouts_single_screen: ScreenLayoutSchema,
  layouts_dummy_content: DummyContentSchema,
  personas_suggestions: PersonaSuggestionsSchema,
  personas_single: PersonaItemSchema,
  edge_cases_suggestions: EdgeCaseSuggestionsSchema,
  edge_cases_single: EdgeCaseItemSchema,
  user_flows_suggestions: UserFlowSuggestionsSchema,
  user_flows_single: UserFlowItemSchema,
};

export function resolveGenerationSchema(sectionType: SectionType, schemaKey?: string): z.ZodTypeAny | undefined {
  if (schemaKey && SCHEMA_KEY_MAP[schemaKey]) return SCHEMA_KEY_MAP[schemaKey];
  return SECTION_SCHEMAS[sectionType];
}

/**
 * Compact per-section summary used when cross-referencing completed sections
 * in other sections' prompts - full structured data would grow unbounded as
 * more sections complete, since it's re-embedded in every remaining prompt.
 */
export function summarizeSectionData(sectionType: SectionType, data: unknown): string {
  if (!data) return '';

  try {
    switch (sectionType) {
      case 'summary': {
        const d = data as SummaryData;
        const audience = d.targetAudience?.map((a) => a.group).join(', ');
        const tasks = d.keyTasks?.map((t) => t.task).join(', ');
        return [
          `Overview: ${d.overview}`,
          audience ? `Target users: ${audience}` : '',
          tasks ? `Key tasks: ${tasks}` : '',
        ].filter(Boolean).join(' | ');
      }
      case 'grey_areas': {
        const d = data as GreyAreasData;
        const critical = d.questions?.filter((q) => q.priority === 'critical') ?? [];
        const top = (critical.length ? critical : d.questions ?? [])
          .slice(0, 5)
          .map((q) => `[${q.priority}] ${q.text}`)
          .join('; ');
        return `${d.questions?.length ?? 0} open questions (${critical.length} critical)${top ? `: ${top}` : ''}`;
      }
      case 'brainstorm': {
        const d = data as BrainstormData;
        return `Ideas: ${d.ideas?.map((i) => `${i.title} (${i.category})`).join(', ') ?? ''}`;
      }
      case 'research': {
        const d = data as ResearchPlanData;
        const methods = [...(d.qualMethods ?? []).map((m) => m.method), ...(d.quantMethods ?? []).map((m) => m.method)];
        return `Research methods planned: ${methods.join(', ')}`;
      }
      case 'layouts': {
        const d = data as LayoutsData;
        return `Screens: ${d.screens?.map((s) => `${s.screenName} (${s.options?.map((o) => o.name).join(' vs ')})`).join('; ') ?? ''}`;
      }
      case 'design': {
        const d = data as DesignSystemData;
        return `Design system: ${d.overview}`;
      }
      case 'personas': {
        const d = data as PersonasData;
        return `Personas: ${d.personas?.map((p) => {
          const goals = p.goals?.slice(0, 2).join('; ');
          const pains = p.frustrations?.slice(0, 2).join('; ');
          return `${p.name} (${p.role}${goals ? ` — goals: ${goals}` : ''}${pains ? `; frustrations: ${pains}` : ''})`;
        }).join(' | ') ?? ''}`;
      }
      case 'user_flows': {
        const d = data as UserFlowsData;
        return `Flows: ${d.flows?.map((f) => `${f.name}${f.description ? ` (${f.description})` : ''}`).join('; ') ?? ''}`;
      }
      case 'edge_cases': {
        const d = data as EdgeCasesData;
        return `Edge cases: ${d.categories?.map((c) => `${c.name} (${c.items?.slice(0, 2).map((ec) => ec.description).join('; ')})`).join(' | ') ?? ''}`;
      }
      default:
        return '';
    }
  } catch {
    return '';
  }
}
