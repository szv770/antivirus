import React from 'react';

import { fonts } from '../../styles/tokens.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

function stripMishnehPrefix(text, isHebrew) {
  if (!text) return '';
  if (isHebrew) return text.replace(/^משנה\s+תורה[,،]?\s*/u, '').trim();
  return text.replace(/^Mishneh Torah[,]?\s*/i, '').trim();
}

function stripTrailingChapterRef(heRef) {
  return heRef
    .replace(/\s+[\u05D0-\u05EA][\u05F3''][–\-]?[\u05D0-\u05EA]?[\u05F3'']?\s*$/u, '')
    .replace(/\s+פרק\s+[\u05D0-\u05EA][\u05F3'']?\s*$/u, '')
    .trim();
}

function stripWithRashi(text) {
  if (!text) return text;
  return text
    .replace(/\s+with Rashi$/i, '')
    .replace(/\s+עם\s+פירוש\s+רש[״"]י\s*$/u, '')
    .replace(/\s+עם\s+רש[״"]י\s*$/u, '')
    .trim();
}

function renderLines(text) {
  if (typeof text !== 'string') return text;
  const lines = text.split('\n');
  if (lines.length === 1) return text;
  return lines.map((line, i) => (
    <React.Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </React.Fragment>
  ));
}

// ── Chips ─────────────────────────────────────────────────────────────────────

function ChapterChip({ chapter, tokens }) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '3px 11px',
      background: tokens.goldBg,
      border: `1px solid ${tokens.goldBd}`,
      borderRadius: '3px',
      fontFamily: fonts.hebrewPrimary,
      fontSize: '17px',
      fontWeight: 600,
      color: tokens.gold,
      margin: '0 3px',
      verticalAlign: 'middle',
    }}>
      {chapter}
    </span>
  );
}

function ArabicChip({ num, tokens }) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '3px 11px',
      background: tokens.goldBg,
      border: `1px solid ${tokens.goldBd}`,
      borderRadius: '3px',
      fontFamily: fonts.englishBody,
      fontSize: '17px',
      fontWeight: 600,
      color: tokens.gold,
      margin: '0 3px',
      verticalAlign: 'middle',
    }}>
      {num}
    </span>
  );
}

// ── SectionDivider ────────────────────────────────────────────────────────────

function SectionDivider({ tokens }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '14px 0' }}>
      <div style={{ flex: 1, height: '1px', background: `linear-gradient(to right, transparent, ${tokens.muted})` }} />
      <span style={{ color: tokens.gold, fontSize: '10px', letterSpacing: '0.3em' }}>{'\u2726 \u25C7 \u2726'}</span>
      <div style={{ flex: 1, height: '1px', background: `linear-gradient(to left, transparent, ${tokens.muted})` }} />
    </div>
  );
}

// ── VortCardLabel — decorative centered label for single-language card mode ───

function VortCardLabel({ label, isHebrew, tokens, compact, headScale = 1.0 }) {
  if (isHebrew) {
    const lblSize = Math.round((compact ? 13 : 15) * headScale);
    return (
      <div style={{
        direction: 'rtl',
        textAlign: 'center',
        marginBottom: '8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
      }}>
        <span style={{ color: tokens.gold, fontSize: '11px', opacity: 0.7 }}>✦</span>
        <span style={{
          fontFamily: fonts.hebrewDisplay,
          fontSize: `${lblSize}px`,
          fontWeight: 700,
          color: tokens.gold,
          letterSpacing: '0.06em',
        }}>
          {label}
        </span>
        <span style={{ color: tokens.gold, fontSize: '11px', opacity: 0.7 }}>✦</span>
      </div>
    );
  }
  // English
  const lblSize = Math.round((compact ? 11 : 13) * headScale);
  return (
    <div style={{
      direction: 'ltr',
      textAlign: 'center',
      marginBottom: '8px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '10px',
    }}>
      <span style={{ color: tokens.gold, fontSize: '10px', opacity: 0.6 }}>—</span>
      <span style={{
        fontFamily: fonts.englishDisplay,
        fontSize: `${lblSize}px`,
        fontWeight: 600,
        color: tokens.gold,
        textTransform: 'uppercase',
        letterSpacing: '0.14em',
      }}>
        {label}
      </span>
      <span style={{ color: tokens.gold, fontSize: '10px', opacity: 0.6 }}>—</span>
    </div>
  );
}

// ── StudyRow ──────────────────────────────────────────────────────────────────

