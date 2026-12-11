import {
  FigmaApiError,
  figmaGet,
  parseFigmaFileKey,
  summarizeFigmaFile,
  summarizeFigmaVariables,
  type FigmaFileResponse,
  type FigmaVariablesResult,
} from '@/lib/figma';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function describeFigmaError(err: FigmaApiError): string {
  if (err.status === 401 || err.status === 403) return 'Figma rejected this token. Check the token and that it can read your file.';
  if (err.status === 404) return 'Figma could not find that file. Check the link and that your account can open it.';
  if (err.status === 429) return 'Figma rate limit reached. Wait a minute and try again.';
  return `Figma request failed (HTTP ${err.status}).`;
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = typeof body.token === 'string' ? body.token.trim() : '';
  if (!token) return json({ error: 'Add your Figma access token first.' }, 400);

  try {
    if (body.action === 'test') {
      const me = await figmaGet<{ handle: string }>('/me', token);
      return json({ ok: true, handle: me.handle });
    }

    const fileKey = parseFigmaFileKey(typeof body.fileUrl === 'string' ? body.fileUrl : '');
    if (!fileKey) return json({ error: 'That does not look like a Figma file link.' }, 400);

    const file = await figmaGet<FigmaFileResponse>(`/files/${fileKey}?depth=2`, token);

    let variables: FigmaVariablesResult;
    try {
      const raw = await figmaGet<Parameters<typeof summarizeFigmaVariables>[0]>(`/files/${fileKey}/variables/local`, token);
      variables = summarizeFigmaVariables(raw);
    } catch (err) {
      const reason = err instanceof FigmaApiError && (err.status === 403 || err.status === 404)
        ? 'Design variables need a Figma Enterprise plan or a token with variable read access. Styles are shown instead.'
        : 'Design variables could not be read for this file.';
      variables = { status: 'unavailable', reason };
    }

    return json({ ok: true, summary: summarizeFigmaFile(file, variables) });
  } catch (err: unknown) {
    if (err instanceof FigmaApiError) return json({ error: describeFigmaError(err) }, 502);
    return json({ error: 'Could not reach Figma. Check your connection and try again.' }, 502);
  }
}
