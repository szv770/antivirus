import React from 'react';
import { colors, adminFonts } from '../styles/admin-tokens.js';

export default function LivePreview() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      <div style={{
        fontFamily: adminFonts.englishBody,
        fontSize: '11px',
        color: colors.muted,
        textTransform: 'uppercase',
        letterSpacing: '1.5px',
        marginBottom: '8px',
      }}>
        Live Preview
      </div>
      <iframe
        src="/screen"
        title="Screen Preview"
        style={{
          flex: 1,
          width: '100%',
          border: 'none',
          borderRadius: '4px',
          background: colors.bg,
        }}
      />
    </div>
  );
}
