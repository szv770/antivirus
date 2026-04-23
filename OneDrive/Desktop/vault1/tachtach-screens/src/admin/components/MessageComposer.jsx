import React, { useState } from 'react';
import { colors, adminFonts, inputStyle, buttonPrimary, buttonDanger } from '../styles/admin-tokens.js';

const MESSAGE_TYPES = [
  { value: 'banner', he: '\u05D1\u05E0\u05E8', en: 'Banner', desc: 'Scrolling text across top of screen' },
  { value: 'board', he: '\u05DC\u05D5\u05D7', en: 'Board', desc: 'Posted to the message board slide' },
  { value: 'takeover', he: '\u05D4\u05E9\u05EA\u05DC\u05D8\u05D5\u05EA', en: 'Takeover', desc: 'Full-screen urgent message' },
];

const EXPIRY_OPTIONS = [
  { value: '', label: 'Manual dismiss' },
  { value: '5', label: '5 minutes' },
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '60', label: '1 hour' },
  { value: 'eod', label: 'End of day' },
];

function computeExpiry(value) {
  if (!value) return null;
  if (value === 'eod') {
    const d = new Date();
    d.setHours(23, 59, 59, 999);
    return d.toISOString();
  }
  return new Date(Date.now() + Number(value) * 60000).toISOString();
}

export default function MessageComposer({ messages = [], onCreate, onDelete }) {
  const [type, setType] = useState('banner');
  const [textHe, setTextHe] = useState('');
  const [textEn, setTextEn] = useState('');
  const [target, setTarget] = useState('');
  const [expiry, setExpiry] = useState('');

  const handleSend = async () => {
    if (!textHe && !textEn) return;
    await onCreate({
      type,
      textHe,
      textEn,
      target: type === 'board' ? target || undefined : undefined,
      expiresAt: computeExpiry(expiry),
    });
    setTextHe('');
    setTextEn('');
    setTarget('');
    setExpiry('');
  };

  const formatExpiry = (iso) => {
    if (!iso) return 'Manual';
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div>
      <h2 style={{ fontFamily: adminFonts.hebrewDisplay, fontSize: '24px', color: colors.gold, marginBottom: '20px' }}>
        {'\u05D4\u05D5\u05D3\u05E2\u05D5\u05EA'}
      </h2>

      {/* Type selector */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '20px' }}>
        {MESSAGE_TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => setType(t.value)}
            style={{
              padding: '14px',
              background: type === t.value ? colors.goldBg : colors.surface,
              border: `1px solid ${type === t.value ? colors.goldBd : colors.muted}`,
              borderRadius: '4px',
              cursor: 'pointer',
              textAlign: 'center',
            }}
          >
            <div style={{ fontFamily: adminFonts.hebrewPrimary, fontSize: '16px', color: type === t.value ? colors.gold : colors.text }}>
              {t.he}
            </div>
            <div style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim, marginTop: '2px' }}>
              {t.en}
            </div>
            <div style={{ fontFamily: adminFonts.englishBody, fontSize: '11px', color: colors.muted, marginTop: '4px' }}>
              {t.desc}
            </div>
          </button>
        ))}
      </div>

      {/* Text inputs */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
        <div>
          <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Hebrew</label>
          <textarea
            value={textHe}
            onChange={(e) => setTextHe(e.target.value)}
            rows={3}
            style={{ ...inputStyle, marginTop: '4px', resize: 'vertical', direction: 'rtl' }}
          />
        </div>
        <div>
          <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>English</label>
          <textarea
            value={textEn}
            onChange={(e) => setTextEn(e.target.value)}
            rows={3}
            style={{ ...inputStyle, marginTop: '4px', resize: 'vertical' }}
          />
        </div>
      </div>

      {/* Target (board only) */}
      {type === 'board' && (
        <div style={{ marginBottom: '14px' }}>
          <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Target</label>
          <input
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="e.g. grade-5, all"
            style={{ ...inputStyle, marginTop: '4px' }}
          />
        </div>
      )}

      {/* Expiry + Send */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', marginBottom: '32px' }}>
        <div>
          <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Expires</label>
          <select
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            style={{ ...inputStyle, marginTop: '4px', width: '160px' }}
          >
            {EXPIRY_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <button style={buttonPrimary} onClick={handleSend}>
          Send Message
        </button>
      </div>

      {/* Active messages */}
      {messages.length > 0 && (
        <div>
          <h3 style={{
            fontFamily: adminFonts.englishBody,
            fontSize: '14px',
            color: colors.dim,
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '10px',
          }}>
            Active Messages
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {messages.map(msg => (
              <div key={msg.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 14px',
                background: colors.surface,
                borderRadius: '4px',
              }}>
                <span style={{
                  fontFamily: adminFonts.englishBody,
                  fontSize: '11px',
                  color: colors.gold,
                  background: colors.goldBg,
                  border: `1px solid ${colors.goldBd}`,
                  borderRadius: '3px',
                  padding: '2px 8px',
                  textTransform: 'uppercase',
                }}>
                  {msg.type}
                </span>
                <span style={{
                  flex: 1,
                  fontFamily: adminFonts.hebrewPrimary,
                  fontSize: '14px',
                  color: colors.text,
                  direction: 'rtl',
                }}>
                  {msg.textHe || msg.textEn}
                </span>
                <span style={{ fontFamily: adminFonts.englishBody, fontSize: '12px', color: colors.muted }}>
                  {formatExpiry(msg.expiresAt)}
                </span>
                <button
                  onClick={() => onDelete(msg.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: colors.danger,
                    fontSize: '16px',
                    cursor: 'pointer',
                    padding: '0 4px',
                  }}
                >
                  {'\u00D7'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
