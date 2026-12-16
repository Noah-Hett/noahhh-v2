// Building blocks for the shared .btn-line / .btn-box styles
// (src/styles/buttons.css). Screen readers get the label once: the rolling
// copy is aria-hidden, and the arrows are decorative.

export interface RollProps {
  /** Visible label. */
  text: string;
  /**
   * The copy that rolls in. Defaults to `text` (hover / click roll).
   * Give a different string for a confirm roll (e.g. "Copied ✓").
   */
  copy?: string;
  /** Confirm roll: only rolls on .is-confirmed, never on hover or click. */
  confirm?: boolean;
  /** Anchor to the right, so a longer copy grows leftward (row hints). */
  end?: boolean;
  /** Visual-only label (e.g. initials); the control names itself another way. */
  decorative?: boolean;
}

export function Roll({ text, copy = text, confirm = false, end = false, decorative = false }: RollProps) {
  const cls = `btn-roll${confirm ? ' btn-roll--confirm' : ''}${end ? ' btn-roll--end' : ''}`;
  return (
    <span className={cls} aria-hidden={decorative || undefined}>
      <span className="btn-roll-track">
        {text}
        <span className="btn-roll-copy" aria-hidden="true">
          {copy}
        </span>
      </span>
    </span>
  );
}

export type ArrowDir = 'right' | 'left' | 'up' | 'out';

const GLYPH: Record<ArrowDir, string> = { right: '→', left: '←', up: '↑', out: '↗' };

export function Arrow({ dir }: { dir: ArrowDir }) {
  return (
    <span className={`btn-icon btn-icon--${dir}`} aria-hidden="true">
      {GLYPH[dir]}
    </span>
  );
}
