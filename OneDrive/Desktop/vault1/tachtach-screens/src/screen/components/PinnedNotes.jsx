import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fonts } from '../styles/tokens.js';

export default function PinnedNotes({ pinned, tokens, visibility }) {
  const [startIndex, setStartIndex] = useState(0);
  const MAX_VISIBLE = 3;

  // Auto-scroll if more than 3
  useEffect(() => {
    if (!pinned || pinned.length <= MAX_VISIBLE) return;
    const id = setInterval(() => {
      setStartIndex(prev => (prev + 1) % pinned.length);
    }, 4000);
    return () => clearInterval(id);
  }, [pinned?.length]);

  if (visibility?.pinnedNotes === false || !pinned?.length) return null;

  const visible = [];
  for (let i = 0; i < Math.min(MAX_VISIBLE, pinned.length); i++) {
    visible.push(pinned[(startIndex + i) % pinned.length]);
  }

  return (
    <div style={{ padding: '16px', marginTop: '16px' }}>
      {/* Ornamental divider */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '12px',
        }}
      >
        <div
          style={{
            flex: 1,
            height: '1px',
            background: `linear-gradient(to right, transparent, ${tokens.muted})`,
          }}
        />
        <span style={{ color: tokens.gold, fontSize: '10px' }}>✦</span>
        <div
          style={{
            flex: 1,
            height: '1px',
            background: `linear-gradient(to left, transparent, ${tokens.muted})`,
          }}
        />
      </div>

      <AnimatePresence mode="popLayout">
        {visible.map(note => (
          <motion.div
            key={note.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4 }}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              padding: '6px 0',
            }}
          >
            <span style={{ color: tokens.gold, fontSize: '8px', marginTop: '6px' }}>
              ◉
            </span>
            <span
              style={{
                fontFamily: fonts.hebrewPrimary,
                fontSize: '15px',
                fontWeight: 500,
                color: tokens.text,
                lineHeight: 1.4,
              }}
            >
              {note.textHe || note.textEn || note.text}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
