/**
 * A heading whose words rise one after another. An h1 plays at once with CSS; others wait until they are on screen.
 * @param {{as?: string, children: string}} props - Tag and text.
 * @returns {JSX.Element} The heading.
 */
export function RevealTitle({ as: Tag = 'h2', children }) {
  const words = children.split(' ');
  return (
    <Tag data-reveal={Tag === 'h1' ? undefined : 'title'}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`}>
          <span className="lp-w" style={{ '--i': index }}>
            {word}
          </span>
          {index < words.length - 1 && ' '}
        </span>
      ))}
    </Tag>
  );
}
