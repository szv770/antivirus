import React from 'react';
import { colors, adminFonts } from '../styles/admin-tokens.js';

const navItems = [
  { key: 'slides', he: '\u05E9\u05E7\u05D5\u05E4\u05D9\u05D5\u05EA', en: 'Slides' },
  { key: 'messages', he: '\u05D4\u05D5\u05D3\u05E2\u05D5\u05EA', en: 'Messages' },
  { key: 'pinned', he: '\u05D4\u05E6\u05DE\u05D3\u05D5\u05EA', en: 'Pinned' },
  { key: 'custom-days', he: '\u05D9\u05DE\u05D9\u05DD \u05DE\u05D9\u05D5\u05D7\u05D3\u05D9\u05DD', en: 'Custom Days' },
  { key: 'images', he: '\u05EA\u05DE\u05D5\u05E0\u05D5\u05EA', en: 'Images' },
  { key: 'settings', he: '\u05D4\u05D2\u05D3\u05E8\u05D5\u05EA', en: 'Settings' },
];

export default function AdminLayout({ activeSection, onSectionChange, children, preview }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '200px 1fr 360px',
      minHeight: '100vh',
      background: colors.bg,
    }}>
      {/* Sidebar */}
      <aside style={{
        borderRight: `1px solid ${colors.muted}`,
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 0',
      }}>
        <div style={{
          fontFamily: adminFonts.hebrewDisplay,
          fontSize: '22px',
          color: colors.gold,
          padding: '0 20px 24px',
          borderBottom: `1px solid ${colors.muted}`,
          marginBottom: '8px',
        }}>
          TachTach
        </div>

        <nav style={{ flex: 1 }}>
          {navItems.map(item => {
            const active = activeSection === item.key;
            return (
              <button
                key={item.key}
                onClick={() => onSectionChange(item.key)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'right',
                  padding: '10px 20px 10px 12px',
                  background: active ? colors.goldBg : 'transparent',
                  border: 'none',
                  borderLeft: active ? `3px solid ${colors.gold}` : '3px solid transparent',
                  cursor: 'pointer',
                  transition: 'background .15s',
                }}
              >
                <div style={{
                  fontFamily: adminFonts.hebrewPrimary,
                  fontSize: '15px',
                  color: active ? colors.gold : colors.text,
                  fontWeight: active ? 500 : 400,
                }}>
                  {item.he}
                </div>
                <div style={{
                  fontFamily: adminFonts.englishBody,
                  fontSize: '12px',
                  color: colors.dim,
                  marginTop: '2px',
                }}>
                  {item.en}
                </div>
              </button>
            );
          })}
        </nav>

        <button
          onClick={() => { window.location.href = '/logout'; }}
          style={{
            margin: '8px 20px 0',
            padding: '8px 16px',
            background: 'transparent',
            border: `1px solid ${colors.muted}`,
            borderRadius: '4px',
            color: colors.dim,
            fontFamily: adminFonts.englishBody,
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          Logout
        </button>
      </aside>

      {/* Main content */}
      <main style={{
        padding: '24px 32px',
        overflowY: 'auto',
        maxHeight: '100vh',
      }}>
        {children}
      </main>

      {/* Preview panel */}
      <aside style={{
        borderLeft: `1px solid ${colors.muted}`,
        display: 'flex',
        flexDirection: 'column',
        padding: '16px',
      }}>
        {preview}
      </aside>
    </div>
  );
}
