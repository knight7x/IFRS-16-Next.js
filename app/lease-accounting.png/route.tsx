import { ImageResponse } from 'next/og';
import { siteName } from '@/lib/seo';

// Generate a public share card once at build time, independent of any calculator state.
export const dynamic = 'force-static';

export function GET() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        padding: '66px 78px',
        background: 'linear-gradient(125deg, #05151e, #08353d 65%, #087a76)',
        color: '#f5fffc',
      }}
    >
      <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d="M560 650 Q975 590 1140 -50 L1290 -50 V650Z" fill="#3eeec7" opacity="0.24" />
        <path d="M545 730 Q865 312 1260 295 V740Z" fill="#44decd" opacity="0.2" />
        <path d="M535 672 Q940 532 1275 137 V728Z" fill="#031927" opacity="0.6" />
        <path d="M605 695 Q980 549 1260 243" stroke="#87fbe8" strokeWidth="2" fill="none" opacity="0.65" />
        <path d="M771 652 Q939 262 1250 110" stroke="#4ae8dd" strokeWidth="2" fill="none" opacity="0.6" />
      </svg>
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 38, letterSpacing: '-1px' }}>
        <svg width="43" height="46" viewBox="0 0 34 36" fill="#62f3d3" style={{ marginRight: 16 }}>
          <path d="M0 7 17 0 34 7 17 14Z" />
          <path d="M0 12 17 19 34 12V18L17 25 0 18Z" fill="#27b8ac" />
          <path d="M0 23 17 30 34 23V29L17 36 0 29Z" />
        </svg>
        {siteName}
      </div>
      <div style={{ fontSize: 42, marginTop: 104, letterSpacing: '3px', color: '#7cf5d8' }}>IFRS 16</div>
      <div style={{ fontSize: 106, marginTop: 6, letterSpacing: '-5px', fontWeight: 700 }}>
        Lease calculator
      </div>
      <div style={{ fontSize: 34, marginTop: 62, color: '#d1f5f1' }}>
        Schedules · Journal entries · Disclosures
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
