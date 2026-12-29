import type { CSSProperties } from 'react';

// The two palettes use the same paths, so the waves stay aligned as the theme changes.
function Stop({ at, light, dark }: { at: number; light: string; dark: string }) {
  return <stop offset={at} stopColor={light} style={{ '--night': dark } as CSSProperties} />;
}

export default function GlassWaves() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="glass-waves non-printable"
      viewBox="0 0 1440 924"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="wave-sky" x1="0" y1=".3" x2=".98" y2=".1">
          <Stop at={0} light="#ecf4f2" dark="#000000" />
          <Stop at={0.46} light="#e5f4f2" dark="#070709" />
          <Stop at={1} light="#b9e8ef" dark="#000000" />
        </linearGradient>
        <linearGradient id="wave-water" x1=".05" y1=".5" x2=".94" y2=".25">
          <Stop at={0} light="#cbf6da" dark="#121216b3" />
          <Stop at={0.43} light="#6ed6cb" dark="#18191d88" />
          <Stop at={0.76} light="#28adba" dark="#37393d65" />
          <Stop at={1} light="#2a78a9" dark="#13141979" />
        </linearGradient>
        <linearGradient id="wave-light" x1=".16" y1="1" x2=".94" y2="0">
          <Stop at={0} light="#7ce8dd08" dark="#dadce904" />
          <Stop at={0.6} light="#bdfff1d4" dark="#a5b2c42b" />
          <Stop at={1} light="#f2ffff1c" dark="#b1c8de14" />
        </linearGradient>
        <linearGradient id="wave-depth" x1=".01" y1="0" x2=".62" y2="1">
          <Stop at={0} light="#377fae05" dark="#6b6d7341" />
          <Stop at={0.63} light="#5b9dc9b0" dark="#12121466" />
          <Stop at={0.9} light="#e8f8ff05" dark="#06080a01" />
        </linearGradient>
        <linearGradient id="wave-fade" x1="0" y1="0" x2="0" y2="1">
          <Stop at={0} light="#ffffff00" dark="#05060700" />
          <Stop at={1} light="#f1f7fae6" dark="#000000fc" />
        </linearGradient>
        <radialGradient id="wave-glow">
          <stop stopColor="#9ca9b9" />
          <stop offset="1" stopColor="#9ca9b9" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect className="wave-sky" width="1440" height="924" fill="url(#wave-sky)" />
      <path
        d="M355 -80 C352 175 840 258 1100 105 S1480 40 1550 145 L1520 794 C1355 553 1239 288 1000 360 C751 450 460 312 355 -80Z"
        fill="url(#wave-water)"
        opacity=".9"
      />
      <g className="wave-lines" stroke="currentColor">
        <path
          d="M400 -55 C530 147 740 269 1100 42 S1420 -100 1660 100 C1380 24 1350 340 975 325 C638 308 481 141 400 -55Z"
          fill="url(#wave-light)"
          strokeOpacity=".58"
          strokeWidth="1.5"
        />
        <path
          d="M-120 595 C256 408 241 684 584 689 C935 694 1101 19 1570 94 L1550 945 L-120 940Z"
          fill="url(#wave-depth)"
          strokeOpacity=".45"
        />
        <path
          d="M-67 680 Q265 897 587 894 Q995 882 1495 65 V980 H-67Z"
          fill="url(#wave-light)"
          strokeOpacity=".38"
        />
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            d={`M${340 + i * 13} -80 C${500 + i * 10} ${240 + i * 5} ${1000 + i * 9} ${201 + i * 6} 1170 ${19 + i * 9} Q1364 ${-182 + i * 8} 1540 ${-60 + i * 14}`}
            fill="none"
            strokeWidth="1.15"
            strokeOpacity={0.24 - i * 0.007}
          />
        ))}
      </g>
      <rect y="292" width="1440" height="632" fill="url(#wave-fade)" />
      <g className="hidden dark:block" opacity=".24" fill="url(#wave-glow)">
        <ellipse cx="810" cy="73" rx="280" ry="134" transform="rotate(27 810 73)" opacity=".36" />
        <ellipse cx="128" cy="458" rx="267" ry="94" transform="rotate(-26 128 458)" opacity=".38" />
        <ellipse cx="1460" cy="544" rx="220" ry="498" opacity=".42" />
        <ellipse cx="1325" cy="939" rx="445" ry="186" transform="rotate(-22 1325 939)" opacity=".46" />
      </g>
    </svg>
  );
}
