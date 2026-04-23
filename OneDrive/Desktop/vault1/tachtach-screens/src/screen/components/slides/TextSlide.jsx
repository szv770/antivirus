import React from 'react';
import { fonts } from '../../styles/tokens.js';

export default function TextSlide({ slide, tokens }) {
  const { template, titleHe, titleEn, bodyHe, bodyEn, attribution } = slide || {};

  switch (template) {
    case 'headline':
      return (
        <div style={{ textAlign: 'center', width: '100%' }}>
          {titleHe && <div style={{ fontFamily: fonts.hebrewDisplay, fontSize: '72px', fontWeight: 700, color: tokens.text, lineHeight: 1.2 }}>{titleHe}</div>}
          {titleEn && <div style={{ fontFamily: fonts.englishDisplay, fontSize: '36px', fontWeight: 300, color: tokens.dim, direction: 'ltr', marginTop: '8px' }}>{titleEn}</div>}
        </div>
      );

    case 'quote':
      return (
        <div style={{ textAlign: 'center', width: '100%', maxWidth: '600px' }}>
          {bodyHe && (
            <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: '28px', fontWeight: 500, color: tokens.text, lineHeight: 1.7, marginBottom: '16px' }}>
              {bodyHe}
            </div>
          )}
          {bodyEn && (
            <div style={{ fontFamily: fonts.englishDisplay, fontSize: '20px', fontWeight: 300, fontStyle: 'italic', color: tokens.dim, direction: 'ltr', lineHeight: 1.6 }}>
              {bodyEn}
            </div>
          )}
          {attribution && (
            <div style={{ fontFamily: fonts.englishBody, fontSize: '14px', color: tokens.muted, marginTop: '20px', direction: 'ltr' }}>
              — {attribution}
            </div>
          )}
        </div>
      );

    case 'info':
      return (
        <div style={{ width: '100%', maxWidth: '600px' }}>
          {titleHe && <div style={{ fontFamily: fonts.hebrewDisplay, fontSize: '36px', fontWeight: 500, color: tokens.gold, marginBottom: '20px' }}>{titleHe}</div>}
          {bodyHe && (
            <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: '20px', fontWeight: 500, color: tokens.text, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
              {bodyHe}
            </div>
          )}
          {bodyEn && (
            <div style={{ fontFamily: fonts.englishBody, fontSize: '14px', color: tokens.dim, lineHeight: 1.6, direction: 'ltr', marginTop: '16px', whiteSpace: 'pre-wrap' }}>
              {bodyEn}
            </div>
          )}
        </div>
      );

    case 'announcement':
    default:
      return (
        <div style={{ width: '100%', maxWidth: '600px', textAlign: 'center' }}>
          {titleHe && <div style={{ fontFamily: fonts.hebrewDisplay, fontSize: '42px', fontWeight: 500, color: tokens.gold, marginBottom: '16px' }}>{titleHe}</div>}
          {titleEn && <div style={{ fontFamily: fonts.englishBody, fontSize: '18px', color: tokens.dim, direction: 'ltr', marginBottom: '20px' }}>{titleEn}</div>}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '12px 0' }}>
            <div style={{ flex: 1, height: '1px', background: `linear-gradient(to right, transparent, ${tokens.muted})` }} />
            <span style={{ color: tokens.gold, fontSize: '10px' }}>✦</span>
            <div style={{ flex: 1, height: '1px', background: `linear-gradient(to left, transparent, ${tokens.muted})` }} />
          </div>
          {bodyHe && <div style={{ fontFamily: fonts.hebrewPrimary, fontSize: '22px', fontWeight: 500, color: tokens.text, lineHeight: 1.7 }}>{bodyHe}</div>}
          {bodyEn && <div style={{ fontFamily: fonts.englishBody, fontSize: '15px', color: tokens.dim, direction: 'ltr', marginTop: '12px', lineHeight: 1.6 }}>{bodyEn}</div>}
        </div>
      );
  }
}
