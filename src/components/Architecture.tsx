export function Architecture() {
  return (
    <svg
      className="diagram"
      width="580"
      height="360"
      viewBox="0 0 580 360"
      role="img"
      aria-label="Backend architecture of the rate limiter simulator, from request to cache and database"
      aria-describedby="flow-desc"
    >
      <title id="flow-title">Request path through a rate limiter</title>
      <desc id="flow-desc">
        A request reaches the rate limiter. An admitted request looks up the
        cache and reaches the database on a miss. Rejected requests receive HTTP
        429.
      </desc>
      <defs>
        <pattern
          id="paper"
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="8" cy="8" r="1" fill="var(--line)" />
        </pattern>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 5L5 0" stroke="var(--muted)" strokeWidth=".8" />
        </pattern>
        <marker
          id="arrow"
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M0 0L8 4L0 8Z" fill="var(--accent)" />
        </marker>
      </defs>
      <rect width="100%" height="100%" fill="url(#paper)" />
      <path
        stroke="var(--muted)"
        d="M0 8h16M8 0v16M560 8h16M568 0v16M0 344h16M8 336v16M560 344h16M568 336v16"
      />
      <g fontSize="16" fontWeight="600" textAnchor="middle" fill="currentColor">
        {["Request", "Rate Limiter", "Cache", "DB"].map((label, i) => (
          <g
            key={label}
            transform={"translate(" + [54, 211, 370, 520][i] + " 58)"}
          >
            <text fill={i === 1 ? "var(--accent)" : undefined}>{label}</text>
            <path d="M0 12V39" stroke="var(--muted)" strokeDasharray="3 4" />
          </g>
        ))}
      </g>
      <g stroke="var(--accent)" strokeWidth="2.5" markerEnd="url(#arrow)">
        <path d="M92 163h51" />
        <path d="M271 163h41" />
        <path d="M421 163h49" />
      </g>
      <g
        stroke="currentColor"
        strokeWidth="1.7"
        fill="var(--surface)"
        strokeLinejoin="round"
      >
        {[0, 1, 2].map((i) => (
          <g
            key={i}
            transform={"translate(" + (12 + i * 9) + " " + (115 + i * 27) + ")"}
          >
            <rect width="61" height="41" rx="2" />
            <path d="M10 11h21M10 20h39M10 29h30" />
            <path stroke="var(--accent)" strokeWidth="4" d="M45 11h6" />
          </g>
        ))}
        {[2, 1, 0].map((i) => (
          <g key={i} transform={"translate(211 " + (128 + i * 33) + ")"}>
            <path
              d="M-57 0L0-28 57 0 0 28Z"
              fill={i ? "var(--surface)" : "var(--accent)"}
            />
            <path d="M-57 0L0 28V50L-57 22Z" />
            <path d="M57 0L0 28V50L57 22Z" fill="var(--accent)" />
            <path
              d="M-47 15l6 3m4 2 6 3m4 2 6 3"
              stroke="var(--accent)"
              strokeWidth="4"
            />
            <path d="M10 34l36-18" stroke="var(--on-accent)" />
            {i === 0 && (
              <path
                fill="none"
                stroke="var(--on-accent)"
                strokeWidth="3"
                d="M-24 0h12l6-10 11 20 7-10h12"
              />
            )}
          </g>
        ))}
        {[2, 1, 0].map((i) => (
          <g key={i} transform={"translate(370 " + (132 + i * 27) + ")"}>
            <path d="M-46 0L0-23 46 0V14L0 37-46 14Z" />
            <path fill="url(#hatch)" d="M0 23L46 0V14L0 37Z" />
            <path d="M-46 0L0 23M-31 0L0-15 31 0 0 15Z" fill="var(--paper)" />
          </g>
        ))}
        <path d="M480 127v75a40 16 0 0 0 80 0v-75" />
        <path
          fill="url(#hatch)"
          stroke="none"
          d="M536 131v85q24-3 24-14v-75Z"
        />
        <ellipse cx="520" cy="127" rx="40" ry="16" />
        <path
          d="M480 152a40 16 0 0 0 80 0M480 177a40 16 0 0 0 80 0"
          fill="none"
        />
      </g>
      <path
        d="M211 246v40h-26"
        fill="none"
        stroke="var(--fault)"
        strokeWidth="2"
        strokeDasharray="5 3"
      />
      <path fill="var(--fault)" d="M178 286l10-5v10Z" />
      <text
        x="166"
        y="292"
        textAnchor="end"
        fontSize="18"
        fill="var(--fault)"
        fontWeight="600"
      >
        429 Rejected
      </text>
      <path
        d="M370 237v49h150v-49"
        fill="none"
        stroke="var(--accent)"
        strokeDasharray="4 4"
      />
      <text
        x="445"
        y="316"
        textAnchor="middle"
        fontSize="18"
        fill="var(--accent)"
        fontWeight="500"
      >
        Cache miss
      </text>
    </svg>
  );
}