function StudyRow({ labelHe, labelEn, value, valueHe, tokens, lang, compact = false, heScale = 1.0, headScale = 1.0, index = 0, excerptFirst, excerptLast }) {
  const hasHe = Boolean(valueHe);
  const hasEn = Boolean(value);
  if (!hasHe && !hasEn) return null;

  const displayHe = stripWithRashi(hasHe ? valueHe : '');
  const displayEn = stripWithRashi(value || '');
  const mb = compact ? '10px' : '14px';

  const hasExcerpt = excerptFirst || excerptLast;
  const excerptIsHe = /[\u05D0-\u05EA]/.test(excerptFirst || excerptLast || '');

  const cardStyle = {
    background: tokens.goldBg,
    borderRadius: '12px',
    borderTop: `2px solid ${tokens.gold}`,
    borderRight: `1px solid ${tokens.goldBd}`,
    borderBottom: `1px solid ${tokens.goldBd}`,
    borderLeft: `1px solid ${tokens.goldBd}`,
    boxShadow: '0 4px 18px rgba(0,0,0,0.18)',
    padding: compact ? '10px 18px' : '14px 22px',
    boxSizing: 'border-box',
  };

  if (lang === 'hebrew') {
    const heSize = Math.round((compact ? 20 : 23) * heScale);
    return (
      <div
        style={{
          ...cardStyle,
          marginBottom: mb,
          direction: 'rtl',
        }}
      >
        <VortCardLabel label={labelHe} isHebrew tokens={tokens} compact={compact} headScale={headScale} />
        <div style={{
          fontFamily: fonts.hebrewPrimary,
          fontSize: `${heSize}px`,
          fontWeight: 400,
          color: tokens.text,
          lineHeight: 1.45,
          direction: 'rtl',
          textAlign: 'center',
        }}>
          {renderLines(displayHe || displayEn)}
        </div>
        {hasExcerpt && (
          <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(212,168,75,0.15)', textAlign: 'center', direction: excerptIsHe ? 'rtl' : 'ltr' }}>
            <span style={{ fontFamily: excerptIsHe ? fonts.hebrewPrimary : fonts.englishBody, fontSize: compact ? '13px' : '15px', color: tokens.dim, lineHeight: 1.6 }}>
              {excerptFirst}
            </span>
            {excerptFirst && excerptLast && <span style={{ color: tokens.gold, margin: '0 10px', fontSize: '13px' }}>{'\u2026'}</span>}
            <span style={{ fontFamily: excerptIsHe ? fonts.hebrewPrimary : fonts.englishBody, fontSize: compact ? '13px' : '15px', color: tokens.dim, lineHeight: 1.6 }}>
              {excerptLast}
            </span>
          </div>
        )}
      </div>
    );
  }

  if (lang === 'english') {
    const enSize = compact ? 20 : 22;
    return (
      <div
        style={{
          ...cardStyle,
          marginBottom: mb,
          direction: 'ltr',
        }}
      >
        <VortCardLabel label={labelEn} isHebrew={false} tokens={tokens} compact={compact} headScale={headScale} />
        <div style={{
          fontFamily: fonts.englishBody,
          fontSize: `${enSize}px`,
          fontWeight: 400,
          color: tokens.text,
          lineHeight: 1.4,
          direction: 'ltr',
          textAlign: 'center',
        }}>
          {renderLines(displayEn || displayHe)}
        </div>
        {hasExcerpt && (
          <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(212,168,75,0.15)', textAlign: 'center', direction: excerptIsHe ? 'rtl' : 'ltr' }}>
            <span style={{ fontFamily: excerptIsHe ? fonts.hebrewPrimary : fonts.englishBody, fontSize: compact ? '13px' : '15px', color: tokens.dim, lineHeight: 1.6 }}>
              {excerptFirst}
            </span>
            {excerptFirst && excerptLast && <span style={{ color: tokens.gold, margin: '0 10px', fontSize: '13px' }}>{'\u2026'}</span>}
            <span style={{ fontFamily: excerptIsHe ? fonts.hebrewPrimary : fonts.englishBody, fontSize: compact ? '13px' : '15px', color: tokens.dim, lineHeight: 1.6 }}>
              {excerptLast}
            </span>
          </div>
        )}
      </div>
    );
  }

  // Both mode — clean two-column layout, no card/animation wrapper
  const heBothSize = Math.round((compact ? 20 : 22) * heScale);
  const enBothSize = compact ? '15px' : '17px';
  const colLblSize = `${Math.round((compact ? 11 : 12) * headScale)}px`;

  return (
    <div style={{ marginBottom: mb }}>
      <div style={{ display: 'flex', alignItems: 'stretch' }}>
        {/* English column — LEFT */}
        {hasEn && (
          <div style={{ flex: 1, direction: 'ltr', textAlign: 'left', paddingRight: hasHe ? '16px' : 0 }}>
            <div style={{ fontFamily: fonts.englishDisplay, fontSize: colLblSize, fontWeight: 700, color: tokens.gold, textTransform: 'uppercase', letterSpacing: '0.10em', marginBottom: '3px', opacity: 0.85 }}>
              {labelEn}
            </div>
            <div style={{ fontFamily: fonts.englishBody, fontSize: enBothSize, fontWeight: 400, color: tokens.text, lineHeight: 1.5 }}>
              {renderLines(displayEn)}
            </div>
          </div>
        )}
        {/* Vertical divider */}
        {hasHe && hasEn && (
          <div style={{ width: '1px', flexShrink: 0, alignSelf: 'stretch', background: tokens.goldBd || 'rgba(212,168,75,0.2)', margin: '2px 0' }} />
        )}
        {/* Hebrew column — RIGHT */}
        {hasHe && (
          <div style={{ flex: 1, direction: 'rtl', textAlign: 'right', paddingLeft: hasEn ? '16px' : 0 }}>
            <div style={{ fontFamily: fonts.hebrewDisplay, fontSize: colLblSize, fontWeight: 700, color: tokens.gold, letterSpacing: '0.04em', marginBottom: '3px', opacity: 0.85 }}>
              {labelHe}
            </div>
            <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: `${heBothSize}px`, fontWeight: 400, color: tokens.text, lineHeight: 1.5 }}>
              {renderLines(displayHe)}
            </div>
          </div>
        )}
      </div>
      {hasExcerpt && (
        <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: `1px solid ${tokens.goldBd}`, textAlign: 'center', direction: excerptIsHe ? 'rtl' : 'ltr' }}>
          <span style={{ fontFamily: excerptIsHe ? fonts.hebrewPrimary : fonts.englishBody, fontSize: compact ? '12px' : '14px', color: tokens.dim, lineHeight: 1.6 }}>
            {excerptFirst}
          </span>
          {excerptFirst && excerptLast && <span style={{ color: tokens.gold, margin: '0 10px', fontSize: '12px' }}>{'\u2026'}</span>}
          <span style={{ fontFamily: excerptIsHe ? fonts.hebrewPrimary : fonts.englishBody, fontSize: compact ? '12px' : '14px', color: tokens.dim, lineHeight: 1.6 }}>
            {excerptLast}
          </span>
        </div>
      )}
    </div>
  );
}

