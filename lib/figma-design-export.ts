import type { DesignSystemData } from './schemas';

export function buildFigmaDesignPackage(design: DesignSystemData, name = 'Design System'): string {
  return JSON.stringify(
    {
      format: 'ux-lens-design',
      version: 1,
      name,
      overview: design.overview,
      colors: design.colors,
      typography: design.typography,
      spacing: design.spacing,
      components: design.components ?? [],
      rationale: design.rationale ?? null,
    },
    null,
    2
  );
}
