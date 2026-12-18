import React from 'react'

export const AdminLogo = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
    <AdminIcon size={44} />
    <div style={{ lineHeight: 1.1 }}>
      <div style={{ fontWeight: 700, fontSize: 20, letterSpacing: '0.02em' }}>General Tobacco Karachi</div>
      <div style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', opacity: 0.6 }}>
        Content Management
      </div>
    </div>
  </div>
)

export const AdminIcon = ({ size }: { size?: number }) => (
  <svg width={size ?? '100%'} height={size ?? '100%'} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block' }}>
    <rect width="40" height="40" rx="6" fill="#111111" />
    <rect x="6" y="30" width="28" height="3" fill="#C4161C" />
    <text x="20" y="25" textAnchor="middle" fontFamily="Poppins, Arial, sans-serif" fontSize="13" fontWeight="700" fill="#FFFFFF">
      GTK
    </text>
  </svg>
)
