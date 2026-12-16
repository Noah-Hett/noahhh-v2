import { useNavigate } from 'react-router-dom';
import type { CSSProperties, ReactNode } from 'react';
import ContactSection from './ContactSection/ContactSection.tsx';
import { Arrow, Roll } from './ButtonParts.tsx';
import type { ChallengeGroup } from '../content/projects.ts';
import { collaboratorInitials } from '../content/projects.ts';
import { prefersReducedMotion } from '../utils/reducedMotion.ts';
import './ProjectLayout.css';
import { claimBack } from '../utils/navGuard.ts';

// Shared shell around every Project page (see CONTEXT.md: ProjectLayout).
// Title, meta row, back-nav, and end prompt stay consistent;
// children (grouped Blocks) differ. Page-level theming (colours + font)
// is owned by ProjectPage via html[data-project] + @font-face — this
// shell just consumes the tokens and applies the family to the title.
export default function ProjectLayout({
  title,
  titleFontFamily,
  titleTexture,
  titleLetterSpacing,
  hero,
  challenge,
  challengeBlocks,
  children,
}: {
  title: string;
  titleFontFamily?: string;
  /** ProjectFont.texture: drawn by utils/wornText.ts. */
  titleTexture?: string;
  titleLetterSpacing?: string;
  hero?: ReactNode;
  challenge: ChallengeGroup;
  challengeBlocks?: ReactNode;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const { summary, meta } = challenge;

  // History back; direct landings (no history) fall back to All work.
  // A repeat tap while the page is already leaving is ignored.
  const goBack = (): void => {
    if (!claimBack()) return;
    if (typeof window !== 'undefined' && window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/projects');
    }
  };

  const toTop = (): void => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    // Focus leaves with the scroll otherwise — land it on the first
    // heading so keyboard/SR users don't lose context. Best-effort.
    window.setTimeout(() => {
      const h = document.querySelector('main h1, main h2, h1');
      if (h instanceof HTMLElement) {
        const prev = h.getAttribute('tabindex');
        h.setAttribute('tabindex', '-1');
        h.focus({ preventScroll: true });
        if (prev === null) h.removeAttribute('tabindex');
        else h.setAttribute('tabindex', prev);
      }
    }, prefersReducedMotion() ? 0 : 600);
  };

  return (
    <article className="project-layout">
      {/* Wide screens: Back sits at the left edge of the title's row, clear
          of the header and always on the first screen. Phones: it drops
          under the hero (CSS order), where the title fills the width. */}
      <nav className="project-back" aria-label="Back">
        <button type="button" className="btn-line" onClick={goBack}>
          <Arrow dir="left" />
          <Roll text="Back" />
        </button>
      </nav>
      <h1 className="project-title" data-texture={titleTexture} style={titleFontFamily ? ({ fontFamily: titleFontFamily, letterSpacing: titleLetterSpacing } as CSSProperties) : undefined}>
        {title}
      </h1>
      {hero}
      <div className="project-body">
        {/* Challenge owns the intro row structurally: summary + meta live
            in the challenge group, rendered here with identical visuals.
            Challenge Blocks (when any) follow on block rhythm. */}
        <section className="project-challenge" aria-label={challenge.heading}>
          <h2 className="visually-hidden">{challenge.heading}</h2>
          <div className="project-intro">
            <p className="project-summary">{summary}</p>
            <dl className="project-meta" aria-label="Project details">
        <div>
          <dt>Date</dt>
          <dd>{meta.date}</dd>
        </div>
        <div>
          <dt>Scope</dt>
          <dd>{meta.scope}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{meta.role}</dd>
        </div>
        {meta.collaborators.length > 0 && (
          <div>
            <dt>Collaborators</dt>
            <dd>
              <ul className="project-collabs">
                {/* "Me" leads the row so it reads as the project team (the
                    Collaborators label is screen-reader only). Plain text:
                    it isn't a link. */}
                <li>Me</li>
                {meta.collaborators.map((c) => (
                  <li key={c.name} title={c.name}>
                    {/* Initials are visual only: assistive tech gets the
                        full name (aria-label isn't read on a plain span). */}
                    {c.url ? (
                      <a className="btn-line" href={c.url} target="_blank" rel="noreferrer">
                        <Roll text={collaboratorInitials(c)} decorative />
                        <span className="visually-hidden">{c.name} (opens in new tab) ↗</span>
                      </a>
                    ) : (
                      <span>
                        <span aria-hidden="true">{collaboratorInitials(c)}</span>
                        <span className="visually-hidden">{c.name}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
          </div>
          {challengeBlocks !== undefined && (
            <div className="project-challenge-blocks">{challengeBlocks}</div>
          )}
        </section>
        {children}
      </div>
      <nav className="project-end-nav" aria-label="Page">
        <button type="button" className="btn-line" onClick={goBack}>
          <Arrow dir="left" />
          <Roll text="Back" />
        </button>
        <button type="button" className="btn-line" onClick={toTop}>
          <Roll text="Back to top" />
          <Arrow dir="up" />
        </button>
      </nav>
      {/* End prompt: shared contact section closes every Project page. */}
      <ContactSection />
    </article>
  );
}
