import { RevealTitle } from './RevealTitle';

/** Both ends are vertical, so one stop's road runs into the next. */
const ROADS = {
  right: 'M50 0C50 25 88 25 68 50 48 75 50 75 50 100',
  left: 'M50 0C50 25 12 25 32 50 52 75 50 75 50 100',
};

/**
 * One stop on the road: a milestone, a heading and a live demo.
 * @param {{no: number, done?: boolean, title: string, say: string, tone: string, bend: 'left'|'right', perch?: string, children: any}} props -
 *   Number, whether the visitor tried it, heading, what the chick says here, colour tone, road shape, perch name, demo.
 * @returns {JSX.Element} The stop.
 */
export function RoadStop({ no, done, title, say, tone, bend, perch = '', children }) {
  return (
    <section className="lp-stop" id={`stop-${no}`} data-bend={bend}>
      <div className="lp-rail" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="lp-road-bed" d={ROADS[bend]} />
          <path className="lp-road-walked" d={ROADS[bend]} />
          <path className="lp-road-line" d={ROADS[bend]} />
        </svg>
      </div>
      <div className="lp-stop-copy">
        <span className="lp-milestone" data-reveal="pop" data-done={done || undefined}>
          {done ? '✓' : no}
        </span>
        <RevealTitle>{title}</RevealTitle>
        <p className="visually-hidden">{say}</p>
      </div>
      <div className="lp-demo">
        <div
          className={`lp-plate lp-tone-${tone}`}
          data-say={say}
          data-perch={perch}
          data-mood={tone}
          data-reveal="tilt"
        >
          {children}
        </div>
      </div>
    </section>
  );
}
