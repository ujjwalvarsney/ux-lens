import { ComponentType } from 'react';
import { SectionType } from './types';
import { SummaryCard } from '@/components/renderers/SummaryCard';
import { QuestionCard } from '@/components/renderers/QuestionCard';
import { IdeaCard } from '@/components/renderers/IdeaCard';
import { ResearchCard } from '@/components/renderers/ResearchCard';
import { LayoutCard } from '@/components/renderers/LayoutCard';
import { DesignCard } from '@/components/renderers/DesignCard';
import { PersonaCard } from '@/components/renderers/PersonaCard';
import { UserFlowCard } from '@/components/renderers/UserFlowCard';
import { EdgeCaseCard } from '@/components/renderers/EdgeCaseCard';

export const SECTION_RENDERERS: Record<SectionType, ComponentType<{ data: unknown }>> = {
  summary: SummaryCard,
  grey_areas: QuestionCard,
  brainstorm: IdeaCard,
  research: ResearchCard,
  layouts: LayoutCard,
  design: DesignCard,
  personas: PersonaCard,
  user_flows: UserFlowCard,
  edge_cases: EdgeCaseCard,
};
