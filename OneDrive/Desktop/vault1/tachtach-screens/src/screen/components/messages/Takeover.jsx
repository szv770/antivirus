import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fonts } from '../../styles/tokens.js';

export default function Takeover({ takeover, tokens }) {
  return (
    <AnimatePresence>
      {takeover && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: tokens.bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            padding: '60px',
          }}
        >
          {/* Urgent indicator */}
          <div style={{
            width: '40px', height: '4px',
            background: '#C4342D',
            borderRadius: '2px',
            marginBottom: '32px',
          }} />

          {takeover.textHe && (
            <div style={{
              fontFamily: fonts.hebrewDisplay,
              fontSize: '64px',
              fontWeight: 700,
              color: tokens.text,
              textAlign: 'center',
              lineHeight: 1.3,
              marginBottom: '24px',
            }}>
              {takeover.textHe}
            </div>
          )}

          {takeover.textEn && (
            <div style={{
              fontFamily: fonts.englishDisplay,
              fontSize: '32px',
              fontWeight: 300,
              color: tokens.dim,
              textAlign: 'center',
              direction: 'ltr',
              lineHeight: 1.4,
            }}>
              {takeover.textEn}
            </div>
          )}

          {takeover.target && (
            <div style={{
              fontFamily: fonts.hebrewPrimary,
              fontSize: '20px',
              color: tokens.gold,
              marginTop: '32px',
            }}>
              {takeover.target}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
