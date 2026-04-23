import React, { useState } from 'react';
import { colors, adminFonts, inputStyle, buttonPrimary, buttonSecondary } from '../styles/admin-tokens.js';

const HEBREW_MONTHS = [
  'Tishrei', 'Cheshvan', 'Kislev', 'Teves', 'Shevat', 'Adar',
  'Adar II', 'Nissan', 'Iyar', 'Sivan', 'Tammuz', 'Av', 'Elul',
];

export default function CustomDaysEditor({ customDays = [], onCreate, onDelete }) {
  const [mode, setMode] = useState('hebrew');
  const [form, setForm] = useState({
    title: '', subtitle: '',
    hebrewMonth: 'Tishrei', hebrewDay: 1,
    gregorianMonth: 1, gregorianDay: 1,
    recurring: true,
  });

  const handleAdd = async () => {
    if (!form.title) return;
    const payload = {
      title: form.title,
      subtitle: form.subtitle || undefined,
      recurring: form.recurring,
    };
    if (mode === 'hebrew') {
      payload.hebrewMonth = form.hebrewMonth;
      payload.hebrewDay = form.hebrewDay;
    } else {
      payload.gregorianMonth = form.gregorianMonth;
      payload.gregorianDay = form.gregorianDay;
    }
    await onCreate(payload);
    setForm(f => ({ ...f, title: '', subtitle: '' }));
  };

  const modeBtn = (m, label) => ({
    ...buttonSecondary,
    padding: '6px 16px',
    fontSize: '13px',
    background: mode === m ? colors.goldBg : 'transparent',
    borderColor: mode === m ? colors.gold : colors.muted,
    color: mode === m ? colors.gold : colors.text,
  });

  return (
    <div>
      <h2 style={{ fontFamily: adminFonts.hebrewDisplay, fontSize: '24px', color: colors.gold, marginBottom: '20px' }}>
        {'\u05D9\u05DE\u05D9\u05DD \u05DE\u05D9\u05D5\u05D7\u05D3\u05D9\u05DD'}
      </h2>

      {/* Mode toggle */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button style={modeBtn('hebrew', 'Hebrew Date')} onClick={() => setMode('hebrew')}>
          Hebrew Date
        </button>
        <button style={modeBtn('gregorian', 'Gregorian Date')} onClick={() => setMode('gregorian')}>
          Gregorian Date
        </button>
      </div>

      {/* Date inputs */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
        {mode === 'hebrew' ? (
          <>
            <div style={{ flex: 1 }}>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Hebrew Month</label>
              <select
                value={form.hebrewMonth}
                onChange={(e) => setForm(f => ({ ...f, hebrewMonth: e.target.value }))}
                style={{ ...inputStyle, marginTop: '4px' }}
              >
                {HEBREW_MONTHS.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div style={{ width: '80px' }}>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Day</label>
              <input
                type="number"
                min={1}
                max={30}
                value={form.hebrewDay}
                onChange={(e) => setForm(f => ({ ...f, hebrewDay: Number(e.target.value) || 1 }))}
                style={{ ...inputStyle, marginTop: '4px' }}
              />
            </div>
          </>
        ) : (
          <>
            <div style={{ width: '100px' }}>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Month</label>
              <input
                type="number"
                min={1}
                max={12}
                value={form.gregorianMonth}
                onChange={(e) => setForm(f => ({ ...f, gregorianMonth: Number(e.target.value) || 1 }))}
                style={{ ...inputStyle, marginTop: '4px' }}
              />
            </div>
            <div style={{ width: '80px' }}>
              <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Day</label>
              <input
                type="number"
                min={1}
                max={31}
                value={form.gregorianDay}
                onChange={(e) => setForm(f => ({ ...f, gregorianDay: Number(e.target.value) || 1 }))}
                style={{ ...inputStyle, marginTop: '4px' }}
              />
            </div>
          </>
        )}
      </div>

      {/* Title + Subtitle */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
        <div>
          <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Title (Hebrew)</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))}
            style={{ ...inputStyle, marginTop: '4px', direction: 'rtl' }}
          />
        </div>
        <div>
          <label style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Subtitle (English)</label>
          <input
            type="text"
            value={form.subtitle}
            onChange={(e) => setForm(f => ({ ...f, subtitle: e.target.value }))}
            style={{ ...inputStyle, marginTop: '4px' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={form.recurring}
            onChange={(e) => setForm(f => ({ ...f, recurring: e.target.checked }))}
          />
          <span style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>Recurring yearly</span>
        </label>
        <button style={buttonPrimary} onClick={handleAdd}>
          Add Custom Day
        </button>
      </div>

      {/* List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {customDays.map(day => (
          <div key={day.id} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '10px 14px',
            background: colors.surface,
            borderRadius: '4px',
          }}>
            <span style={{
              fontFamily: adminFonts.englishBody,
              fontSize: '12px',
              color: colors.muted,
              minWidth: '100px',
            }}>
              {day.hebrewMonth ? `${day.hebrewMonth} ${day.hebrewDay}` : `${day.gregorianMonth}/${day.gregorianDay}`}
              {day.recurring ? ' \u21BB' : ''}
            </span>
            <span style={{
              flex: 1,
              fontFamily: adminFonts.hebrewPrimary,
              fontSize: '14px',
              color: colors.text,
              direction: 'rtl',
            }}>
              {day.title}
            </span>
            {day.subtitle && (
              <span style={{ fontFamily: adminFonts.englishBody, fontSize: '13px', color: colors.dim }}>
                {day.subtitle}
              </span>
            )}
            <button
              onClick={() => onDelete(day.id)}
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
        {customDays.length === 0 && (
          <div style={{ fontFamily: adminFonts.englishBody, fontSize: '14px', color: colors.muted, padding: '20px 0', textAlign: 'center' }}>
            No custom days configured
          </div>
        )}
      </div>
    </div>
  );
}
