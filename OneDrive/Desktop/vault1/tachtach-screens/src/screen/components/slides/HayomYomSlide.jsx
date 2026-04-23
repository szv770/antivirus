import React from 'react';
import { fonts } from '../../styles/tokens.js';

export default function HayomYomSlide({ cache, tokens }) {
  const hayomYom = cache?.hayomYom || {};

  return (
    <div style={{ width: '100%', maxWidth: '700px' }}>
      {/* Hebrew text */}
      {hayomYom.he && (
        <div style={{
          fontFamily: fonts.hebrewPrimary,
          fontSize: '22px',
          fontWeight: 500,
          color: tokens.text,
          lineHeight: 1.8,
          marginBottom: '24px',
          textAlign: 'right',
        }}>
          {hayomYom.he}
        </div>
      )}

      {/* Ornamental divider */}
      {hayomYom.he && hayomYom.en && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '12px',
          margin: '20px 0',
        }}>
          <div style={{ flex: 1, height: '1px', background: `linear-gradient(to right, transparent, ${tokens.muted})` }} />
          <span style={{ color: tokens.gold, fontSize: '10px', letterSpacing: '0.3em' }}>{'\u2726 \u25C7 \u2726'}</span>
          <div style={{ flex: 1, height: '1px', background: `linear-gradient(to left, transparent, ${tokens.muted})` }} />
        </div>
      )}

      {/* English text */}
      {hayomYom.en && (
        <div style={{
          fontFamily: fonts.englishBody,
          fontSize: '16px',
          fontWeight: 400,
          color: tokens.dim,
          lineHeight: 1.8,
          direction: 'ltr',
          textAlign: 'left',
          fontStyle: 'italic',
        }}>
          {hayomYom.en}
        </div>
      )}
    </div>
  );
}
