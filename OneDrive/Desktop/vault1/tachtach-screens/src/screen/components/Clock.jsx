import React from 'react';
import { motion } from 'framer-motion';
import { fonts } from '../styles/tokens.js';

export default function Clock({ formatted, ampm, seconds, tokens }) {
  const parts = formatted.split(':');
  const hours = parts[0] || '';
  const minutes = parts[1] || '';

  return (
    <div style={{ textAlign: 'center', padding: '32px 0 16px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'center',
          fontFamily: fonts.englishDisplay,
          fontWeight: 300,
          fontSize: 'clamp(80px, 10vw, 128px)',
          lineHeight: 1,
          color: tokens.text,
          letterSpacing: '-0.02em',
          direction: 'ltr',
        }}
      >
        <span>{hours}</span>
        <motion.span
          animate={{ opacity: [1, 0.2, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ margin: '0 2px' }}
        >
          :
        </motion.span>
        <span>{minutes}</span>
      </div>
      <div
        style={{
          fontFamily: fonts.englishDisplay,
          fontWeight: 300,
          fontSize: '24px',
          color: tokens.dim,
          letterSpacing: '0.1em',
          direction: 'ltr',
          marginTop: '-4px',
        }}
      >
        {ampm}
      </div>
    </div>
  );
}
