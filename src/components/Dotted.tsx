import { Fragment } from 'react';

// A line of short items with the site's dot between them (styles/separator.css).
// Screen readers hear a comma-like pause from the item spans, not "dot".
export default function Dotted({ items }: { items: string[] }) {
  return (
    <>
      {items.map((item, i) => (
        <Fragment key={item}>
          {i > 0 && <span className="dot-sep" aria-hidden="true" />}
          <span>{item}</span>
        </Fragment>
      ))}
    </>
  );
}
