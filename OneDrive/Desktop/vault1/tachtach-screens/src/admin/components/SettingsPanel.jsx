import React, { useState, useEffect } from 'react';
import { colors, adminFonts, inputStyle, buttonPrimary, buttonSecondary } from '../styles/admin-tokens.js';

function Section({ title, children }) {
  return (
    <div style={{
      background: colors.surface,
      borderRadius: '4px',
      border: `1px solid ${colors.muted}`,
      padding: '18px 20px',
      marginBottom: '16px',
    }}>
      <h3 style={{
        fontFamily: adminFonts.englishBody,
        fontSize: '15px',
        color: colors.text,
        marginBottom: '14px',
      }}>
        {title}
      </h3>
      {children}
    </div>
  );
}

function ThemeButton({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        ...buttonSecondary,
        padding: '6px 16px',
        fontSize: '13px',
        background: active ? colors.goldBg : 'transparent',
        borderColor: active ? colors.gold : colors.muted,
        color: active ? colors.gold : colors.text,
      }}
    >
      {label}
    </button>
  );
}

export default function SettingsPanel({ settings = {}, onSave }) {
  const [local, setLocal] = useState(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setLocal(settings); }, [settings]);

  const update = (key, value) => setLocal(prev => ({ ...prev, [key]: value }));
  const updateNested = (parent, key, value) =>
    setLocal(prev => ({ ...prev, [parent]: { ...(prev[parent] || {}), [key]: value } }));

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(local); } finally { setSaving(false); }
  };

  const visibility = local.visibility || {};

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: adminFonts.hebrewDisplay, fontSize: '24px', color: colors.gold }}>
          {'\u05D4\u05D2\u05D3\u05E8\u05D5\u05EA'}
        </h2>
        <button style={buttonPrimary} onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <Section title="Location">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div>
            <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Zip Code</label>
            <input
              type="text"
              value={local.zipCode || ''}
              onChange={(e) => update('zipCode', e.target.value)}
              style={{ ...inputStyle, marginTop: '4px' }}
            />
          </div>
          <div>
            <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Chabad Location ID</label>
            <input
              type="text"
              value={local.chabadLocationId || ''}
              onChange={(e) => update('chabadLocationId', e.target.value)}
              style={{ ...inputStyle, marginTop: '4px' }}
            />
          </div>
        </div>
      </Section>

      <Section title="Theme">
        <div style={{ display: 'flex', gap: '8px' }}>
          <ThemeButton label="Dark" active={local.theme === 'dark'} onClick={() => update('theme', 'dark')} />
          <ThemeButton label="Parchment" active={local.theme === 'parchment'} onClick={() => update('theme', 'parchment')} />
          <ThemeButton label="Custom" active={local.theme === 'custom'} onClick={() => update('theme', 'custom')} />
        </div>
      </Section>

      <Section title="Scheduler">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={local.trackA || false}
              onChange={(e) => update('trackA', e.target.checked)}
            />
            <span style={{ fontFamily: adminFonts.englishBody, fontSize: '14px', color: colors.text }}>Track A</span>
          </label>
          <div>
            <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Track B Time</label>
            <input
              type="text"
              value={local.trackBTime || ''}
              onChange={(e) => update('trackBTime', e.target.value)}
              placeholder="e.g. 14:30"
              style={{ ...inputStyle, marginTop: '4px', width: '140px' }}
            />
          </div>
        </div>
      </Section>

      <Section title="Visibility">
        {[
          { key: 'clock', label: 'Clock' },
          { key: 'hebrewDate', label: 'Hebrew Date' },
          { key: 'parsha', label: 'Parsha' },
          { key: 'omer', label: 'Omer Counter' },
          { key: 'pinnedNotes', label: 'Pinned Notes' },
        ].map(item => (
          <label key={item.key} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            padding: '4px 0',
          }}>
            <input
              type="checkbox"
              checked={visibility[item.key] !== false}
              onChange={(e) => updateNested('visibility', item.key, e.target.checked)}
            />
            <span style={{ fontFamily: adminFonts.englishBody, fontSize: '14px', color: colors.text }}>
              {item.label}
            </span>
          </label>
        ))}
      </Section>
    </div>
  );
}
