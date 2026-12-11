'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CopyButton } from '@/components/ui/CopyButton';
import { ExportMenu } from './ExportMenu';
import { SourcesRow } from './SourcesRow';
import type { SummaryData } from '@/lib/schemas';

interface SummaryCardProps {
  data: unknown;
}

export function SummaryCard({ data }: SummaryCardProps) {
  const summary = data as SummaryData;
  if (!summary) return null;

  const fullText = formatSummaryAsText(summary);
  const taskTexts = (summary.keyTasks ?? []).map((t) => `${t.task}\n${t.description}`);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">UX summary</h3>
        <div className="flex items-center gap-1">
          <ExportMenu figJamItems={taskTexts} figmaText={fullText} />
          <CopyButton text={fullText} />
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Project Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{summary.overview}</p>
        </CardContent>
      </Card>

      {summary.targetAudience?.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Who Is This For</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {summary.targetAudience.map((audience, i) => (
                <li key={i} className="text-sm">
                  <span className="font-medium">{audience.group}</span>
                  <span className="text-muted-foreground"> - {audience.description}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {summary.keyTasks?.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Key Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2 list-decimal list-inside">
              {summary.keyTasks.map((task, i) => (
                <li key={i} className="text-sm">
                  <span className="font-medium">{task.task}</span>
                  <span className="text-muted-foreground"> - {task.description}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {summary.constraints?.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Constraints</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {summary.constraints.map((c, i) => (
                <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="text-foreground mt-1">-</span>
                  {c}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {summary.jargon?.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Jargon Decoder</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-left px-3 py-2 font-medium">Term</th>
                    <th className="text-left px-3 py-2 font-medium">Plain English</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.jargon.map((item, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="px-3 py-2 font-medium">{item.term}</td>
                      <td className="px-3 py-2 text-muted-foreground">{item.definition}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <SourcesRow sources={summary.sources} />
    </div>
  );
}

function formatSummaryAsText(summary: SummaryData): string {
  let text = `PROJECT OVERVIEW\n${summary.overview}\n\n`;
  if (summary.targetAudience?.length) {
    text += `WHO IS THIS FOR\n${summary.targetAudience.map((a) => `- ${a.group}: ${a.description}`).join('\n')}\n\n`;
  }
  if (summary.keyTasks?.length) {
    text += `KEY TASKS\n${summary.keyTasks.map((t, i) => `${i + 1}. ${t.task}: ${t.description}`).join('\n')}\n\n`;
  }
  if (summary.constraints?.length) {
    text += `CONSTRAINTS\n${summary.constraints.map((c) => `- ${c}`).join('\n')}\n\n`;
  }
  if (summary.jargon?.length) {
    text += `JARGON DECODER\n${summary.jargon.map((j) => `${j.term}: ${j.definition}`).join('\n')}`;
  }
  return text;
}
