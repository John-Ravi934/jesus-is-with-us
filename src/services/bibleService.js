import { BIBLE_BOOKS, ENGLISH_BIBLE_VERSIONS } from '../constants/bibleData';

const chapterCache = new Map();
const CACHE_PREFIX = 'jiwc_bible_ch_v1_';

const HTML_ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&mdash;': '—',
  '&ndash;': '–',
  '&lsquo;': '‘',
  '&rsquo;': '’',
  '&ldquo;': '“',
  '&rdquo;': '”',
};

export function cleanVerseText(raw) {
  if (!raw || typeof raw !== 'string') return '';

  let text = raw
    // Remove Strong's concordance tags and footnotes completely
    .replace(/<S>[\s\S]*?<\/S>/gi, '')
    .replace(/<sup>[\s\S]*?<\/sup>/gi, '')
    // Convert line breaks to spaces
    .replace(/<br\s*\/?>/gi, ' ')
    // Strip all remaining HTML tags
    .replace(/<[^>]+>/g, '');

  // Decode named and numeric HTML entities
  text = text.replace(/&(amp|lt|gt|quot|apos|nbsp|mdash|ndash|lsquo|rsquo|ldquo|rdquo|#39);/gi, (m) => {
    return HTML_ENTITIES[m.toLowerCase()] ?? m;
  });
  text = text.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));

  return text
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function readCachedChapter(cacheKey) {
  if (chapterCache.has(cacheKey)) {
    return chapterCache.get(cacheKey);
  }
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + cacheKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        chapterCache.set(cacheKey, parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore storage quota or parse errors
  }
  return null;
}

function writeCachedChapter(cacheKey, verses) {
  chapterCache.set(cacheKey, verses);
  try {
    sessionStorage.setItem(CACHE_PREFIX + cacheKey, JSON.stringify(verses));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchFromWldeh(versionId, bookId, chapter) {
  const version = ENGLISH_BIBLE_VERSIONS.find((v) => v.id === versionId);
  const book = BIBLE_BOOKS.find((b) => b.id === Number(bookId));
  if (!version?.wldehId || !book?.slug) return null;

  const url = `https://cdn.jsdelivr.net/gh/wldeh/bible-api/bibles/${version.wldehId}/books/${book.slug}/chapters/${chapter}.json`;
  const res = await fetch(url);
  if (!res.ok) return null;

  const json = await res.json();
  if (!Array.isArray(json?.data)) return null;

  const verseMap = new Map();
  for (const item of json.data) {
    const num = Number(item.verse);
    if (!Number.isFinite(num) || verseMap.has(num)) continue;
    const cleaned = cleanVerseText(item.text);
    if (!cleaned) continue;
    verseMap.set(num, cleaned);
  }

  return Array.from(verseMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([verse, text]) => ({ verse, text }));
}

export async function fetchChapterVerses(versionId, bookId, chapter) {
  const bId = Number(bookId);
  const ch = Number(chapter);
  if (!versionId || !bId || !ch) return [];

  const cacheKey = `${versionId}_${bId}_${ch}`;
  const cached = readCachedChapter(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(`https://bolls.life/get-text/${encodeURIComponent(versionId)}/${bId}/${ch}/`);
    if (res.status === 429) {
      const fallback = await fetchFromWldeh(versionId, bId, ch);
      if (fallback && fallback.length > 0) {
        writeCachedChapter(cacheKey, fallback);
        return fallback;
      }
      throw new Error('Bible server is busy (rate limit). Please wait a moment and try again.');
    }
    if (!res.ok) {
      throw new Error('Failed to load Bible chapter.');
    }

    const data = await res.json();
    if (!Array.isArray(data)) {
      throw new Error('Unexpected Bible API response.');
    }

    const verses = data
      .map((item) => ({
        verse: Number(item.verse),
        text: cleanVerseText(item.text),
      }))
      .filter((v) => Number.isFinite(v.verse) && v.text.length > 0)
      .sort((a, b) => a.verse - b.verse);

    writeCachedChapter(cacheKey, verses);
    return verses;
  } catch (err) {
    const fallback = await fetchFromWldeh(versionId, bId, ch).catch(() => null);
    if (fallback && fallback.length > 0) {
      writeCachedChapter(cacheKey, fallback);
      return fallback;
    }
    throw err;
  }
}

export function formatBibleReference(book, chapter, fromVerse, toVerse, lang) {
  if (!book || !chapter || !fromVerse) return '';
  const bookName = lang === 'ta' ? book.nameTa : book.nameEn;
  const end = Number(toVerse) > Number(fromVerse) ? `-${toVerse}` : '';
  return `${bookName} ${chapter}:${fromVerse}${end}`;
}
