import { WorkspaceLayout } from '@/components/workspace/WorkspaceLayout';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectPage({ params }: PageProps) {
  const { id } = await params;
  return <WorkspaceLayout projectId={id} />;
}
