'use client';

import { Icon } from '@/shared/ui/atoms/Icon';
import { IconButton } from '@/shared/ui/atoms/IconButton';
import { Badge } from '@/shared/ui/atoms/Badge';
import { StarToggle } from '@/shared/ui/atoms/StarToggle';
import { Speak } from '@/shared/ui/molecules/Speak';

/** One row of the reference table; `showNo={false}` for lists whose words have no number. Click the status badge to toggle known / to learn. */
export function VocabRow({ word, showNo = true, known, starred, onToggleKnown, onToggleStar, onRemove }) {
  return (
    <tr className={starred ? 'is-starred' : ''}>
      <td className="col-star">
        <StarToggle
          on={starred}
          onClick={onToggleStar}
          label={starred ? `Unstar ${word.word}` : `Star ${word.word}`}
        />
      </td>
      {showNo && <td className="caption">{word.no}</td>}
      <td>
        <strong>{word.word}</strong>
        <br />
        <span className="caption">{word.pos}</span>
      </td>
      <td className="ipa">{word.ipa.uk}</td>
      <td className="ipa">{word.ipa.us}</td>
      <td>
        {word.meaningVi}
        {word.own && word.example && <span className="caption vocab-example">{word.example.en}</span>}
      </td>
      <td>
        <button
          type="button"
          onClick={onToggleKnown}
          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}
          aria-label={`Mark ${word.word} as ${known ? 'To learn' : 'Known'}`}
        >
          <Badge tone={known ? 'success' : 'warning'}>{known ? 'Known' : 'To learn'}</Badge>
        </button>
      </td>
      <td>
        {/* One speaker button, US voice: two buttons in a reference table would only
            add a choice to make. */}
        <div className="vocab-actions">
          <Speak text={word.word} src={word.voice?.us} />
          {onRemove && (
            <IconButton onClick={onRemove} aria-label={`Remove ${word.word}`} title="Remove">
              <Icon name="close" size={16} />
            </IconButton>
          )}
        </div>
      </td>
    </tr>
  );
}
