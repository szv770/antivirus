import React from 'react';
import { motion } from 'framer-motion';
import { fonts } from '../../styles/tokens.js';

export default function Banner({ banners, tokens }) {
  if (!banners?.length) return null;

  const text = banners.map(b => b.textHe || b.textEn || b.text).join('    \u2726    ');
  const scrollDuration = Math.max(14, text.length * 0.22);

  return (
    <div style={{
      width: '100%',
      height: '34px',
      display: 'flex',
      alignItems: 'center',
      overflow: 'hidden',
      background: `linear-gradient(to top, ${tokens.bg}, rgba(18,16,12,0.95))`,
      borderTop: `1px solid ${tokens.framePrimary}`,
      position: 'relative',
    }}>
      {/* Left gradient fade */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '60px',
        height: '100%',
        background: `linear-gradient(to right, ${tokens.bg}, transparent)`,
        zIndex: 2,
        pointerEvents: 'none',
      }} />

      {/* Right gradient fade */}
      <div style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '60px',
        height: '100%',
        background: `linear-gradient(to left, ${tokens.bg}, transparent)`,
        zIndex: 2,
        pointerEvents: 'none',
      }} />

      <motion.div
        animate={{ x: ['100%', '-100%'] }}
        transition={{ duration: scrollDuration, repeat: Infinity, ease: 'linear' }}
        style={{
          whiteSpace: 'nowrap',
          fontFamily: fonts.hebrewPrimary,
          fontSize: '16px',
          fontWeight: 500,
          color: tokens.gold,
          zIndex: 1,
        }}
      >
        {text}
      </motion.div>
    </div>
  );
}
