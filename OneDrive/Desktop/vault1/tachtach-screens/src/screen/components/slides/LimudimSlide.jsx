import React from 'react';
import { fonts } from '../../styles/tokens.js';

function ChapterChip({ chapter, tokens }) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 10px',
      background: tokens.goldBg,
      border: `1px solid ${tokens.goldBd}`,
      borderRadius: '3px',
      fontFamily: fonts.hebrewPrimary,
      fontSize: '16px',
      fontWeight: 500,
      color: tokens.gold,
      margin: '0 3px',
    }}>
      {chapter}
    </span>
  );
}

function StudyRow({ labelHe, labelEn, value, tokens }) {
  return (
    <div style={{ marginBottom: '20px', borderLeft: `2px solid ${tokens.goldBd}`, paddingLeft: '14px' }}>
      <div style={{
        fontFamily: fonts.hebrewPrimary,
        fontSize: '14px',
        fontWeight: 500,
        color: tokens.gold,
        letterSpacing: '0.04em',
        marginBottom: '4px',
      }}>
        {labelHe}
        <span style={{
          fontFamily: fonts.englishBody,
          fontSize: '10px',
          color: tokens.dim,
          marginRight: '8px',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          direction: 'ltr',
          display: 'inline-block',
        }}>
          {labelEn}
        </span>
      </div>
      <div style={{
        fontFamily: fonts.hebrewPrimary,
        fontSize: '18px',
        fontWeight: 500,
        color: tokens.text,
        lineHeight: 1.5,
      }}>
        {value}
      </div>
    </div>
  );
}

export default function LimudimSlide({ cache, tokens }) {
  const limudim = cache?.limudim || {};
  const rambam1 = cache?.rambam1;
  const rambam3 = cache?.rambam3;
  const tanyaYomi = cache?.tanyaYomi;

  return (
    <div style={{ width: '100%', maxWidth: '600px' }}>
      {/* Chitas */}
      {limudim.chumash && <StudyRow labelHe="חומש" labelEn="Chumash" value={limudim.chumash} tokens={tokens} />}
      {limudim.tehillim && <StudyRow labelHe="תהילים" labelEn="Tehillim" value={limudim.tehillim} tokens={tokens} />}
      {limudim.tanya && <StudyRow labelHe="תניא" labelEn="Tanya" value={limudim.tanya} tokens={tokens} />}

      {/* Rambam 1ch */}
      {rambam1 && (
        <div style={{ marginBottom: '20px' }}>
          <div style={{
            fontFamily: fonts.hebrewPrimary, fontSize: '14px', fontWeight: 500,
            color: tokens.gold, marginBottom: '4px',
          }}>
            רמב״ם פרק אחד
            <span style={{ fontFamily: fonts.englishBody, fontSize: '10px', color: tokens.dim, marginRight: '8px', textTransform: 'uppercase', letterSpacing: '0.1em', direction: 'ltr', display: 'inline-block' }}>
              Rambam 1 Chapter
            </span>
          </div>
          <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: '18px', fontWeight: 500, color: tokens.text }}>
            {rambam1.seferHe && <span>{rambam1.seferHe} — </span>}
            {rambam1.hilchos}
            {rambam1.chapters?.length > 0 && (
              <span style={{ marginRight: '8px' }}>
                {rambam1.chapters.map((ch, i) => <ChapterChip key={i} chapter={ch} tokens={tokens} />)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Rambam 3ch */}
      {rambam3 && (
        <div style={{ marginBottom: '20px' }}>
          <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: '14px', fontWeight: 500, color: tokens.gold, marginBottom: '4px' }}>
            רמב״ם ג׳ פרקים
            <span style={{ fontFamily: fonts.englishBody, fontSize: '10px', color: tokens.dim, marginRight: '8px', textTransform: 'uppercase', letterSpacing: '0.1em', direction: 'ltr', display: 'inline-block' }}>
              Rambam 3 Chapters
            </span>
          </div>
          <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: '18px', fontWeight: 500, color: tokens.text }}>
            {rambam3.seferHe && <span>{rambam3.seferHe} — </span>}
            {rambam3.hilchos}
            {rambam3.chapters?.length > 0 && (
              <span style={{ marginRight: '8px' }}>
                {rambam3.chapters.map((ch, i) => <ChapterChip key={i} chapter={ch} tokens={tokens} />)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Tanya Yomi */}
      {tanyaYomi?.description && (
        <StudyRow labelHe="תניא יומי" labelEn="Tanya Yomi" value={tanyaYomi.description} tokens={tokens} />
      )}
    </div>
  );
}
