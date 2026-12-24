// The mascot picture with a mood drawn over it. The colours are in styles/chick.css.
import { ChickArt } from './ChickArt';

// Eyelids for the two cross faces, in the picture's own coordinates (491 x 480).
const ANGRY_LIDS = (
  <>
    <path className="chick-skin" d="M104 126 L104 158 L186 188 L186 150 Z M244 170 L244 206 L328 182 L328 160 Z" />
    <path className="chick-lid" d="M106 156 L186 188 M246 206 L326 182" />
  </>
);
const GRUMPY_LIDS = (
  <>
    <path className="chick-skin" d="M104 120 L104 152 L186 182 L186 150 Z M244 170 L244 200 L328 176 L328 160 Z" />
    <path className="chick-lid" d="M106 150 L186 182 M246 200 L326 176" />
  </>
);
// Covers the smiling beak before another one is drawn.
const NO_BEAK = <ellipse className="chick-skin" cx="208" cy="229" rx="46" ry="42" />;

const FACES = {
  angry: (
    <>
      {ANGRY_LIDS}
      {NO_BEAK}
      <path className="chick-beak" d="M160 226 Q206 186 256 234 Q250 292 204 290 Q164 284 160 226Z" />
      <path className="chick-mouth" d="M176 238 Q208 220 240 244 Q234 276 205 275 Q180 272 176 238Z" />
      <path className="chick-tongue" d="M188 262 Q206 248 226 264 Q216 275 204 274 Q194 273 188 262Z" />
      <path
        className="chick-vein"
        d="M52 62 Q70 74 62 96 M104 52 Q92 72 112 88 M46 118 Q66 106 82 124 M124 112 Q104 108 100 130"
      />
    </>
  ),
  grumpy: (
    <>
      {GRUMPY_LIDS}
      {NO_BEAK}
      <path className="chick-beak" d="M166 236 Q206 198 250 242 Q210 232 166 236Z" />
      <path className="chick-frown" d="M176 236 Q208 258 238 241" />
    </>
  ),
  smug: (
    <>
      <path className="chick-skin" d="M104 140 H188 V178 L104 172 Z M242 166 H328 V212 L242 202 Z" />
      <path className="chick-lid" d="M108 173 L184 180 M246 203 L322 211" />
    </>
  ),
  kind: null,
};

/**
 * The chicken in one of four moods. It fills the width of its container.
 * @param {{mood?: 'angry'|'grumpy'|'smug'|'kind', picture?: object}} props - `kind` is the picture as it is. `picture`, an
 *   imported image with its own face, replaces the drawn mood.
 * @returns {JSX.Element} The face; decoration only.
 */
export function ChickFace({ mood = 'kind', picture }) {
  return (
    <span className="chick-face" data-mood={mood} aria-hidden="true">
      <ChickArt picture={picture} />
      {!picture && <svg viewBox="0 0 491 480">{FACES[mood]}</svg>}
    </span>
  );
}
