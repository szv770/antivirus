import React, { useState } from 'react';
import { colors, adminFonts, inputStyle, buttonPrimary } from '../styles/admin-tokens.js';

export default function PinnedManager({ pinned = [], onCreate, onDelete }) {
  const [textHe, setTextHe] = useState('');
  const [textEn, setTextEn] = useState('');

  const handleAdd = async () => {
    if (!textHe && !textEn) return;
    await onCreate({ textHe, textEn });
    setTextHe('');
    setTextEn('');
  };

  return (
    <div>
      <h2 style={{ fontFamily: adminFonts.hebrewDisplay, fontSize: '24px', color: colors.gold, marginBottom: '20px' }}>
        {'\u05D4\u05E6\u05DE\u05D3\u05D5\u05EA'}
      </h2>

      {/* Inline create form */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Hebrew</label>
          <input
            type="text"
            value={textHe}
            onChange={(e) => setTextHe(e.target.value)}
            style={{ ...inputStyle, marginTop: '4px', direction: 'rtl' }}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>English</label>
          <input
            type="text"
            value={textEn}
            onChange={(e) => setTextEn(e.target.value)}
            style={{ ...inputStyle, marginTop: '4px' }}
          />
        </div>
        <button style={{ ...buttonPrimary, whiteSpace: 'nowrap' }} onClick={handleAdd}>
          Add
        </button>
      </div>

      {/* List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {pinned.map(item => (
          <div key={item.id} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 14px',
            background: colors.surface,
            borderRadius: '4px',
          }}>
            <span style={{ color: colors.gold, fontSize: '14px' }}>{'\u25C9'}</span>
            <span style={{
              flex: 1,
              fontFamily: adminFonts.hebrewPrimary,
              fontSize: '14px',
              color: colors.text,
              direction: 'rtl',
            }}>
              {item.textHe || item.textEn}
            </span>
            {item.textEn && item.textHe && (
              <span style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>
                {item.textEn}
              </span>
            )}
            <button
              onClick={() => onDelete(item.id)}
              style={{
                background: 'transparent',
                border: 'none',
                color: colors.danger,
                fontSize: '18px',
                cursor: 'pointer',
                padding: '0 4px',
              }}
            >
              {'\u00D7'}
            </button>
          </div>
        ))}
        {pinned.length === 0 && (
          <div style={{ fontFamily: adminFonts.englishBody, fontSize: '14px', color: colors.muted, padding: '20px 0', textAlign: 'center' }}>
            No pinned notes yet
          </div>
        )}
      </div>
    </div>
  );
}
