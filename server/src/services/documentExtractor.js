const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const normalizeWhitespace = (text = '') =>
  text
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const countWords = (text = '') => {
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
};

/**
 * Extract plain text from an uploaded PDF or DOCX buffer.
 * Returns { text, wordCount, extractor, warning }.
 */
const extractTextFromBuffer = async (buffer, originalName = '') => {
  if (!buffer || buffer.length === 0) {
    return { text: '', wordCount: 0, extractor: 'none', warning: 'Empty file buffer.' };
  }

  const ext = path.extname(originalName).toLowerCase();

  try {
    if (ext === '.pdf') {
      const data = await pdfParse(buffer);
      const cleaned = normalizeWhitespace(data.text || '');
      return {
        text: cleaned.slice(0, 120000),
        wordCount: countWords(cleaned),
        extractor: 'pdf-parse',
        warning: cleaned.length < 30 ? 'PDF contains very little extractable text (possibly scanned images).' : null,
      };
    }

    if (ext === '.docx') {
      const result = await mammoth.extractRawText({ buffer });
      const cleaned = normalizeWhitespace(result.value || '');
      return {
        text: cleaned.slice(0, 120000),
        wordCount: countWords(cleaned),
        extractor: 'mammoth',
        warning: cleaned.length < 30 ? 'DOCX contains very little extractable text.' : null,
      };
    }

    return {
      text: '',
      wordCount: 0,
      extractor: 'unsupported',
      warning: `Unsupported extension for text extraction: ${ext}`,
    };
  } catch (err) {
    console.warn(`[Extractor] Failed to extract text from ${originalName}:`, err.message);
    return {
      text: '',
      wordCount: 0,
      extractor: ext === '.pdf' ? 'pdf-parse' : 'mammoth',
      warning: 'Automatic text extraction failed; falling back to metadata/abstract comparison.',
    };
  }
};

module.exports = { extractTextFromBuffer, normalizeWhitespace, countWords };
