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

export function DownloadUnzipArt({ label }) {
  return (
    <Frame label={label}>
      <Window />
      <rect className="ga-block" x="28" y="52" width="84" height="92" rx="8" />
      <rect className="ga-line" x="28" y="52" width="84" height="92" rx="8" />
      <rect className="ga-brand" x="44" y="84" width="52" height="20" rx="4" />
      <text className="ga-text-on-brand" x="70" y="98" textAnchor="middle">.zip</text>
      <circle className="ga-brand" cx="70" cy="40" r="13" />
      <path className="ga-arrow-on-brand" d="M70 34v12m-6-6 6 6 6-6" />
      <Arrow x="128" y="98" />
      <path className="ga-folder" d="M188 66a6 6 0 0 1 6-6h24l8 10h52a6 6 0 0 1 6 6v58a6 6 0 0 1-6 6h-84a6 6 0 0 1-6-6z" />
      <text className="ga-text" x="238" y="116" textAnchor="middle">road-to-toeic-</text>
      <text className="ga-text" x="238" y="129" textAnchor="middle">extension</text>
    </Frame>
  );
}

const Marker = ({ x, y, n }) => (
  <>
    <circle className="ga-brand" cx={x} cy={y} r="9" />
    <text className="ga-text-on-brand" x={x} y={y + 4} textAnchor="middle">{n}</text>
  </>
);

export function LoadExtensionArt({ label }) {
  return (
    <Frame label={label}>
      <Window />
      <rect className="ga-block" x="56" y="14" width="190" height="12" rx="6" />
      <text className="ga-text" x="66" y="23">chrome://extensions</text>
      <text className="ga-title" x="24" y="58">Extensions</text>
      <text className="ga-muted-text" x="196" y="58">Developer mode</text>
      <rect className="ga-brand" x="274" y="46" width="30" height="16" rx="8" />
      <circle className="ga-knob" cx="296" cy="54" r="6" />
      <Marker x={186} y={54} n="1" />
      <rect className="ga-brand" x="24" y="82" width="100" height="24" rx="6" />
      <text className="ga-text-on-brand" x="74" y="98" textAnchor="middle">Load unpacked</text>
      <Marker x={136} y={94} n="2" />
      <rect className="ga-window" x="150" y="112" width="150" height="48" rx="8" />
      <rect className="ga-folder-row" x="160" y="122" width="130" height="26" rx="5" />
      <path className="ga-folder" d="M168 130a2 2 0 0 1 2-2h7l3 3h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-19a2 2 0 0 1-2-2z" />
      <text className="ga-text" x="198" y="140">road-to-toeic-extension</text>
      <Marker x={150} y={112} n="3" />
    </Frame>
  );
}

export function KeyArt({ label }) {
  return (
    <Frame label={label}>
      <rect className="ga-window" x="8" y="30" width="148" height="120" rx="10" />
      <text className="ga-title" x="22" y="54">Your API key</text>
      <rect className="ga-block" x="22" y="64" width="120" height="22" rx="5" />
      <text className="ga-text" x="30" y="79">rt_k3J9…x2Q</text>
      <rect className="ga-brand" x="22" y="96" width="52" height="20" rx="5" />
      <text className="ga-text-on-brand" x="48" y="109" textAnchor="middle">Copy</text>
      <Arrow x="164" y="90" />
      <rect className="ga-window" x="196" y="30" width="116" height="120" rx="10" />
      <circle className="ga-brand" cx="214" cy="50" r="8" />
      <text className="ga-title" x="228" y="54">Road to TOEIC</text>
      <rect className="ga-block" x="208" y="66" width="92" height="22" rx="5" />
      <text className="ga-muted-text" x="216" y="81">Paste API key</text>
      <rect className="ga-brand" x="208" y="98" width="80" height="20" rx="5" />
      <text className="ga-text-on-brand" x="248" y="111" textAnchor="middle">Save API key</text>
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
