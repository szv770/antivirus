import React from 'react';
import { fonts } from '../styles/tokens.js';

export default function HebrewDate({ hebrewDate, parsha, omer, tokens, visibility }) {
  const englishDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div style={{ textAlign: 'center', padding: '0 16px' }}>
      {/* Ornamental divider */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          margin: '12px 0',
        }}
      >
        <div
          style={{
            flex: 1,
            height: '1px',
            background: `linear-gradient(to right, transparent, ${tokens.muted})`,
          }}
        />
        <span style={{ color: tokens.gold, fontSize: '10px', letterSpacing: '0.2em' }}>
          ✦
        </span>
        <div
          style={{
            flex: 1,
            height: '1px',
            background: `linear-gradient(to left, transparent, ${tokens.muted})`,
          }}
        />
      </div>

      {/* Hebrew date - large */}
      {visibility?.hebrewDate !== false && hebrewDate?.hebrew && (
        <div
          style={{
            fontFamily: fonts.hebrewDisplay,
            fontSize: '52px',
            fontWeight: 500,
            color: tokens.text,
            lineHeight: 1.2,
            marginBottom: '4px',
          }}
        >
          {hebrewDate.hebrew}
        </div>
      )}

      {/* English date - smaller */}
      <div
        style={{
          fontFamily: fonts.englishBody,
          fontSize: '16px',
          color: tokens.dim,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          direction: 'ltr',
          marginBottom: '16px',
        }}
      >
        {englishDate}
      </div>

      {/* Parsha badge */}
      {visibility?.parsha !== false && parsha?.hebrew && (
        <div
          style={{
            display: 'inline-block',
            padding: '4px 16px',
            background: tokens.goldBg,
            border: `1px solid ${tokens.goldBd}`,
            borderRadius: '4px',
            marginBottom: '8px',
          }}
        >
          <span
            style={{
              fontFamily: fonts.hebrewPrimary,
              fontSize: '18px',
              fontWeight: 500,
              color: tokens.gold,
            }}
          >
            פרשת {parsha.hebrew}
          </span>
        </div>
      )}

      {/* Omer count */}
      {visibility?.omer !== false && omer?.count && (
        <div
          style={{
            fontFamily: fonts.hebrewPrimary,
            fontSize: '16px',
            fontWeight: 500,
            color: tokens.gold,
            marginTop: '8px',
          }}
        >
          {omer.count} לעומר
        </div>
      )}
    </div>
  );
}
