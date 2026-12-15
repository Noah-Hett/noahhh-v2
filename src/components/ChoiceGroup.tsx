import { useLayoutEffect, useRef } from 'react';
import { Roll } from './ButtonParts.tsx';

// Single-choice selector (Gallery / List today; any future filter): a row
// of text options with one dot that slides to sit before the selected one.
// Hover rolls the label, like every other text button. Styles live with
// the shared buttons (styles/buttons.css, "Choice").
//
// Multi-select filters (pick several) can't share one sliding dot — they
// need per-item state, so they're out of scope here.

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
}

export interface ChoiceGroupProps<T extends string> {
  /** Accessible group name, e.g. "View". */
  label: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export default function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: ChoiceGroupProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const placedRef = useRef(false);

  // Dot position from layout offsets (transform-free, like the header
  // marker): left in the selected option's padding, vertically centred on
  // its label. The first placement snaps; later changes slide.
  useLayoutEffect(() => {
    const group = groupRef.current;
    const dot = dotRef.current;
    if (!group || !dot) return;
    const measure = () => {
      const btn = group.querySelector<HTMLElement>('.btn-choice[aria-pressed="true"]');
      const roll = btn?.querySelector<HTMLElement>('.btn-roll');
      if (!btn || !roll) return;
      const snap = !placedRef.current;
      if (snap) dot.classList.add('instant');
      dot.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop + roll.offsetTop + roll.offsetHeight / 2}px)`;
      dot.classList.add('is-set');
      if (snap) {
        void dot.offsetWidth;
        dot.classList.remove('instant');
      }
      placedRef.current = true;
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(group);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro?.disconnect();
  }, [value]);

  return (
    <div ref={groupRef} className={`choice${className ? ` ${className}` : ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="btn-choice"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          <Roll text={o.label} />
        </button>
      ))}
      {/* is-set / instant are toggled in the effect above; the className
          prop never changes, so React leaves them alone. */}
      <span ref={dotRef} className="choice-dot" aria-hidden="true" />
    </div>
  );
}
