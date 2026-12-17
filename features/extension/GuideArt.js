// Drawings for the extension guide, one per step. Plain SVG; colors come from CSS classes (styles/extension-guide.css).

const Frame = ({ label, children }) => (
  <svg className="guide-art" viewBox="0 0 320 180" role="img" aria-label={label}>
    {children}
  </svg>
);

const Window = () => (
  <>
    <rect className="ga-window" x="8" y="8" width="304" height="164" rx="10" />
    <path className="ga-bar" d="M8 18a10 10 0 0 1 10-10h284a10 10 0 0 1 10 10v14H8z" />
    <circle className="ga-dot" cx="22" cy="20" r="3" />
    <circle className="ga-dot" cx="33" cy="20" r="3" />
    <circle className="ga-dot" cx="44" cy="20" r="3" />
  </>
);

const Arrow = ({ x, y }) => <path className="ga-brand-line" d={`M${x} ${y}h28m-8-8 8 8-8 8`} />;

export function DownloadArt({ label }) {
  return (
    <Frame label={label}>
      <Window />
      <rect className="ga-block" x="112" y="58" width="96" height="84" rx="8" />
      <rect className="ga-line" x="112" y="58" width="96" height="84" rx="8" />
      <rect className="ga-brand" x="128" y="76" width="64" height="22" rx="4" />
      <text className="ga-text-on-brand" x="160" y="91" textAnchor="middle">.zip</text>
      <rect className="ga-line" x="128" y="112" width="64" height="6" rx="3" />
      <rect className="ga-line" x="128" y="124" width="40" height="6" rx="3" />
      <circle className="ga-brand" cx="160" cy="44" r="14" />
      <path className="ga-arrow-on-brand" d="M160 37v13m-6-6 6 6 6-6" />
    </Frame>
  );
}

export function UnzipArt({ label }) {
  return (
    <Frame label={label}>
      <Window />
      <rect className="ga-block" x="30" y="62" width="76" height="76" rx="8" />
      <rect className="ga-line" x="30" y="62" width="76" height="76" rx="8" />
      <rect className="ga-brand" x="46" y="80" width="44" height="18" rx="4" />
      <text className="ga-text-on-brand" x="68" y="93" textAnchor="middle">.zip</text>
      <Arrow x="122" y="100" />
      <path className="ga-folder" d="M184 70a6 6 0 0 1 6-6h24l8 10h52a6 6 0 0 1 6 6v54a6 6 0 0 1-6 6h-84a6 6 0 0 1-6-6z" />
      <text className="ga-text" x="234" y="116" textAnchor="middle">road-to-toeic-</text>
      <text className="ga-text" x="234" y="129" textAnchor="middle">extension</text>
    </Frame>
  );
}

export function ExtensionsPageArt({ label }) {
  return (
    <Frame label={label}>
      <Window />
      <rect className="ga-block" x="56" y="14" width="190" height="12" rx="6" />
      <text className="ga-text" x="66" y="23">chrome://extensions</text>
      <text className="ga-title" x="24" y="62">Extensions</text>
      <text className="ga-muted-text" x="206" y="62">Developer mode</text>
      <rect className="ga-brand" x="278" y="50" width="28" height="16" rx="8" />
      <circle className="ga-knob" cx="298" cy="58" r="6" />
      <rect className="ga-brand-ring" x="196" y="44" width="116" height="28" rx="8" />
      <rect className="ga-line" x="24" y="88" width="272" height="1" />
      <rect className="ga-block" x="24" y="104" width="130" height="50" rx="8" />
      <rect className="ga-block" x="166" y="104" width="130" height="50" rx="8" />
    </Frame>
  );
}

export function LoadArt({ label }) {
  return (
    <Frame label={label}>
      <Window />
      <rect className="ga-brand" x="24" y="42" width="92" height="24" rx="6" />
      <text className="ga-text-on-brand" x="70" y="58" textAnchor="middle">Load unpacked</text>
      <rect className="ga-line" x="126" y="42" width="92" height="24" rx="6" />
      <text className="ga-text" x="172" y="58" textAnchor="middle">Pack extension</text>
      <rect className="ga-window" x="70" y="88" width="180" height="72" rx="8" />
      <rect className="ga-folder-row" x="80" y="98" width="160" height="22" rx="5" />
      <path className="ga-folder" d="M88 103a2 2 0 0 1 2-2h7l3 3h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H90a2 2 0 0 1-2-2z" />
      <text className="ga-text" x="120" y="113">road-to-toeic-extension</text>
      <rect className="ga-brand" x="180" y="134" width="60" height="18" rx="5" />
      <text className="ga-text-on-brand" x="210" y="146" textAnchor="middle">Select</text>
    </Frame>
  );
}

export function KeyArt({ label }) {
  return (
    <Frame label={label}>
      <rect className="ga-window" x="8" y="30" width="148" height="120" rx="10" />
      <text className="ga-title" x="22" y="54">Your key</text>
      <rect className="ga-block" x="22" y="64" width="120" height="22" rx="5" />
      <text className="ga-text" x="30" y="79">rt_k3J9…x2Q</text>
      <rect className="ga-brand" x="22" y="96" width="52" height="20" rx="5" />
      <text className="ga-text-on-brand" x="48" y="109" textAnchor="middle">Copy</text>
      <Arrow x="164" y="90" />
      <rect className="ga-window" x="196" y="30" width="116" height="120" rx="10" />
      <circle className="ga-brand" cx="214" cy="50" r="8" />
      <text className="ga-title" x="228" y="54">Road to TOEIC</text>
      <rect className="ga-block" x="208" y="66" width="92" height="22" rx="5" />
      <text className="ga-muted-text" x="216" y="81">Paste your key</text>
      <rect className="ga-brand" x="208" y="98" width="62" height="20" rx="5" />
      <text className="ga-text-on-brand" x="239" y="111" textAnchor="middle">Save key</text>
    </Frame>
  );
}

export function UseArt({ label }) {
  return (
    <Frame label={label}>
      <Window />
      <rect className="ga-line" x="24" y="44" width="150" height="6" rx="3" />
      <rect className="ga-highlight" x="24" y="58" width="52" height="14" rx="3" />
      <text className="ga-text" x="30" y="69">agenda</text>
      <rect className="ga-line" x="84" y="62" width="110" height="6" rx="3" />
      <rect className="ga-brand" x="40" y="78" width="54" height="18" rx="9" />
      <text className="ga-text-on-brand" x="67" y="90" textAnchor="middle">Look up</text>
      <rect className="ga-window ga-card" x="150" y="64" width="150" height="96" rx="8" />
      <text className="ga-title" x="162" y="84">agenda</text>
      <text className="ga-muted-text" x="206" y="84">n</text>
      <text className="ga-text" x="162" y="102">chương trình nghị sự</text>
      <rect className="ga-line" x="162" y="110" width="124" height="5" rx="2.5" />
      <rect className="ga-line" x="162" y="120" width="90" height="5" rx="2.5" />
      <rect className="ga-brand" x="162" y="132" width="48" height="18" rx="5" />
      <text className="ga-text-on-brand" x="186" y="144" textAnchor="middle">Save</text>
    </Frame>
  );
}
