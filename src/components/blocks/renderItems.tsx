import type { ReactNode } from 'react';
import type { ProjectBlock } from '../../content/projects.ts';
import type { BodyItem } from './pairing.ts';
import PairRow from './PairRow.tsx';
import GalleryBlock from './GalleryBlock.tsx';
import Showcase from './Showcase.tsx';
import ProjectImage from './ProjectImage.tsx';
import PlayOnceVideo from './PlayOnceVideo.tsx';
import EmbedBlock from './EmbedBlock.tsx';
import { Arrow, Roll } from '../ButtonParts.tsx';

// Stable keys from content identity (id / for / src / href) with the index
// as a uniqueness suffix — duplicates stay unique, reorder-safe for static
// author-owned content. Falls back to index only when nothing else exists.
function singleKey(block: ProjectBlock, index: number): string {
  switch (block.kind) {
    case 'text':
      return `text:${block.for ?? block.body.slice(0, 24)}:${index}`;
    case 'image':
      return `image:${block.id ?? block.src}:${index}`;
    case 'pdf':
      return `pdf:${block.href}:${index}`;
    case 'model3d':
      return `model3d:${block.src}:${index}`;
    case 'gallery':
      return `gallery:${block.images[0]?.src ?? 'empty'}:${block.images.length}:${index}`;
    case 'showcase':
      return `showcase:${block.image.src}:${index}`;
    case 'video':
      return `video:${block.src}:${index}`;
    case 'embed':
      return `embed:${block.src}:${index}`;
  }
}

function itemKey(item: BodyItem, index: number): string {
  if (item.kind === 'pair') {
    return `pair:${item.copy.for ?? index}:${item.visual.id ?? item.visual.src}`;
  }
  return singleKey(item.block, index);
}

export function renderItems(items: BodyItem[]): ReactNode {
  return items.map((item, i) =>
    item.kind === 'pair' ? (
      <li key={itemKey(item, i)} className="pair-item">
        <PairRow copy={item.copy} visual={item.visual} flip={item.flip} />
      </li>
    ) : (
      <li key={itemKey(item, i)}>
        {item.block.kind === 'text' && <p>{item.block.body}</p>}
        {item.block.kind === 'image' && (
          <ProjectImage image={item.block} sizes="(max-width: 2200px) 100vw, 2200px" />
        )}
        {item.block.kind === 'pdf' && (
          <p className="project-pdf">
            <a className="btn-box" href={item.block.href} target="_blank" rel="noreferrer">
              <Roll text={`View ${item.block.label}`} />
              <span className="visually-hidden"> (PDF, opens in new tab)</span>
              <Arrow dir="out" />
            </a>
          </p>
        )}
        {item.block.kind === 'model3d' && (
          <p>
            <a href={item.block.src}>View 3D: {item.block.label}</a> (viewer lands per Round 2)
          </p>
        )}
        {item.block.kind === 'gallery' && (
          <GalleryBlock images={item.block.images} caption={item.block.caption} />
        )}
        {item.block.kind === 'showcase' && <Showcase block={item.block} />}
        {item.block.kind === 'video' && <PlayOnceVideo block={item.block} />}
        {item.block.kind === 'embed' && <EmbedBlock block={item.block} />}
      </li>
    ),
  );
}
