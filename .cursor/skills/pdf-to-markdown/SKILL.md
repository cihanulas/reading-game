---
name: pdf-to-markdown
description: Extracts selectable text from a local PDF as Markdown. Use for PDF lesson sources or when asked to convert a PDF to Markdown.
---

# PDF to Markdown

From the repository root, run:

```powershell
node ogretmen\src\cli.ts pdf-metin "C:\path\lesson.pdf" "C:\path\lesson.md"
```

Omit the destination to print Markdown. The command needs no API key and does not upload the PDF or text. Only write a file at the requested destination or in a git-ignored location; do not stage extracted material. Existing destinations are not overwritten.

The converter extracts text in page order with page headings. It does not OCR scans or preserve graphics or layout. Use page photos for image-only material, or split the PDF if it exceeds 10 MiB, 25 pages, or 32,000 characters of Markdown.

For a teacher lesson, use `npm run ogretmen -- ders --pdf "C:\path\lesson.pdf"` instead of converting twice. The teacher sends the extracted text, not the PDF, to the configured Cursor model. Do not send sensitive documents or extracted text to external services.
