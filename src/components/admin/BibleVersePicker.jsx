import { useState, useEffect, useRef } from 'react';
import { BookOpen, Loader2, ArrowLeftRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { BIBLE_BOOKS } from '../../constants/bibleData';
import { fetchChapterVerses, formatBibleReference } from '../../services/bibleService';
import styles from '../../pages/admin/AdminStyles.module.css';

const OT_BOOKS = BIBLE_BOOKS.filter((b) => b.testament === 'OT');
const NT_BOOKS = BIBLE_BOOKS.filter((b) => b.testament === 'NT');

export default function BibleVersePicker({
  lang,
  versions,
  defaultVersion,
  onSelectVerse,
  syncSource,
  onSelectionChange,
}) {
  const [version, setVersion] = useState(defaultVersion || versions[0]?.id || '');
  const [bookId, setBookId] = useState('');
  const [chapter, setChapter] = useState('');
  const [fromVerse, setFromVerse] = useState('');
  const [toVerse, setToVerse] = useState('');
  const [verses, setVerses] = useState([]);
  const [loading, setLoading] = useState(false);

  const pendingSyncRef = useRef(null);
  const onSelectVerseRef = useRef(onSelectVerse);
  const onSelectionChangeRef = useRef(onSelectionChange);
  const verseSelectionRef = useRef({ fromVerse: '', toVerse: '' });

  useEffect(() => {
    onSelectVerseRef.current = onSelectVerse;
  }, [onSelectVerse]);

  useEffect(() => {
    onSelectionChangeRef.current = onSelectionChange;
  }, [onSelectionChange]);

  useEffect(() => {
    verseSelectionRef.current = { fromVerse, toVerse };
  }, [fromVerse, toVerse]);

  const selectedBook = BIBLE_BOOKS.find((b) => b.id === Number(bookId)) || null;
  const chapterCount = selectedBook?.chapters || 0;

  // Notify parent so the paired picker can offer one-click sync
  useEffect(() => {
    if (onSelectionChangeRef.current) {
      onSelectionChangeRef.current({ bookId, chapter, fromVerse, toVerse });
    }
  }, [bookId, chapter, fromVerse, toVerse]);

  const applyVerseRange = (verseList, targetVersion, targetBook, targetChapter, startV, endV) => {
    const startNum = Number(startV);
    const endNum = endV && Number(endV) > startNum ? Number(endV) : startNum;
    if (!startNum || !targetBook || !targetChapter) return;

    const selected = verseList.filter((v) => v.verse >= startNum && v.verse <= endNum);
    if (selected.length === 0) return;

    const combinedText = selected.map((v) => v.text).join(' ');
    const reference = formatBibleReference(targetBook, targetChapter, startNum, endNum, lang);

    if (combinedText.length > 500) {
      toast('Verse text was trimmed to fit the 500-character limit.', { icon: 'ℹ️' });
    }

    onSelectVerseRef.current({
      version: targetVersion,
      reference,
      text: combinedText.slice(0, 500),
    });
  };

  // Load chapter verses whenever version + bookId + chapter are all chosen
  useEffect(() => {
    if (!version || !bookId || !chapter) {
      setVerses([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetchChapterVerses(version, bookId, chapter)
      .then((list) => {
        if (cancelled) return;
        setVerses(list);

        const currentFrom = verseSelectionRef.current.fromVerse;
        const currentTo = verseSelectionRef.current.toVerse;
        const pending = pendingSyncRef.current;
        const book = BIBLE_BOOKS.find((b) => b.id === Number(bookId));

        if (pending) {
          pendingSyncRef.current = null;
          const validFrom = list.some((v) => v.verse === Number(pending.fromVerse)) ? pending.fromVerse : '';
          const validTo =
            pending.toVerse && Number(pending.toVerse) > Number(validFrom) && list.some((v) => v.verse === Number(pending.toVerse))
              ? pending.toVerse
              : '';
          setFromVerse(validFrom);
          setToVerse(validTo);
          if (validFrom) {
            const selected = list.filter((v) => v.verse >= Number(validFrom) && v.verse <= (validTo ? Number(validTo) : Number(validFrom)));
            if (selected.length > 0 && book) {
              const combinedText = selected.map((v) => v.text).join(' ');
              if (combinedText.length > 500) {
                toast('Verse text was trimmed to fit the 500-character limit.', { icon: 'ℹ️' });
              }
              onSelectVerseRef.current({
                version,
                reference: formatBibleReference(book, chapter, validFrom, validTo, lang),
                text: combinedText.slice(0, 500),
              });
            }
          }
        } else if (currentFrom) {
          const validFrom = list.some((v) => v.verse === Number(currentFrom)) ? currentFrom : '';
          const validTo =
            currentTo && Number(currentTo) > Number(validFrom) && list.some((v) => v.verse === Number(currentTo))
              ? currentTo
              : '';
          if (validFrom !== currentFrom) setFromVerse(validFrom);
          if (validTo !== currentTo) setToVerse(validTo);
          if (validFrom) {
            const selected = list.filter((v) => v.verse >= Number(validFrom) && v.verse <= (validTo ? Number(validTo) : Number(validFrom)));
            if (selected.length > 0 && book) {
              const combinedText = selected.map((v) => v.text).join(' ');
              if (combinedText.length > 500) {
                toast('Verse text was trimmed to fit the 500-character limit.', { icon: 'ℹ️' });
              }
              onSelectVerseRef.current({
                version,
                reference: formatBibleReference(book, chapter, validFrom, validTo, lang),
                text: combinedText.slice(0, 500),
              });
            }
          }
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setVerses([]);
        toast.error(err?.message || 'Unable to load Bible verses right now.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [version, bookId, chapter, lang]);

  const handleVersionChange = (e) => {
    setVersion(e.target.value);
  };

  const handleBookChange = (e) => {
    setBookId(e.target.value);
    setChapter('');
    setFromVerse('');
    setToVerse('');
    setVerses([]);
  };

  const handleChapterChange = (e) => {
    setChapter(e.target.value);
    setFromVerse('');
    setToVerse('');
  };

  const handleFromVerseChange = (e) => {
    const val = e.target.value;
    setFromVerse(val);
    setToVerse('');
    if (val && selectedBook && chapter) {
      applyVerseRange(verses, version, selectedBook, chapter, val, '');
    }
  };

  const handleToVerseChange = (e) => {
    const val = e.target.value;
    setToVerse(val);
    if (fromVerse && selectedBook && chapter) {
      applyVerseRange(verses, version, selectedBook, chapter, fromVerse, val);
    }
  };

  const handleSyncFromOther = () => {
    if (!syncSource?.bookId || !syncSource?.chapter) return;
    pendingSyncRef.current = {
      fromVerse: syncSource.fromVerse || '',
      toVerse: syncSource.toVerse || '',
    };
    const sameChapter =
      String(bookId) === String(syncSource.bookId) && String(chapter) === String(syncSource.chapter);
    setBookId(String(syncSource.bookId));
    setChapter(String(syncSource.chapter));
    if (sameChapter && verses.length > 0) {
      pendingSyncRef.current = null;
      const nextFrom = syncSource.fromVerse || '';
      const nextTo = syncSource.toVerse || '';
      setFromVerse(nextFrom);
      setToVerse(nextTo);
      if (nextFrom) {
        const book = BIBLE_BOOKS.find((b) => b.id === Number(syncSource.bookId));
        applyVerseRange(verses, version, book, syncSource.chapter, nextFrom, nextTo);
      }
    }
  };

  const canSync = Boolean(syncSource?.bookId && syncSource?.chapter && syncSource?.fromVerse);
  const otLabel = lang === 'ta' ? 'பழைய ஏற்பாடு (Old Testament)' : 'Old Testament';
  const ntLabel = lang === 'ta' ? 'புதிய ஏற்பாடு (New Testament)' : 'New Testament';
  const syncLabel = lang === 'ta' ? 'Same as English' : 'Same as Tamil';

  return (
    <div className={styles.biblePickerBox}>
      <div className={styles.biblePickerHeader}>
        <span className={styles.biblePickerTitle}>
          <BookOpen size={13} />
          Quick Pick Verse ({lang === 'ta' ? 'Tamil' : 'English'})
        </span>
        {canSync && (
          <button
            type="button"
            className={styles.bibleSyncBtn}
            onClick={handleSyncFromOther}
            title={`Copy book, chapter, and verse selection from ${lang === 'ta' ? 'English' : 'Tamil'}`}
          >
            <ArrowLeftRight size={12} />
            {syncLabel}
          </button>
        )}
      </div>

      <div className={styles.biblePickerGrid}>
        <div className={styles.biblePickerField}>
          <select value={version} onChange={handleVersionChange} aria-label={`${lang === 'ta' ? 'Tamil' : 'English'} Bible version`}>
            {versions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.biblePickerField}>
          <select value={bookId} onChange={handleBookChange} aria-label={`${lang === 'ta' ? 'Tamil' : 'English'} Bible book`}>
            <option value="">{lang === 'ta' ? 'Book / புத்தகம்' : 'Select Book'}</option>
            <optgroup label={otLabel}>
              {OT_BOOKS.map((b) => (
                <option key={b.id} value={b.id}>
                  {lang === 'ta' ? `${b.nameTa}` : b.nameEn}
                </option>
              ))}
            </optgroup>
            <optgroup label={ntLabel}>
              {NT_BOOKS.map((b) => (
                <option key={b.id} value={b.id}>
                  {lang === 'ta' ? `${b.nameTa}` : b.nameEn}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className={styles.biblePickerField}>
          <select
            value={chapter}
            onChange={handleChapterChange}
            disabled={!selectedBook}
            aria-label={`${lang === 'ta' ? 'Tamil' : 'English'} Bible chapter`}
          >
            <option value="">{lang === 'ta' ? 'Ch. / அதிகாரம்' : 'Chapter'}</option>
            {Array.from({ length: chapterCount }, (_, i) => i + 1).map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.biblePickerVersePair}>
          <div className={styles.biblePickerField} style={{ position: 'relative' }}>
            <select
              value={fromVerse}
              onChange={handleFromVerseChange}
              disabled={!chapter || loading || verses.length === 0}
              aria-label={`${lang === 'ta' ? 'Tamil' : 'English'} starting verse`}
            >
              <option value="">{loading ? 'Loading...' : (lang === 'ta' ? 'Verse / வசனம்' : 'Verse')}</option>
              {verses.map((v) => (
                <option key={v.verse} value={v.verse}>
                  {v.verse}
                </option>
              ))}
            </select>
            {loading && <Loader2 size={14} className={styles.biblePickerSpinner} />}
          </div>

          <select
            value={toVerse}
            onChange={handleToVerseChange}
            disabled={!fromVerse || loading || verses.length === 0}
            aria-label={`${lang === 'ta' ? 'Tamil' : 'English'} ending verse (optional)`}
            className={styles.bibleToSelect}
            title="Optional ending verse for a range"
          >
            <option value="">To</option>
            {verses
              .filter((v) => v.verse > Number(fromVerse))
              .map((v) => (
                <option key={v.verse} value={v.verse}>
                  {v.verse}
                </option>
              ))}
          </select>
        </div>
      </div>
    </div>
  );
}
