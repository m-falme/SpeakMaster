/** What you see through each door's window. Decorative, so hidden from readers. */

function Scene({ from, to, children }: { from: string; to: string; children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 220 235"
      style={{ background: `linear-gradient(180deg, ${from} 0%, ${to} 100%)` }}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function InterviewScene() {
  return (
    <Scene from="#E5DFD3" to="#CFC6B5">
      <rect x="140" y="24" width="44" height="44" rx="22" fill="#F6F4EF" stroke="#B8AFA0" strokeWidth="2" />
      <line x1="162" y1="46" x2="162" y2="33" stroke="#181715" strokeWidth="2" />
      <line x1="162" y1="46" x2="173" y2="46" stroke="#A16207" strokeWidth="2" />
      <rect x="20" y="26" width="76" height="90" rx="4" fill="#F8F6F1" opacity="0.65" />
      <circle cx="110" cy="96" r="22" fill="#8B6F56" />
      <path d="M88 92 C88 68 132 68 132 92" fill="#1C1917" />
      <path d="M68 175 C68 136 86 124 110 124 C134 124 152 136 152 175 Z" fill="#0F5C52" />
      <rect x="18" y="168" width="184" height="67" rx="4" fill="#6B5340" />
      <rect x="18" y="168" width="184" height="6" fill="#876A53" />
    </Scene>
  );
}

export function PanelScene() {
  return (
    <Scene from="#252B31" to="#181C20">
      <rect x="24" y="18" width="172" height="64" rx="4" fill="#2F373F" stroke="rgba(255,255,255,0.12)" />
      <line x1="40" y1="36" x2="120" y2="36" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" />
      <line x1="40" y1="50" x2="160" y2="50" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
      <line x1="40" y1="62" x2="135" y2="62" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
      <circle cx="52" cy="116" r="15" fill="#9A7B5F" />
      <path d="M28 168 C28 140 76 140 76 168Z" fill="#334155" />
      <circle cx="110" cy="112" r="17" fill="#7D5C43" />
      <path d="M84 168 C84 136 136 136 136 168Z" fill="#0F5C52" />
      <circle cx="168" cy="116" r="15" fill="#A6886B" />
      <path d="M144 168 C144 140 192 140 192 168Z" fill="#475569" />
      <rect x="12" y="164" width="196" height="71" fill="#4A3A2E" />
      <rect x="86" y="156" width="48" height="10" rx="2" fill="#EAB308" />
    </Scene>
  );
}

export function PresentationScene() {
  return (
    <Scene from="#E8E4DB" to="#D4CEC1">
      <rect x="18" y="24" width="124" height="84" rx="5" fill="#FFFFFF" stroke="#C8C0B2" strokeWidth="1.5" />
      <rect x="30" y="38" width="60" height="8" rx="2" fill="#0F5C52" />
      <rect x="30" y="54" width="96" height="5" rx="2" fill="#D6D3CD" />
      <rect x="30" y="66" width="84" height="5" rx="2" fill="#D6D3CD" />
      <rect x="30" y="82" width="38" height="14" rx="3" fill="#FEF3C7" />
      <rect x="150" y="24" width="52" height="38" rx="4" fill="#2A3036" />
      <rect x="150" y="68" width="52" height="38" rx="4" fill="#374151" />
      <circle cx="48" cy="156" r="11" fill="#57534E" />
      <circle cx="88" cy="156" r="11" fill="#78716C" />
      <circle cx="128" cy="156" r="11" fill="#57534E" />
      <circle cx="168" cy="156" r="11" fill="#78716C" />
      <circle cx="68" cy="192" r="13" fill="#44403C" />
      <circle cx="110" cy="192" r="13" fill="#292524" />
      <circle cx="152" cy="192" r="13" fill="#44403C" />
    </Scene>
  );
}

export function BoardroomScene() {
  return (
    <Scene from="#2C2621" to="#1B1714">
      <rect x="20" y="20" width="80" height="44" rx="4" fill="rgba(255,255,255,0.08)" stroke="rgba(234,179,8,0.4)" />
      <text x="30" y="38" fill="#EAB308" fontSize="8" fontFamily="var(--font-mono)">
        AGENDA
      </text>
      <line x1="30" y1="48" x2="86" y2="48" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
      <circle cx="56" cy="112" r="14" fill="#A07E61" />
      <circle cx="110" cy="96" r="15" fill="#7B5B42" />
      <circle cx="164" cy="112" r="14" fill="#927156" />
      <polygon
        points="78,132 142,132 196,214 24,214"
        fill="#5A402D"
        stroke="#8A6547"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <polygon points="90,142 130,142 164,204 56,204" fill="#463122" />
      <rect x="98" y="214" width="24" height="10" fill="#3E2A1C" />
    </Scene>
  );
}

export function BoothScene() {
  return (
    <Scene from="#F5EFE2" to="#E8DEC8">
      <rect x="44" y="32" width="132" height="58" rx="8" fill="#FFFFFF" stroke="#E2DDD3" />
      <text x="60" y="54" fill="#A16207" fontSize="9" fontWeight="600" fontFamily="var(--font-mono)">
        WORD 1 OF 5
      </text>
      <text x="60" y="75" fill="#181715" fontSize="16" fontWeight="600" fontFamily="var(--font-display)">
        Articulate
      </text>
      <rect x="96" y="114" width="28" height="46" rx="14" fill="#181715" />
      <line x1="96" y1="128" x2="124" y2="128" stroke="#A16207" strokeWidth="2" />
      <line x1="96" y1="138" x2="124" y2="138" stroke="#A16207" strokeWidth="2" />
      <path d="M84 142 C84 176 136 176 136 142" fill="none" stroke="#57534E" strokeWidth="3" />
      <line x1="110" y1="168" x2="110" y2="202" stroke="#57534E" strokeWidth="3" />
      <rect x="84" y="202" width="52" height="8" rx="4" fill="#57534E" />
    </Scene>
  );
}
