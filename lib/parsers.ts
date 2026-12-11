'use client';

export async function parsePDF(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');
    pages.push(pageText);
  }

  return pages.join('\n\n');
}

export async function parseDOCX(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

export async function parseTXT(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read text file'));
    reader.readAsText(file);
  });
}

export async function parseFile(file: File): Promise<{ text: string; fileName: string }> {
  const name = file.name.toLowerCase();
  let text: string;

  if (name.endsWith('.pdf')) {
    text = await parsePDF(file);
  } else if (name.endsWith('.docx')) {
    text = await parseDOCX(file);
  } else if (name.endsWith('.txt') || name.endsWith('.md')) {
    text = await parseTXT(file);
  } else {
    throw new Error(`Unsupported file type: ${file.name}. Please upload a PDF, DOCX, or TXT file.`);
  }

  if (!text.trim()) {
    throw new Error('The document appears to be empty or contains only images. Please paste the text manually.');
  }

  return { text: text.trim(), fileName: file.name };
}

export function getBrdStats(text: string) {
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const estimatedPages = Math.max(1, Math.ceil(wordCount / 500));

  const requirementPatterns = /\b(shall|must|should|will|requires?|needs? to)\b/gi;
  const requirementMatches = text.match(requirementPatterns);
  const requirementsCount = requirementMatches ? requirementMatches.length : 0;

  const rolePatterns = /\b(admin|user|manager|owner|operator|developer|designer|analyst|customer|client|agent|stakeholder|viewer|editor|moderator|supervisor)\b/gi;
  const roleMatches = text.match(rolePatterns);
  const rolesDetected = roleMatches
    ? [...new Set(roleMatches.map((r) => r.toLowerCase()))]
    : [];

  return { wordCount, estimatedPages, requirementsCount, rolesDetected };
}
