// How the exam shows time.

/**
 * "02:34": minutes:seconds, always two digits so the width does not jump.
 * From one hour up it is "1:56:51": a full test is about two hours, and "116:51"
 * needs mental arithmetic.
 */
export function clock(s) {
  const pad = (n) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}