// ── RambamRow ─────────────────────────────────────────────────────────────────

function RambamRow({ labelHe, labelEn, data, tokens, lang, compact = false, heScale = 1.0, headScale = 1.0, index = 0 }) {
  if (!data) return null;
  const chips = data.chapters?.length > 0 ? data.chapters : [];
  const chaptersArabic = data.chaptersArabic?.length > 0 ? data.chaptersArabic : [];

  const heText = data.displayHe || stripTrailingChapterRef(stripMishnehPrefix(data.heRef || '', true));
  const enText = data.displayEn || stripMishnehPrefix(data.description || data.hilchos || '', false);
  const mb = compact ? '10px' : '14px';

  const cardStyle = {
    background: tokens.goldBg,
    borderRadius: '12px',
    borderTop: `2px solid ${tokens.gold}`,
    borderRight: `1px solid ${tokens.goldBd}`,
    borderBottom: `1px solid ${tokens.goldBd}`,
    borderLeft: `1px solid ${tokens.goldBd}`,
    boxShadow: '0 4px 18px rgba(0,0,0,0.18)',
    padding: compact ? '10px 18px' : '14px 22px',
    boxSizing: 'border-box',
  };

  if (lang === 'hebrew') {
    const heSize = Math.round((compact ? 20 : 23) * heScale);
    return (
      <div
        style={{
          ...cardStyle,
          marginBottom: mb,
          direction: 'rtl',
        }}
      >
        <VortCardLabel label={labelHe} isHebrew tokens={tokens} compact={compact} headScale={headScale} />
        <div style={{
          direction: 'rtl',
          textAlign: 'center',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '4px',
        }}>
          <span style={{
            fontFamily: fonts.hebrewPrimary,
            fontSize: `${heSize}px`,
            fontWeight: 400,
            color: tokens.text,
            lineHeight: 1.45,
          }}>
            {heText}
          </span>
          {chips.length > 0 && (
            <span style={{ display: 'inline-flex', gap: '3px', verticalAlign: 'middle' }}>
              {chips.map((ch, i) => <ChapterChip key={i} chapter={ch} tokens={tokens} />)}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (lang === 'english') {
    const enSize = compact ? 20 : 22;
    return (
      <div
        style={{
          ...cardStyle,
          marginBottom: mb,
          direction: 'ltr',
        }}
      >
        <VortCardLabel label={labelEn} isHebrew={false} tokens={tokens} compact={compact} headScale={headScale} />
        <div style={{
          direction: 'ltr',
          textAlign: 'center',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '4px',
        }}>
          <span style={{ fontFamily: fonts.englishBody, fontSize: `${enSize}px`, fontWeight: 400, color: tokens.text, lineHeight: 1.4 }}>
            {enText}
          </span>
          {chaptersArabic.map((n, i) => <ArabicChip key={i} num={n} tokens={tokens} />)}
        </div>
      </div>
    );
  }

  // Both mode — clean two-column layout, no card/animation wrapper
  const heBothSize = Math.round((compact ? 20 : 22) * heScale);
  const enBothSize = compact ? '15px' : '17px';
  const colLblSize = `${Math.round((compact ? 11 : 12) * headScale)}px`;

  return (
    <div style={{ marginBottom: mb, display: 'flex', alignItems: 'center' }}>
      {/* English — LEFT */}
      <div style={{ flex: 1, direction: 'ltr', textAlign: 'left', paddingRight: '12px' }}>
        <div style={{ fontFamily: fonts.englishDisplay, fontSize: colLblSize, fontWeight: 700, color: tokens.gold, textTransform: 'uppercase', letterSpacing: '0.10em', marginBottom: '3px', opacity: 0.85 }}>
          {labelEn}
        </div>
        <div style={{ fontFamily: fonts.englishBody, fontSize: enBothSize, fontWeight: 400, color: tokens.text, lineHeight: 1.5 }}>
          {enText}
        </div>
      </div>

      {/* Chips — CENTER (between the two columns, balanced) */}
      {chips.length > 0 && (
        <div style={{
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '4px',
          padding: '0 10px',
          flexShrink: 0,
          borderLeft: `1px solid ${tokens.goldBd || 'rgba(212,168,75,0.2)'}`,
          borderRight: `1px solid ${tokens.goldBd || 'rgba(212,168,75,0.2)'}`,
        }}>
          {chips.map((ch, i) => <ChapterChip key={i} chapter={ch} tokens={tokens} />)}
        </div>
      )}

      {/* Hebrew — RIGHT */}
      <div style={{ flex: 1, direction: 'rtl', textAlign: 'right', paddingLeft: '12px' }}>
        <div style={{ fontFamily: fonts.hebrewDisplay, fontSize: colLblSize, fontWeight: 700, color: tokens.gold, letterSpacing: '0.04em', marginBottom: '3px', opacity: 0.85 }}>
          {labelHe}
        </div>
        <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: `${heBothSize}px`, fontWeight: 400, color: tokens.text, lineHeight: 1.5 }}>
          {heText}
        </div>
      </div>
    </div>
  );
}

// ── TanyaExcerpt ──────────────────────────────────────────────────────────────

function TanyaExcerpt({ firstWords, lastWords, tokens }) {
  if (!firstWords && !lastWords) return null;
  const isHebrew = /[\u05D0-\u05EA]/.test(firstWords || lastWords || '');
  return (
    <div style={{
      marginTop: '-4px',
      marginBottom: '14px',
      padding: '8px 18px',
      background: tokens.goldBg || 'rgba(212,168,75,0.06)',
      borderRadius: '8px',
      border: `1px solid ${tokens.goldBd || 'rgba(212,168,75,0.15)'}`,
      textAlign: 'center',
      direction: isHebrew ? 'rtl' : 'ltr',
    }}>
      {firstWords && (
        <span style={{ fontFamily: isHebrew ? fonts.hebrewPrimary : fonts.englishBody, fontSize: '18px', color: tokens.dim, lineHeight: 1.7 }}>
          {firstWords}
        </span>
      )}
      {firstWords && lastWords && (
        <span style={{ color: tokens.gold, margin: '0 12px', fontSize: '15px' }}>{'\u2026'}</span>
      )}
      {lastWords && (
        <span style={{ fontFamily: isHebrew ? fonts.hebrewPrimary : fonts.englishBody, fontSize: '18px', color: tokens.dim, lineHeight: 1.7 }}>
          {lastWords}
        </span>
      )}
    </div>
  );
}

// ── LimudimSlide ──────────────────────────────────────────────────────────────

export default function LimudimSlide({ cache, tokens, settings, portrait = false, portraitLayout = 'compact' }) {
  const limudim = cache?.limudim || {};
  const rambam1 = cache?.rambam1;
  const rambam3 = cache?.rambam3;
  const seferHamitzvot = cache?.seferHamitzvot;
  const tanyaYomi = cache?.tanyaYomi;
  const lang = settings?.limudimLang || 'both';
  const compact = portrait && portraitLayout !== 'scroll';
  const heScale = settings?.hebrewFontScale ?? 1.0;
  const headScale = settings?.hebrewHeadingScale ?? settings?.hebrewFontScale ?? 1.0;

  const today = new Date().toISOString().slice(0, 10);
  const isStale = cache?.fetchedDate && cache.fetchedDate !== today;

  const hasChitas = limudim.chumash || limudim.chumashHe || limudim.tehillim || limudim.tehillimHe || limudim.tanya || limudim.tanyaHe;
  const hasSefer = Boolean(seferHamitzvot?.displayEn || seferHamitzvot?.displayHe);
  const hasRambam = rambam1 || rambam3 || hasSefer;
  const hasTanyaYomi = Boolean(tanyaYomi?.description || tanyaYomi?.heRef);

  return (
    <div style={{ width: '100%', maxWidth: '760px', padding: '6px 20px 16px', boxSizing: 'border-box' }}>
      {isStale && (
        <div style={{ padding: '4px 12px', marginBottom: '12px', background: 'rgba(184,128,58,0.1)', border: '1px solid rgba(184,128,58,0.25)', borderRadius: '3px', fontFamily: fonts.englishBody, fontSize: '11px', color: tokens.copper || tokens.gold, textAlign: 'center' }}>
          Data from {cache.fetchedDate} — may need refresh
        </div>
      )}

      {hasChitas && (
        <>
          <StudyRow labelHe="חומש" labelEn="Chumash" value={limudim.chumash} valueHe={limudim.chumashHe} tokens={tokens} lang={lang} compact={compact} heScale={heScale} headScale={headScale} index={0} />
          <StudyRow labelHe="תהילים" labelEn="Tehillim" value={limudim.tehillim} valueHe={limudim.tehillimHe} tokens={tokens} lang={lang} compact={compact} heScale={heScale} headScale={headScale} index={1} />
          <StudyRow labelHe="תניא" labelEn="Tanya" value={limudim.tanya} valueHe={limudim.tanyaHe} tokens={tokens} lang={lang} compact={compact} heScale={heScale} headScale={headScale} index={2} excerptFirst={limudim.tanyaFirstWords} excerptLast={limudim.tanyaLastWords} />
        </>
      )}

      {hasChitas && hasRambam && <SectionDivider tokens={tokens} />}

      {hasRambam && (
        <>
          <RambamRow labelHe="רמב״ם פרק אחד" labelEn="Rambam 1 Chapter" data={rambam1} tokens={tokens} lang={lang} compact={compact} heScale={heScale} headScale={headScale} index={3} />
          <RambamRow labelHe="רמב״ם ג׳ פרקים" labelEn="Rambam 3 Chapters" data={rambam3} tokens={tokens} lang={lang} compact={compact} heScale={heScale} headScale={headScale} index={4} />
          {hasSefer && (
            <StudyRow
              labelHe="ספר המצות"
              labelEn="Sefer HaMitzvot"
              value={seferHamitzvot.displayEn}
              valueHe={seferHamitzvot.displayHe}
              tokens={tokens}
              lang={lang}
              compact={compact}
              heScale={heScale}
              headScale={headScale}
              index={5}
            />
          )}
        </>
      )}

      {(hasChitas || hasRambam) && hasTanyaYomi && <SectionDivider tokens={tokens} />}

      {hasTanyaYomi && (
        <StudyRow labelHe="תניא יומי" labelEn="Tanya Yomi" value={tanyaYomi.description} valueHe={tanyaYomi.heRef} tokens={tokens} lang={lang} compact={compact} heScale={heScale} headScale={headScale} index={5} />
      )}
    </div>
  );
}
