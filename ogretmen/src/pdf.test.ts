import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it, vi } from 'vitest';
import { pdfToMarkdown } from './pdf.ts';
import { createLesson, createLessons, lessonDir, readInputText, readMeta } from './store.ts';
import { MAX_PDF_BYTES } from './types.ts';

function makePdf(pages: string[][]): Buffer {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  for (const lines of pages) {
    const stream = `BT /F1 14 Tf 18 TL 40 700 Td ${lines.map((line) => `(${line}) Tj T*`).join(' ')} ET`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${objects.length + 2} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    );
  }
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  return Buffer.from(
    `${pdf}xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
    offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('') +
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`,
  );
}

describe('PDF lesson input', () => {
  it('converts from the command line without creating a lesson', async () => {
    const root = await mkdtemp(join(tmpdir(), 'okuma-pdf-cli-test-'));
    try {
      const input = join(root, 'test document.pdf');
      await writeFile(input, makePdf([['The water cycle']]));
      const { stdout } = await promisify(execFile)(process.execPath, [
        join(import.meta.dirname, 'cli.ts'), 'pdf-metin', input,
      ]);
      expect(stdout).toBe('## Sayfa 1\n\nThe water cycle\n');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('stores ordered Markdown as reusable lesson text and preserves supplemental text', async () => {
    const root = await mkdtemp(join(tmpdir(), 'okuma-pdf-test-'));
    vi.stubEnv('OGRETMEN_VERI', root);
    try {
      const meta = await createLesson({
        pdf: makePdf([['Fractions', 'One half'], [], ['One quarter']]),
        text: 'Review notes',
      }, 'test');
      expect(meta.input).toMatchObject({ kind: 'text', images: [] });
      expect((await readInputText(meta.id)).text).toBe(
        '## Sayfa 1\n\nFractions\nOne half\n\n' +
        '## Sayfa 2\n\n[Bu sayfada çıkarılabilir metin yok.]\n\n' +
        '## Sayfa 3\n\nOne quarter\n\nReview notes',
      );
    } finally {
      vi.unstubAllEnvs();
      await rm(root, { recursive: true, force: true });
    }
  });

  it('creates independent Turkish and German lessons from the same PDF and photos', async () => {
    const root = await mkdtemp(join(tmpdir(), 'okuma-bilingual-test-'));
    vi.stubEnv('OGRETMEN_VERI', root);
    try {
      const photo = Buffer.from('sample photo bytes');
      const lessons = await createLessons({
        pdf: makePdf([['Fractions']]),
        images: [{ data: photo, mimeType: 'image/png' }],
        grade: 4,
        request: 'Focus on halves',
      }, 'test', ['tr', 'de']);
      expect(new Set(lessons.map(({ id }) => id)).size).toBe(2);
      for (const [index, lang] of ['tr', 'de'].entries()) {
        const { id } = lessons[index];
        const meta = await readMeta(id);
        expect(meta.input).toMatchObject({ lang, grade: 4, request: 'Focus on halves' });
        expect((await readInputText(id)).text).toBe('## Sayfa 1\n\nFractions');
        expect(await readFile(join(lessonDir(id), meta.input.images[0]))).toEqual(photo);
      }
    } finally {
      vi.unstubAllEnvs();
      await rm(root, { recursive: true, force: true });
    }
  });

  it('rejects invalid PDFs and PDFs without selectable text', async () => {
    await expect(pdfToMarkdown(Buffer.from('not a PDF'))).rejects.toThrow('Geçerli bir PDF');
    await expect(pdfToMarkdown(Buffer.from('%PDF-1.4\nbroken'))).rejects.toThrow('PDF okunamadı');
    await expect(pdfToMarkdown(makePdf([[]]))).rejects.toThrow('Taranmış sayfaları fotoğraf olarak yükleyin');
  });

  it('enforces input limits without silently dropping pages or text', async () => {
    const pages = Array.from({ length: 25 }, () => ['Fractions']);
    await expect(pdfToMarkdown(makePdf(pages))).resolves.toContain('## Sayfa 25\n\nFractions');
    await expect(pdfToMarkdown(makePdf([...pages, ['More fractions']]))).rejects.toThrow('25 sayfa');
    const textPage = Array.from({ length: 35 }, () => 'Water cycle '.repeat(7).trim());
    await expect(pdfToMarkdown(makePdf(Array(11).fill(textPage)))).rejects.toThrow('32.000 karakter');
    await expect(pdfToMarkdown(Buffer.alloc(MAX_PDF_BYTES + 1))).rejects.toThrow('10 MB');
  });
});
