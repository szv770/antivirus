import React from 'react';
import defaultTokens, { fonts, getTokens } from '../styles/tokens.js';

export default function Layout({ leftColumn, rightColumn, progressDots, banner, theme = 'dark', tokens: tokensProp }) {
  const tokens = tokensProp || getTokens(theme) || defaultTokens;
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        margin: 0,
        padding: 0,
        overflow: 'hidden',
        fontFamily: fonts.hebrewPrimary,
        background: `
          radial-gradient(ellipse at 22% 22%, rgba(212,168,75,0.04) 0%, transparent 60%),
          radial-gradient(ellipse at 78% 78%, rgba(212,168,75,0.03) 0%, transparent 60%),
          ${tokens.bg}
        `,
      }}
    >
      {/* Grain overlay */}
      <svg
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          opacity: 0.06,
          mixBlendMode: 'overlay',
          zIndex: 1,
        }}
      >
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="4"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>

      {/* Outer hairline frame */}
      <div
        style={{
          position: 'fixed',
          inset: '12px',
          border: `1px solid ${tokens.framePrimary}`,
          pointerEvents: 'none',
          zIndex: 2,
        }}
      />

      {/* Inner hairline frame */}
      <div
        style={{
          position: 'fixed',
          inset: '15px',
          border: `1px solid ${tokens.frameSecondary}`,
          pointerEvents: 'none',
          zIndex: 2,
        }}
      />

      {/* Main grid layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, min(28%, 380px)) 1fr',
          gap: 0,
          height: '100%',
          width: '100%',
          position: 'relative',
          zIndex: 3,
          padding: '16px',
          boxSizing: 'border-box',
        }}
      >
        {/* Left column */}
        <div
          style={{
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            borderRight: `1px solid ${tokens.framePrimary}`,
            paddingRight: '20px',
          }}
        >
          {leftColumn}
        </div>

        {/* Right column with grid for dots at bottom */}
        <div
          style={{
            overflow: 'hidden',
            display: 'grid',
            gridTemplateRows: '1fr auto',
          }}
        >
          <div style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {rightColumn}
          </div>
          {progressDots && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
              {progressDots}
            </div>
          )}
        </div>
      </div>

      {/* Banner slot — inside frame, at bottom */}
      {banner && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: '15px',
            right: '15px',
            height: '36px',
            zIndex: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {banner}
        </div>
      )}
    </div>
  );
}
