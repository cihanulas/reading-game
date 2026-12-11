import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_PDF_BYTES } from './types.ts';

const MAX_PDF_PAGES = 25;
const MAX_MARKDOWN_LENGTH = 32_000;

export async function pdfToMarkdown(data: Uint8Array): Promise<string> {
  if (data.byteLength > MAX_PDF_BYTES) throw new Error('PDF çok büyük (en fazla 10 MB).');
  if (Buffer.from(data.subarray(0, 5)).toString('ascii') !== '%PDF-') {
    throw new Error('Geçerli bir PDF dosyası seçin.');
  }

  const { getDocument, PasswordException, InvalidPDFException } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const root = dirname(fileURLToPath(import.meta.resolve('pdfjs-dist/package.json')));
  const task = getDocument({
    data: new Uint8Array(data),
    // PDF.js requires a literal forward slash as the asset prefix terminator, even on Windows.
    cMapUrl: `${join(root, 'cmaps')}/`,
    standardFontDataUrl: `${join(root, 'standard_fonts')}/`,
    wasmUrl: `${join(root, 'wasm')}/`,
    useWorkerFetch: false,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > MAX_PDF_PAGES) {
      throw new Error(`PDF en fazla ${MAX_PDF_PAGES} sayfa olabilir. Ders için ilgili sayfaları ayrı bir PDF olarak seçin.`);
    }

    const pages: string[] = [];
    let hasText = false;
    let length = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const { items } = await page.getTextContent();
      const text = items.map((item) => 'str' in item ? item.str + (item.hasEOL ? '\n' : '') : '').join('').trim();
      page.cleanup();
      hasText ||= Boolean(text);
      const section = `## Sayfa ${n}\n\n${text || '[Bu sayfada çıkarılabilir metin yok.]'}\n`;
      length += section.length + (n > 1 ? 1 : 0);
      if (length > MAX_MARKDOWN_LENGTH) {
        throw new Error('PDF metni çok uzun (en fazla 32.000 karakter). Ders için ilgili sayfaları ayrı bir PDF olarak seçin.');
      }
      pages.push(section);
    }
    if (!hasText) {
      throw new Error('PDF içinde okunabilir metin yok. Taranmış sayfaları fotoğraf olarak yükleyin.');
    }
    return pages.join('\n');
  } catch (err) {
    if (err instanceof PasswordException) throw new Error('PDF parola korumalı. Kilidi açık bir kopya seçin.', { cause: err });
    if (err instanceof InvalidPDFException) throw new Error('PDF okunamadı. Geçerli bir PDF dosyası seçin.', { cause: err });
    throw err;
  } finally {
    await task.destroy();
  }
}
