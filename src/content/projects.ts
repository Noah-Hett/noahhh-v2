// Single source of truth for all Projects (ADR-0002).
// Home featured cards = selected === true. Video covers only (the card
// is built around motion); photo Projects show in the Recent shelf.
// Bodies are per-slug group lists, rendered inside ProjectLayout.

export type ProjectBlock =
  // Pairing contract: a visual carries a human-text `id`
  // (e.g. 'clock-diagram'), unique across the whole Project entry. A copy
  // unit points at it with `for`. Lookup is same-group only: a paragraph
  // in Process can only reference a visual in Process — each visual is
  // designed for its own portion of the page. Source order (position in
  // `blocks`) is the truth for reading order and small-screen stacking;
  // desktop side-by-side is visual only.
  | { kind: 'text'; body: string; for?: string }
  | { kind: 'image'; id?: string; src: string; alt: string; width: number; height: number }
  | { kind: 'pdf'; href: string; label: string }
  | { kind: 'model3d'; src: string; label: string }
  | { kind: 'gallery'; images: { src: string; alt: string; width: number; height: number }[]; caption?: string }
  // Graduated composition (strict allowlist): the outcome shape — wide
  // visual + narrow copy + optional uniform detail strip, all one
  // authoring unit. Self-contained: no for/id, nothing to validate.
  | {
      kind: 'showcase';
      image: { src: string; alt: string; width: number; height: number };
      body: string;
      strip?: { src: string; alt: string; width: number; height: number }[];
    }
  // Play-once body video: muted, starts when scrolled into view, stops at
  // the end with a Replay button (no loop). `src` is VP9+alpha WebM
  // (Chrome/Firefox), `srcHevc` an HEVC+alpha .mov for Safari, both on R2.
  // Poster is local (/posters/<slug>/). `backdrop` is a local SVG shape
  // drawn behind the video in the page ink colour; `body` sits beside it.
  | {
      kind: 'video';
      src: string;
      srcHevc?: string;
      poster: string;
      alt: string;
      width: number;
      height: number;
      backdrop?: string;
      body?: string;
    }
  // Live site, click-to-load: costs only a lazy local screenshot until the
  // visitor asks for the real thing, then swaps in an iframe. Always pairs
  // with an outlined "Open <label>" link to the same URL. Poster is a local
  // AVIF (/posters/<slug>/, .webp twin beside each width); `srcSet` widths
  // ascend and the first equals `poster.src`.
  | {
      kind: 'embed';
      src: string;
      title: string;
      label: string;
      poster: { src: string; alt: string; width: number; height: number; srcSet?: CoverVariant[] };
    };

export interface ProjectColors {
  /** Light-mode canvas. Flipped with `dark` under prefers-color-scheme: dark. */
  light: string;
  dark: string;
}

export interface ProjectFont {
  /** Display family for this Project's title (h1 + card/row titles). */
  family: string;
  /** Always local: /fonts/projects/<slug>/<Family>.<woff2|woff|otf|ttf> (never a Google URL). */
  src: string;
  fallback?: string;
  /** Title tracking when the design calls for it, e.g. '-0.05em'. */
  letterSpacing?: string;
  /** Title texture to match a textured wordmark. 'worn': roughened, inky
      edges (utils/wornText.ts). */
  texture?: 'worn';
}

export interface CoverVariant {
  /** One responsive variant of an image cover (local poster file). */
  src: string;
  /** Intrinsic width in px. Entries must strictly ascend; the first MUST
      equal the cover `src` (the everywhere-safe fallback). */
  width: number;
}

export type ProjectCover =
  | {
      kind: 'image';
      src: string;
      alt: string;
      width: number;
      height: number;
      /** Responsive variants for large surfaces (hero, featured cards).
          Thumbnails and gallery tiles keep using `src`. Explicit, never
          derived — every entry must exist as a committed poster file,
          AVIF with a same-named .webp twin beside it (see coverWebp). */
      srcSet?: CoverVariant[];
      /** All Projects thumbnail when it should differ from the hero.
          Local poster (AVIF with a same-named .webp twin). Falls back to
          the cover `src`. */
      card?: { src: string; width: number; height: number; srcSet?: { src: string; width: number }[] };
      /** All Projects tile as a silent loop instead (wins over `card`):
          a transparent device recording shown on the Project wash. `src`
          VP9+alpha WebM, `srcHevc` HEVC+alpha .mov for Safari (both R2),
          local transparent WebP `poster`. Reduced motion shows the poster. */
      cardVideo?: { src: string; srcHevc?: string; poster: string; width: number; height: number };
    }
  // Hero video (the ONLY video on a Project page): muted looping autoplay
  // with pause + unmute controls. Poster is local and load-bearing — LCP
  // image here, card thumbnail on Home / All Projects. MP4 lives on R2.
  | {
      kind: 'video';
      src: string;
      poster: string;
      /** 720p hero (with audio) for viewports under 1024px. */
      srcMobile?: string;
      /** Home card loop: the hero cut minus its first 2s and last 10s,
          silent, H.264 High. `src` is 1080p for wide screens, `srcMobile`
          720p for phones/tablets, each with a first-frame WebP poster.
          Falls back to the hero `src`/`poster`. */
      card?: { src: string; srcMobile: string; poster: string; posterMobile: string };
      alt: string;
      width: number;
      height: number;
    };

export interface ProjectCollaborator {
  name: string;
  initials?: string;
  /** LinkedIn URL (or other profile). Rendered as a link when present. */
  url?: string;
}

export interface ProjectMeta {
  /** Free string, month + year, e.g. "March 2024". */
  date: string;
  /** What was made. */
  scope: string;
  /** Your responsibility. */
  role: string;
  collaborators: ProjectCollaborator[];
}

export interface ChallengeGroup {
  id: 'challenge';
  heading: string;
  /** The brief: 1–2 sentences introducing the Project. Renders in the
      intro row beside meta — this IS the challenge section's voice. */
  summary: string;
  meta: ProjectMeta;
  blocks: ProjectBlock[];
}

export interface BodyGroup {
  id: 'process' | 'outcome';
  heading: string;
  blocks: ProjectBlock[];
}

export type ProjectGroup = ChallengeGroup | BodyGroup;

/** Every Project's slug. A closed union, so lookup tables keyed by slug
    (showcaseContent.ts) fail to compile on a typo or a missing entry. */
export const PROJECT_SLUGS = [
  'ic-hack-26',
  'gizmophone',
  'busk-radio',
  'panelcal',
  'bietub',
  'icrs',
  'thermes',
  'mauve',
] as const;
export type ProjectSlug = (typeof PROJECT_SLUGS)[number];

export interface Project {
  slug: ProjectSlug;
  title: string;
  tags: string[];
  selected: boolean;
  colors: ProjectColors;
  font: ProjectFont;
  cover: ProjectCover;
  groups: ProjectGroup[];
}

/** The challenge group carries summary + meta. Exactly one per Project
    (enforced by validateProject). */
export function challengeOf(project: Project): ChallengeGroup {
  const found = project.groups.find((g): g is ChallengeGroup => g.id === 'challenge');
  if (!found) throw new Error(`Project "${project.slug}" has no challenge group.`);
  return found;
}

export function defaultGroups(): ProjectGroup[] {
  return [
    {
      id: 'challenge',
      heading: 'Challenge',
      summary: 'Brief goes here.',
      meta: { date: 'January 2026', scope: 'TBD', role: 'TBD', collaborators: [] },
      blocks: [],
    },
    { id: 'process', heading: 'Process', blocks: [] },
    { id: 'outcome', heading: 'Outcome', blocks: [] },
  ];
}

// GIZMOPHONE — first real Project (added via add-project-content skill).
// Cover is a video hero (R2 mp4 + local poster). Body SVGs ride as-is
// on R2; raster bodies are 1600w AVIF (cad: 800w, source narrower).
const gizmophone: Project = {
  slug: 'gizmophone',
  title: 'GIZMOPHONE',
  tags: [],
  selected: true,
  colors: { light: '#AFC8ED', dark: '#2D402F' },
  font: {
    family: 'Syne Mono',
    src: '/fonts/projects/gizmophone/SyneMono-Regular.otf',
    fallback: 'ui-monospace, monospace',
  },
  cover: {
    kind: 'video',
    src: 'https://media.noahhh.com/gizmophone/gizmophone.mp4',
    srcMobile: 'https://media.noahhh.com/gizmophone/gizmophone-720.mp4',
    card: {
      src: 'https://media.noahhh.com/gizmophone/gizmophone-card-1080.mp4',
      srcMobile: 'https://media.noahhh.com/gizmophone/gizmophone-card-720.mp4',
      poster: '/posters/gizmophone/gizmophone-card-poster-1600.webp',
      posterMobile: '/posters/gizmophone/gizmophone-card-poster-800.webp',
    },
    poster: '/posters/gizmophone/gizmophone-poster-800.avif',
    alt: 'GIZMOPHONE instrument in use',
    width: 1920,
    height: 1080,
  },
  groups: [
    {
      id: 'challenge',
      heading: 'Challenge',
      summary:
        'Creating a more fluid musical experience by challenging traditional musical notation. A device which relies on visual, and spacial awareness, as well as pattern recognition rather than arbitrary leading lines or bars.',
      meta: {
        date: 'December 2025',
        scope: 'interaction design, electronics, mechatronics',
        role: 'Co-Creator',
        collaborators: [
          { name: 'Dermot Mooney', url: 'https://www.linkedin.com/in/dermot-mooney-a1160b323/' },
        ],
      },
      blocks: [],
    },
    {
      id: 'process',
      heading: 'Process',
      blocks: [
        {
          kind: 'text',
          for: 'clock-diagram',
          body: 'A regular ‘clock tick’ creates an intuitive metronome, where the summative removal or replacement of these ‘ticks’ can be used to create complex rhythmic patterns. This replaces abstract, linear musical bars with a rotation around a circle.',
        },
        {
          kind: 'image',
          id: 'clock-diagram',
          src: 'https://media.noahhh.com/gizmophone/Clock.svg',
          alt: 'Circular diagram of a clock face representing musical rhythm',
          width: 349,
          height: 350,
        },
        {
          kind: 'text',
          for: 'speed-dial',
          body: 'We can include speed by creating a manual interaction with the hand of our clock. When we spin the hand, we determine rotations per minute, and therefore the speed of the melody we play. If we need to rests or to change the tempo, we can manually grab the hand to reset it.',
        },
        {
          kind: 'image',
          id: 'speed-dial',
          src: 'https://media.noahhh.com/gizmophone/speed.svg',
          alt: 'Circular diagram representing rotational speed of GIZMOPHONE’s dial.',
          width: 349,
          height: 349,
        },
        {
          kind: 'text',
          for: 'colour-pegs',
          body: 'By replacing our ‘ticks’ with coloured pegs,  we can now visualise pitch and timbre, transforming a rhythmic clock into a melodic instrument. With 4 distinct colours, we are able to represent a Kick, Snare, Hi-hat, and Cymbal, or any other sound set.',
        },
        {
          kind: 'image',
          id: 'colour-pegs',
          src: 'https://media.noahhh.com/gizmophone/Colour.svg',
          alt: 'Circular diagram of GIZMOPHONE’s dial with multiple coloured ‘pegs’ distributed around the circle.',
          width: 349,
          height: 349,
        },
        {
          kind: 'gallery',
          caption:
            'To detect physical pegs as it spins, a colour sensor was mounted to the rotating disk. A clutch was created to enable the free rotation required for backspin and modification of tempo.',
          images: [
            {
              src: 'https://media.noahhh.com/gizmophone/construct-1600.avif',
              alt: 'GIZMOPHONE Clutch plates under construction',
              width: 6240,
              height: 4160,
            },
            {
              src: 'https://media.noahhh.com/gizmophone/test-1600.avif',
              alt: 'GIZMOPHONE prototype under test',
              width: 6240,
              height: 4160,
            },
            {
              src: 'https://media.noahhh.com/gizmophone/cad-800.avif',
              alt: 'cad model of an earlier iteration of the GIZMOPHONE internal assembly',
              width: 1137,
              height: 1896,
            },
          ],
        },
      ],
    },
    {
      id: 'outcome',
      heading: 'Outcome',
      blocks: [
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/gizmophone/in-use-1600.avif',
            alt: 'GIZMOPHONE instrument in use',
            width: 6240,
            height: 4160,
          },
          body: 'A fully functional rotation-based synthesiser that responds to your touch. With a built-in speaker and volume tuning achieved through colour-coded dials, Gizmophone operates as a self-contained rhythmic jamming companion.',
          strip: [
            {
              src: 'https://media.noahhh.com/gizmophone/detail-1600.avif',
              alt: 'Close detail of the GIZMOPHONE Volume tuning knobs',
              width: 6240,
              height: 4160,
            },
            {
              src: 'https://media.noahhh.com/gizmophone/technicaldrawings-themed.svg',
              alt: 'Technical drawings of the GIZMOPHONE',
              width: 837,
              height: 253,
            },
          ],
        },
        {
          kind: 'pdf',
          href: 'https://media.noahhh.com/gizmophone/gizmophonePDF.pdf',
          label: 'Full report',
        },
      ],
    },
  ],
};

// BUSK RADIO — added via add-project-content skill.
// Cover is a video hero (R2 mp4 + local poster @00:13). Body PNGs are
// 1600w AVIF (back-bw: 800w, source narrower); body SVGs ride as-is on R2.
const buskRadio: Project = {
  slug: 'busk-radio',
  title: 'BUSK RADIO',
  tags: [],
  selected: true,
  colors: { light: '#FFE9ED', dark: '#CF3168' },
  font: {
    family: 'Londrina Solid',
    src: '/fonts/projects/busk-radio/LondrinaSolid-Black.ttf',
    fallback: 'system-ui, sans-serif',
  },
  cover: {
    kind: 'video',
    src: 'https://media.noahhh.com/busk-radio/buskradio.mp4',
    srcMobile: 'https://media.noahhh.com/busk-radio/buskradio-720.mp4',
    card: {
      src: 'https://media.noahhh.com/busk-radio/buskradio-card-1080.mp4',
      srcMobile: 'https://media.noahhh.com/busk-radio/buskradio-card-720.mp4',
      poster: '/posters/busk-radio/buskradio-card-poster-1600.webp',
      posterMobile: '/posters/busk-radio/buskradio-card-poster-800.webp',
    },
    poster: '/posters/busk-radio/buskradio-poster-800.avif',
    alt: 'Busk Radio advert and demonstration',
    width: 1920,
    height: 1080,
  },
  groups: [
    {
      id: 'challenge',
      heading: 'Challenge',
      summary:
        'Fostering community connections amongst Buskers, Street Performers and their audiences. Creating a playful way to support buskers while minimising friction and enhancing audience experience.',
      meta: {
        date: 'June 2025',
        scope: 'Human Centred Design',
        role: 'User Research, UI/UX',
        collaborators: [
          { name: 'Joseph Birch', url: 'https://www.linkedin.com/in/joseph-birch-546683278/' },
          { name: 'Timothy Spawforth', url: 'https://www.linkedin.com/in/timothy-spawforth-80a992332/' },
          { name: 'Maxim Wolff', url: 'https://www.linkedin.com/in/maxim-wolff/' },
          { name: 'Will Purcell', url: 'https://www.linkedin.com/in/wepurcell/' },
        ],
      },
      blocks: [
        {
          kind: 'text',
          for: 'barriers',
          body: 'The problem: people don’t stop. We found that 52% of people said that they wouldn’t even interact with a busker due to these 3 key factors.',
        },
        {
          kind: 'image',
          id: 'barriers',
          src: 'https://media.noahhh.com/busk-radio/Group-241-themed.svg',
          alt: 'Diagram listing 3 barriers to interaction: Social Barriers, Cash Decline and Time Constraints',
          width: 594,
          height: 530,
        },
        {
          kind: 'gallery',
          images: [
            {
              src: 'https://media.noahhh.com/busk-radio/quote1.svg',
              alt: '“I love listening to buskers but i never get the chance to stop when I’m commuting”',
              width: 422,
              height: 262,
            },
            {
              src: 'https://media.noahhh.com/busk-radio/quote2.svg',
              alt: '“I think members of the public are often scared to come and chat because they are worried about interrupting me.”',
              width: 427,
              height: 262,
            },
            {
              src: 'https://media.noahhh.com/busk-radio/quote3.svg',
              alt: '“I rarely carry cash and the card machines most buskers use don’t let me choose how much I want to donate.”',
              width: 419,
              height: 262,
            },
          ],
        },
      ],
    },
    {
      id: 'process',
      heading: 'Process',
      blocks: [
        {
          kind: 'text',
          for: 'research',
          body: 'Over four months, we worked closely with buskers, street performers, and audience members through interviews, surveys, and co-design workshops. This gave us a deep understanding of the problems our users face.',
        },
        {
          kind: 'image',
          id: 'research',
          src: 'https://media.noahhh.com/busk-radio/research-1600.avif',
          alt: 'Image collage showing on-the-street research and co-design workshops for Busk Radio',
          width: 2388,
          height: 1818,
        },
        {
          kind: 'gallery',
          caption:
            'By mapping the journeys of our key stakeholders, we identified donation as the central pain point. We set out to develop a system that breaks down social barriers, responds to the decline of cash, and reduces the time pressure on audience-busker interactions.',
          images: [
            {
              src: 'https://media.noahhh.com/busk-radio/journeymap-themed.svg',
              alt: 'Busker and Audience Member journey map',
              width: 1385,
              height: 526,
            },
          ],
        },
      ],
    },
    {
      id: 'outcome',
      heading: 'Outcome',
      blocks: [
        {
          kind: 'gallery',
          caption:
            'Our solution: Busk Radio. A live music audio streaming device, that allows an audience member to tune in to a busker on the go. Busk Radio brings street performance to you, wherever you are going. A simple tap-in to connect, then On Air, Anywhere.',
          images: [
            {
              src: 'https://media.noahhh.com/busk-radio/app-hero-1600.avif',
              alt: 'Mockup of Busk Radio app, collaged with images of UI elements used in wallet screens',
              width: 2896,
              height: 2716,
            },
            {
              src: 'https://media.noahhh.com/busk-radio/devicehero-1600.avif',
              alt: 'Exploded Render of Busk Radio Tap Point, showing the internal electronics',
              width: 3024,
              height: 2516,
            },
          ],
        },
        {
          kind: 'text',
          for: 'payment',
          body: 'Busk Radio features a ‘gamified’ payment interface allowing users to have more control over their desired payment amount. Skeuomorphic elements feature heavily, creating a more personal and tangible experience, especially for a payment process.',
        },
        {
          kind: 'image',
          id: 'payment',
          src: 'https://media.noahhh.com/busk-radio/group-240-1600.avif',
          alt: 'Busk Radio App screens, demonstrating unique payment interface',
          width: 2046,
          height: 1972,
        },
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/busk-radio/hero-1600.avif',
            alt: 'Busk Radio App and Tap Point interaction',
            width: 4084,
            height: 2296,
          },
          body: 'Busk Radio enables social connection over distance, allowing users to send donations, like or message a busker directly and even see contributions to a buskers goals.',
          strip: [
            {
              src: 'https://media.noahhh.com/busk-radio/frontgraphic.svg',
              alt: 'Vector graphic used on the busk radio tap point which indicates where to interact. It says "tap to listen"',
              width: 319,
              height: 320,
            },
            {
              src: 'https://media.noahhh.com/busk-radio/front-bw-1600.avif',
              alt: 'Busk Radio Tap Point final device prototype - front angle',
              width: 2400,
              height: 1628,
            },
            {
              src: 'https://media.noahhh.com/busk-radio/back-bw-800.avif',
              alt: 'Busk Radio Tap Point final device prototype - rear angle',
              width: 1396,
              height: 1628,
            },
          ],
        },
        {
          kind: 'pdf',
          href: 'https://media.noahhh.com/busk-radio/buskradio.pdf',
          label: 'Full report',
        },
      ],
    },
  ],
};

// IC HACK 26 — added via add-project-content skill.
// Cover is an image hero (local poster). Body PNGs/JPGs are 1600w AVIF;
// body SVGs ride as-is on R2 (spaces normalised to hyphens).
const icHack26: Project = {
  slug: 'ic-hack-26',
  title: 'IC Hack 26',
  tags: [],
  selected: false,
  colors: { light: '#FAD2D7', dark: '#7A1166' },
  font: {
    family: 'Junicode',
    src: '/fonts/projects/ic-hack-26/Junicode-Bold.ttf',
    fallback: 'Georgia, serif',
    // The wordmark's worn texture (see the fonts graphic).
    texture: 'worn',
  },
  cover: {
    kind: 'image',
    src: '/posters/ic-hack-26/cover-800.avif',
    alt: 'IC Hack 2026 Introduction Keynote',
    width: 5443,
    height: 3629,
    srcSet: [
      { src: '/posters/ic-hack-26/cover-800.avif', width: 800 },
      { src: '/posters/ic-hack-26/cover-1600.avif', width: 1600 },
      { src: '/posters/ic-hack-26/cover-2400.avif', width: 2400 },
    ],
  },
  groups: [
    {
      id: 'challenge',
      heading: 'Challenge',
      summary:
        'Building a cohesive identity for the UK’s largest student-run hackathon. Developing a thematic brand system designed to flex across 900+ attendees, two days, and the practical demands of a 48hr non-stop live event.',
      meta: {
        date: 'January 2026',
        scope: 'Branding, Merchandise Design',
        role: 'Graphic Design, Brand Kit Selection',
        collaborators: [],
      },
      blocks: [
        {
          kind: 'text',
          for: 'problem',
          body: 'IC Hack’s challenge was scale: a large, digital-first event where the branding had to hold together from early planning through to the live weekend. We chose Fantasy and Fairytale as our theme to bring fun and creativity to an otherwise technical event.',
        },
        {
          kind: 'image',
          id: 'problem',
          src: 'https://media.noahhh.com/ic-hack-26/problem-themed.svg',
          alt: 'Diagram stating the design problem for IC Hack 26',
          width: 1067,
          height: 406,
        },
      ],
    },
    {
      id: 'process',
      heading: 'Process',
      blocks: [
        {
          kind: 'text',
          for: 'fonts',
          body: 'We paired two typefaces, Junicode and Ysabeau. A texture was applied to the wordmark, giving the brand a more distinctive, older character. Ysabeau, as a common book typeface, evokes the look of printed fantasy while staying readable across formats.',
        },
        {
          kind: 'image',
          id: 'fonts',
          src: 'https://media.noahhh.com/ic-hack-26/fonts-v2-themed.svg',
          alt: 'Selected fonts for IC Hack 26',
          width: 509,
          height: 384,
        },
        {
          kind: 'gallery',
          caption:
            'We selected four main colours: three representing the individual hackspaces, and a fourth marking the parts of the event outside them. Expanding these into a fuller palette gave us the range to theme each area more distinctively.',
          images: [
            {
              src: 'https://media.noahhh.com/ic-hack-26/colours-1.svg',
              alt: 'IC Hack 26 colour palette: red and purple',
              width: 610,
              height: 260,
            },
            {
              src: 'https://media.noahhh.com/ic-hack-26/colours-2.svg',
              alt: 'IC Hack 26 colour palette: blue and green',
              width: 610,
              height: 259,
            },
          ],
        },
        {
          kind: 'text',
          for: 'logo',
          body: 'We kept the existing IC Hack logo and adapted it for each hackspace, colouring it to match its environment and decorating it with that space’s biome: enchanted forest, mountains, and underwater.',
        },
        {
          kind: 'image',
          id: 'logo',
          src: 'https://media.noahhh.com/ic-hack-26/logo-1600.avif',
          alt: 'IC Hack 26 logo colouration and environmental theming',
          width: 2257,
          height: 729,
        },
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/ic-hack-26/tshirtgraphics-1600.avif',
            alt: 'Front and back graphics for IC Hack 26 T-shirts, with colour variations for each ‘role’',
            width: 3129,
            height: 2079,
          },
          body: 'T-shirt designs were built from the graphics developed for the logo and the website. We moved to two base shirt colours and shifted the colour into a large graphic, which simplified our design process and made it easy to tell attendees apart from the people running the event.',
          strip: [
            {
              src: 'https://media.noahhh.com/ic-hack-26/tshirts-photo-1-1600.avif',
              alt: 'IC Hack 26 T-shirt photo 1',
              width: 1716,
              height: 1144,
            },
            {
              src: 'https://media.noahhh.com/ic-hack-26/tshirts-photo-2-1600.avif',
              alt: 'IC Hack 26 T-shirt photo 2',
              width: 1716,
              height: 1144,
            },
            {
              src: 'https://media.noahhh.com/ic-hack-26/tshirts-photo-3-1600.avif',
              alt: 'IC Hack 26 T-shirt photo 3',
              width: 1716,
              height: 1144,
            },
          ],
        },
        {
          kind: 'text',
          for: 'lanyards',
          body: 'Lanyards carried the same graphics through the rest of the branding. Each role received its own colour and landscape, plus an arched role label that echoes the t-shirts.',
        },
        {
          kind: 'image',
          id: 'lanyards',
          src: 'https://media.noahhh.com/ic-hack-26/lanyards-1600.avif',
          alt: 'IC Hack 26 Lanyard design',
          width: 2352,
          height: 1632,
        },
      ],
    },
    {
      id: 'outcome',
      heading: 'Outcome',
      blocks: [
        {
          kind: 'gallery',
          caption:
            'Seeing the branding in action was a highlight. It felt cohesive and worked functionally, giving hackers and organisers the information they needed throughout the weekend.',
          images: [
            {
              src: 'https://media.noahhh.com/ic-hack-26/in-environment-1600.avif',
              alt: 'IC Hack 26 branding in environment',
              width: 5363,
              height: 3576,
            },
            {
              src: 'https://media.noahhh.com/ic-hack-26/cupcakes-1600.avif',
              alt: 'IC Hack 26 cupcakes with branding',
              width: 3707,
              height: 5561,
            },
            {
              src: 'https://media.noahhh.com/ic-hack-26/tshirts-give-out-1600.avif',
              alt: 'IC Hack 26 T-shirts being given out',
              width: 3711,
              height: 5567,
            },
          ],
        },
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/ic-hack-26/group-photo-1600.avif',
            alt: 'IC Hack 26 group photo',
            width: 5373,
            height: 3582,
          },
          body: 'A perfect way to cap off a great project. Thank you to everyone who made ICH26 possible.',
        },
      ],
    },
  ],
};

// Cover is an image hero (local poster). Body PNGs are 1600w AVIF;
// body SVGs ride as-is on R2 (renamed lowercase-hyphen).
const panelcal: Project = {
  slug: 'panelcal',
  title: 'PanelCal',
  tags: [],
  selected: false,
  colors: { light: '#EFECEC', dark: '#302E2E' },
  font: {
    family: 'Geist',
    src: '/fonts/projects/panelcal/Geist-Bold.woff2',
    fallback: 'system-ui, sans-serif',
  },
  cover: {
    kind: 'image',
    src: '/posters/panelcal/cover-800.avif',
    alt: 'PanelCal prototype in dark mode: a week view of calendar events and scheduled tasks, with a control panel along the bottom holding an add-task dial and a stack of unscheduled tasks.',
    width: 5128,
    height: 3348,
    srcSet: [
      { src: '/posters/panelcal/cover-800.avif', width: 800 },
      { src: '/posters/panelcal/cover-1600.avif', width: 1600 },
      { src: '/posters/panelcal/cover-2400.avif', width: 2400 },
    ],
  },
  groups: [
    {
      id: 'challenge',
      heading: 'Challenge',
      summary:
        'An embodiment of my frustration with the available solutions to calendars and task scheduling. Building something personal that adapts to my workflow and how I wanted to be able to manage my time.',
      meta: {
        date: 'May 2026',
        scope: 'Web app Design + Development',
        role: 'Solo',
        collaborators: [],
      },
      blocks: [
        {
          kind: 'image',
          id: 'tasks',
          src: 'https://media.noahhh.com/panelcal/tasks.svg',
          alt: 'Wireframe of three task cards: an empty dashed placeholder, an open task, and a completed task with a tick.',
          width: 487,
          height: 282,
        },
        {
          kind: 'text',
          for: 'tasks',
          body: 'From my own experimentation with digital time organisation and task tracking, I found current systems are half-baked.',
        },
        {
          kind: 'text',
          for: 'currentcalendar',
          body: 'Often, they take a reminders/to-do app and force a user to manually assign elements to each day through using basic abstracted input.\n\nThis lacks both fidelity and prioritisation, simply giving users the option to put tasks on days makes the creation of those tasks a chore.',
        },
        {
          kind: 'image',
          id: 'currentcalendar',
          src: 'https://media.noahhh.com/panelcal/currentcalendar.svg',
          alt: 'Wireframe of a typical week calendar: solid event blocks and dashed task placeholders spread across the days.',
          width: 705,
          height: 343,
        },
      ],
    },
    {
      id: 'process',
      heading: 'Process',
      blocks: [
        {
          kind: 'gallery',
          caption:
            'Concept art for the initial calendar idea, where I experimented with splitting time into ‘blocks’, ‘tasks’ and ‘errands’.\nBlocks: Time taken up (lectures, meetings)\nTasks: Time to do things (homework)\nErrands: Quick tasks to get on with',
          images: [
            {
              src: 'https://media.noahhh.com/panelcal/concept-art-1-1600.avif',
              alt: 'Concept art of a week of university lectures as dark blocks, with tasks as light pill-shaped cards slotted between them.',
              width: 2528,
              height: 1260,
            },
            {
              src: 'https://media.noahhh.com/panelcal/concept-art-2-1600.avif',
              alt: 'The same concept with colour-coding: each module gets an accent colour, and its tasks carry a matching dot.',
              width: 2592,
              height: 1280,
            },
          ],
        },
        {
          kind: 'image',
          id: 'initial-prototype',
          src: 'https://media.noahhh.com/panelcal/initial-prototype-1600.avif',
          alt: 'Early dark-mode prototype: synced calendar events and scheduled test tasks in a week view, with the stack of tasks along the bottom.',
          width: 2976,
          height: 1680,
        },
        {
          kind: 'text',
          for: 'initial-prototype',
          body: 'I built the initial prototype in a 2 day sprint, bringing together Google + Microsoft calendar sync, the first scheduling algorithm, and the UI layout I had planned. This early version established the technical side too, with OAuth, and database syncing through Convex.',
        },
        {
          kind: 'text',
          for: 'visual-ties',
          body: 'The key feature that I brought in was visual ‘ties’. By visually attaching together tasks and blocks, I make a much stronger mental connection between work that needs completing, and the time that it’s due by.',
        },
        {
          kind: 'image',
          id: 'visual-ties',
          src: 'https://media.noahhh.com/panelcal/visual-ties.svg',
          alt: 'Wireframe of a task tied to a calendar block by a curved line, linking the work to its deadline.',
          width: 718,
          height: 337,
        },
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/panelcal/redesign-1600.avif',
            alt: 'Light-mode redesign: task card variants with red accents in raised, tactile styling, above the restyled week view.',
            width: 4108,
            height: 2676,
          },
          body: 'For the full 2.0 version I decided it needed a visual refresh, for this I took dual inspiration from modern music synths and late 1990s metallic desktop interfaces.',
        },
        {
          kind: 'gallery',
          caption:
            'After establishing the aesthetic, I moved onto development of the bottom ‘panel’ that gives the app its name. Starting with identifying the key functions and their placement.',
          images: [
            {
              src: 'https://media.noahhh.com/panelcal/bottompanel.svg',
              alt: 'Wireframe of the bottom panel’s three zones (Main Functions, The Stack, Session Mode) above the finished metallic panel.',
              width: 1298,
              height: 404,
            },
          ],
        },
      ],
    },
    {
      id: 'outcome',
      heading: 'Outcome',
      blocks: [
        {
          kind: 'image',
          id: 'addtaskbutton',
          src: 'https://media.noahhh.com/panelcal/addtaskbutton-1600.avif',
          alt: 'The add-task button in dark and light versions: a raised round dial with a plus sign and a red indicator dot.',
          width: 2990,
          height: 1393,
        },
        {
          kind: 'text',
          for: 'addtaskbutton',
          body: 'After defining shape and layout, I moved to adding shadow and depth, for both a light and dark interface. The calendar uses minimal colour, though an expanded palette was needed to separate events.',
        },
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/panelcal/currentdesign-1600.avif',
            alt: 'The current PanelCal design in dark and light mode, with the light window overlapping the dark one.',
            width: 4168,
            height: 2388,
          },
          body: 'As an active project, PanelCal keeps being updated, the latest version is 2.12.0, where I added auto-colouration of calendar blocks.',
        },
      ],
    },
  ],
};

// Cover is an image hero (local poster). Body PNGs are 1600w AVIF;
// body SVGs ride as-is on R2 (spaces normalised to hyphens).
const bietub: Project = {
  slug: 'bietub',
  title: 'BIETUB',
  tags: [],
  selected: false,
  colors: { light: '#FBDA0C', dark: '#0057AD' },
  font: {
    family: 'Noto IKEA',
    src: '/fonts/projects/bietub/Noto-sans-ikea-bold.ttf',
    fallback: 'system-ui, sans-serif',
  },
  cover: {
    kind: 'image',
    src: '/posters/bietub/cover-800.avif',
    alt: 'A hand holding BIETUB, a stack of rounded yellow modules, in a makerspace storeroom.',
    width: 5184,
    height: 3456,
    srcSet: [
      { src: '/posters/bietub/cover-800.avif', width: 800 },
      { src: '/posters/bietub/cover-1600.avif', width: 1600 },
      { src: '/posters/bietub/cover-2400.avif', width: 2400 },
    ],
  },
  groups: [
    {
      id: 'challenge',
      heading: 'Challenge',
      summary:
        'Bringing intuitive, multimodal communication to air quality monitoring. Creating a modular device that enables visibility for the invisible risks of fumes in makerspaces, through scent, light and mechatronic movements.',
      meta: {
        date: 'June 2026',
        scope: 'Product Design Engineering',
        role: 'COO, Software + System Design',
        collaborators: [
          { name: 'Joseph Birch', url: 'https://www.linkedin.com/in/joseph-birch-546683278/' },
          { name: 'Leila Ali', url: 'https://www.linkedin.com/in/leila-ali-design-engineer/' },
          { name: 'Kyara Surtani', url: 'https://www.linkedin.com/in/kyara-surtani-144252410/' },
        ],
      },
      blocks: [
        {
          kind: 'image',
          id: 'makerspaces',
          src: 'https://media.noahhh.com/bietub/makerspaces.svg',
          alt: 'Illustration of a pillar drill, 3D printer and resin printer giving off clouds of fumes, under an outlined ‘Makerspaces’ title.',
          width: 700,
          height: 482,
        },
        {
          kind: 'text',
          for: 'makerspaces',
          body: 'Makerspaces give people the freedom to create and invent. But that freedom comes with a catch: laser cutters, 3D printers, sanders, and more share the same air, releasing fumes or fine particles as they run.',
        },
        {
          kind: 'text',
          for: 'multimodality',
          body: 'These invisible risks need signals that can’t be missed. Busy makers don’t see warnings, so we need multimodal communication.\nA combination of light, movement, and scent, designed to reach you even when distracted.',
        },
        {
          kind: 'image',
          id: 'multimodality',
          src: 'https://media.noahhh.com/bietub/multimodality.svg',
          alt: 'Outlined ‘Multi-modality’ lettering.',
          width: 660,
          height: 235,
        },
      ],
    },
    {
      id: 'process',
      heading: 'Process',
      blocks: [
        {
          kind: 'image',
          id: 'beehive',
          src: 'https://media.noahhh.com/bietub/beehive.svg',
          alt: 'Stack diagram of BIETUB’s five layers: reservoir, diffusion, mechatronics, sensing and battery.',
          width: 339,
          height: 307,
        },
        {
          kind: 'text',
          for: 'beehive',
          body: 'This concept lent itself to the device being fully modular. With different communication modes in each module. This would allow users to swap out and reconfigure depending on their needs.',
        },
        {
          kind: 'text',
          for: 'modularity',
          body: 'Our goal was that each layer should be electronically separable with standard connections, so custom layers could be designed by makers.',
        },
        {
          kind: 'image',
          id: 'modularity',
          src: 'https://media.noahhh.com/bietub/modularity.svg',
          alt: 'Three layer configurations showing how the reservoir, mechatronics, primary electronics and battery modules can be reordered.',
          width: 633,
          height: 223,
        },
        {
          kind: 'gallery',
          caption:
            'To understand this multimodal system I mapped the ‘logical flow’ and structure, breaking the system down into its elements.\nThe ‘true system’ is different: this is the realistic data flow between realtime tasks, how the system can be translated to code.',
          images: [
            {
              src: 'https://media.noahhh.com/bietub/logical-flow.svg',
              alt: 'Flowchart of the logical flow: shared state, sensor read, a Time-or-Levels decision feeding the AQI or exposure engine, then logger, actuators and monitors.',
              width: 569,
              height: 509,
            },
            {
              src: 'https://media.noahhh.com/bietub/truesystem.svg',
              alt: 'Diagram of the true system: realtime tasks reading and writing a shared state, driving the web app, LED rings, diffuser and servo.',
              width: 514,
              height: 531,
            },
          ],
        },
        {
          kind: 'image',
          id: 'modeswitch',
          src: 'https://media.noahhh.com/bietub/modeswitch-800.avif',
          alt: 'The mode switch: a timer icon for Time mode beside a bar-chart icon for Levels mode.',
          width: 1458,
          height: 838,
        },
        {
          kind: 'text',
          for: 'modeswitch',
          body: 'The key decision point is data processing: Time vs Levels - interpolating time remaining at safe limits, or an index (AQI) based on current pollutant concentration.',
        },
        {
          kind: 'gallery',
          caption:
            'The electronics were my main practical focus, routing and wiring up each layer and their connecting plates.',
          images: [
            {
              src: 'https://media.noahhh.com/bietub/wiring-diagram.svg',
              alt: 'Wiring diagram linking the battery, sensing, mechatronics and diffuser layers through shared SCL, SDA, 5V, ground, LED and servo lines.',
              width: 1383,
              height: 540,
            },
          ],
        },
        {
          kind: 'text',
          for: 'sensinglayer',
          body: 'The most complex is the sensing layer, housing the computation, user input and airflow elements as well as the sensor itself.',
        },
        {
          kind: 'image',
          id: 'sensinglayer',
          src: 'https://media.noahhh.com/bietub/sensinglayer-1600.avif',
          alt: 'The sensing layer as labelled diagrams (microcontroller, sensor, breakout, button, pogo PCB) beside photos of the assembled electronics.',
          width: 1941,
          height: 1249,
        },
        {
          kind: 'gallery',
          caption:
            'Ensuring that scent spreads around the space was another element key to BIETUB’s successful function. I trialled many different internal profiles for mist routing, landing on one that provided a balance of volume and spread distance.',
          images: [
            {
              src: 'https://media.noahhh.com/bietub/finalairflow-800.avif',
              alt: 'Cross-section of the diffuser showing airflow paths through the water reservoir.',
              width: 1525,
              height: 1716,
            },
            {
              src: 'https://media.noahhh.com/bietub/diffuserlayer-800.avif',
              alt: 'Close-up of the diffuser layer releasing mist.',
              width: 1564,
              height: 1564,
            },
            {
              src: 'https://media.noahhh.com/bietub/mistrouting.svg',
              alt: 'Four internal profiles trialled for routing mist out of the lid.',
              width: 288,
              height: 378,
            },
          ],
        },
      ],
    },
    {
      id: 'outcome',
      heading: 'Outcome',
      blocks: [
        {
          kind: 'gallery',
          caption:
            'The application enables users to track real-time sensor measurements and switch between Time and Levels modes. I developed BIETUB to run a small web server hosted from its internal network, so no other Wi-Fi connection is needed.',
          images: [
            {
              src: 'https://media.noahhh.com/bietub/app_aqi-1600.avif',
              alt: 'Phone showing the BIETUB web app dashboard with a ‘Good’ air quality index.',
              width: 2564,
              height: 3204,
            },
            {
              src: 'https://media.noahhh.com/bietub/app_metrics-1600.avif',
              alt: 'Phone showing live pollutant readings (PM, VOC and NOx indices) in the web app.',
              width: 2552,
              height: 2236,
            },
          ],
        },
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/bietub/in_environment-1600.avif',
            alt: 'BIETUB’s stacked yellow modules on a makerspace workbench beside soldering equipment.',
            width: 4028,
            height: 3536,
          },
          body: 'The colour, material and finish of the device in combination with the use of simplified zoomorphism gears it to fit directly into IKEA’s brand identity, right alongside other iconic modular designs.',
          strip: [
            {
              src: 'https://media.noahhh.com/bietub/warning-1600.avif',
              alt: 'BIETUB’s LED ring glowing pink as a warning.',
              width: 2048,
              height: 1384,
            },
            {
              src: 'https://media.noahhh.com/bietub/packaging1-1600.avif',
              alt: 'BIETUB’s flat-pack packaging on a store shelf, printed with a beehive graphic.',
              width: 2052,
              height: 1384,
            },
            {
              src: 'https://media.noahhh.com/bietub/packaging2-800.avif',
              alt: 'A single BIETUB box among cardboard packaging.',
              width: 968,
              height: 1384,
            },
          ],
        },
      ],
    },
  ],
};

// Cover is an image hero (local poster). Brand-kit boards ride as SVG on
// R2 (spaces normalised to hyphens); collage is 1600w AVIF.
const icrs: Project = {
  slug: 'icrs',
  title: 'ICRS',
  tags: [],
  selected: false,
  colors: { light: '#81BCF4', dark: '#000842' },
  font: {
    family: 'London Underground',
    src: '/fonts/projects/icrs/London-Underground-Regular.ttf',
    fallback: 'system-ui, sans-serif',
  },
  cover: {
    kind: 'image',
    src: '/posters/icrs/cover-800.avif',
    alt: 'ICRS brand kit spread: logo, palette, typefaces and sample post layouts on a light blue ground.',
    width: 5240,
    height: 2804,
    srcSet: [
      { src: '/posters/icrs/cover-800.avif', width: 800 },
      { src: '/posters/icrs/cover-1600.avif', width: 1600 },
      { src: '/posters/icrs/cover-2400.avif', width: 2400 },
    ],
  },
  groups: [
    {
      id: 'challenge',
      heading: 'Challenge',
      summary:
        'Rebranding Imperial College’s Robotics Society. Unifying communications into one adaptable brand that appeals to new members while preserving the creative spirit of a 500-member strong student society.',
      meta: {
        date: 'August 2025',
        scope: 'Brand Design + Identity',
        role: 'Solo',
        collaborators: [],
      },
      blocks: [
        {
          kind: 'image',
          id: 'settinggoals',
          src: 'https://media.noahhh.com/icrs/settinggoals.svg',
          alt: 'Outlined ‘Setting Goals’ lettering beside a target listing the eight brand goals, from ‘Retain fun’ to ‘Appeal to new members’.',
          width: 758,
          height: 336,
        },
        {
          kind: 'text',
          for: 'settinggoals',
          body: 'Establishing the society’s goals was the clear first step. Enabling me to build up context of the desired outcome. Eight total goals were created, with the overall focus placed on unification, while maintaining the creative spirit of the university society.',
        },
      ],
    },
    {
      id: 'process',
      heading: 'Process',
      blocks: [
        {
          kind: 'gallery',
          caption:
            'My first action was splitting the existing logo, drastically improving adaptability.\nThe wordmark scales better, and is easily incorporated in text dominant items.\nThe character (Harry) is given more life to be a flexible symbol and mascot of the society.\nThe badge is still a strong symbol, and well suited for situations like profile pictures.',
          images: [
            {
              src: 'https://media.noahhh.com/icrs/logo.svg',
              alt: 'The original ICRS badge logo split into three: the ICRS wordmark, the robot character Harry, and the badge combination.',
              width: 1386,
              height: 604,
            },
          ],
        },
        {
          kind: 'gallery',
          caption:
            'Along with pure black and white, light blue and dark grey were retained from the original palette. The additions were: Dark Blue to better increase contrast while not steering too far away from the existing branding, and ALERT: a bright yellow that is able to cut through the blues + achromatics.',
          images: [
            {
              src: 'https://media.noahhh.com/icrs/colour.svg',
              alt: 'Colour palette of pure white, light blue, dark grey, dark blue and pure black crossed by an alert-yellow band, with four colour-ratio examples below.',
              width: 1403,
              height: 422,
            },
          ],
        },
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/icrs/primary-typeface.svg',
            alt: 'Type specimen for Geist Mono, the main typeface, showing its weights and Normal, CAPITALS and S P A C E D formatting.',
            width: 1032,
            height: 384,
          },
          body: 'Three typefaces were selected in total, with the primary - Geist Mono - being used for 80% of communications.',
        },
        {
          kind: 'text',
          for: 'secondary-typefaces',
          body: 'The non mono variant increases formality for official documents, and the tertiary typeface - London Underground - acts as a key contrast for graphics.',
        },
        {
          kind: 'image',
          id: 'secondary-typefaces',
          src: 'https://media.noahhh.com/icrs/secondary-typefaces.svg',
          alt: 'Specimens for the secondary typeface, Geist Medium, and the tertiary typeface, London Underground Regular.',
          width: 474,
          height: 267,
        },
        {
          kind: 'image',
          id: 'graphic-style',
          src: 'https://media.noahhh.com/icrs/graphic-style.svg',
          alt: 'Six-panel graphic style sheet: display typography, stroke, grid, strong and sharp layout, hatching and shading, and wireframing.',
          width: 669,
          height: 315,
        },
        {
          kind: 'text',
          for: 'graphic-style',
          body: 'Graphic style was developed next, built from a strong grid system, I devised several elements that would take advantage of the high contrast palette and emphasise the technical aesthetic of robotics as an industry.',
        },
      ],
    },
    {
      id: 'outcome',
      heading: 'Outcome',
      blocks: [
        {
          kind: 'text',
          for: 'assets',
          body: 'Based on the brand kit and guidelines, I created sample assets, including post templates, banners, and layouts that demonstrate the specified colour ratio and layout.',
        },
        {
          kind: 'image',
          id: 'assets',
          src: 'https://media.noahhh.com/icrs/assets.svg',
          alt: 'Sample assets: a post template, event and alert banners, a profile badge and a wireframe post layout.',
          width: 532,
          height: 337,
        },
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/icrs/collage-1600.avif',
            alt: 'Grid of ICRS society posters in blue, yellow, black and white, mixing photos and robot graphics.',
            width: 4044,
            height: 3237,
          },
          body: 'A collage of my favourite posters produced for society communications.\nThis shows how unique images and graphics are incorporated into the stricter system rules.',
        },
        {
          kind: 'pdf',
          href: 'https://media.noahhh.com/icrs/ICRS-Brandkit.pdf',
          label: 'Brand kit',
        },
      ],
    },
  ],
};

// Cover is an image hero (local poster). Body images are 1600w AVIF on R2.
const thermes: Project = {
  slug: 'thermes',
  title: '‘thermes’',
  tags: [],
  selected: false,
  colors: { light: '#BAE72D', dark: '#454B3F' },
  font: {
    family: 'Redaction 35',
    src: '/fonts/projects/thermes/Redaction_35-Regular.woff2',
    fallback: 'Georgia, serif',
  },
  cover: {
    kind: 'image',
    src: '/posters/thermes/cover-800.avif',
    alt: 'Sketch of a curved wearable frame wrapping around the ear of a white mannequin head, annotated with notes on thermoforming.',
    width: 5240,
    height: 3612,
    srcSet: [
      { src: '/posters/thermes/cover-800.avif', width: 800 },
      { src: '/posters/thermes/cover-1600.avif', width: 1600 },
      { src: '/posters/thermes/cover-2400.avif', width: 2400 },
    ],
    // All Projects shows the finished prototype; the page keeps the sketch hero.
    card: {
      src: '/posters/thermes/card-800.avif',
      width: 4032,
      height: 3024,
      // Same photo as the final-prototype showcase, larger sizes from R2
      // (home Recent card, which is tall and big).
      srcSet: [
        { src: '/posters/thermes/card-800.avif', width: 800 },
        { src: 'https://media.noahhh.com/thermes/finalproto-1600.avif', width: 1600 },
        { src: 'https://media.noahhh.com/thermes/finalproto-2400.avif', width: 2400 },
      ],
    },
  },
  groups: [
    {
      id: 'challenge',
      heading: 'Challenge',
      summary:
        'Designing the structural backbones of a wearable device mounted on the side of the head, to win Maison Voyage’s inaugural hackathon.',
      meta: {
        date: 'December 2026',
        scope: 'Wearable Design + Prototyping',
        role: 'Co-Creator',
        collaborators: [
          { name: 'Joseph Birch', url: 'https://www.linkedin.com/in/joseph-birch-546683278/' },
        ],
      },
      blocks: [
        {
          kind: 'gallery',
          caption:
            'Set in a church, ‘Adornment Physics’ had one specific brief, a solution that affixes to a users head, and applies light pressure to an area above or in front of the ear, while being strong enough to hold 25g of added weight.',
          images: [
            {
              src: 'https://media.noahhh.com/thermes/setting1-1600.avif',
              alt: 'Hackathon tables lined with 3D printers inside an ornate, dimly lit church hall.',
              width: 4032,
              height: 3024,
            },
            {
              src: 'https://media.noahhh.com/thermes/setting2-1600.avif',
              alt: '3D printers on a dark wooden counter beside the church’s carved columns.',
              width: 4032,
              height: 3024,
            },
          ],
        },
      ],
    },
    {
      id: 'process',
      heading: 'Process',
      blocks: [
        {
          kind: 'image',
          id: 'printedear',
          src: 'https://media.noahhh.com/thermes/printedear-1600.avif',
          alt: 'A hand holding a lime-green 3D printed ear with an early bent-wire prototype hooked around it.',
          width: 2456,
          height: 2036,
        },
        {
          kind: 'text',
          for: 'printedear',
          body: 'Prototyping was key, provided with limited materials, the main avenue was 3d printing. We started with more freeform materials, searching for physical areas of the ear we could use to get purchase. Our initial findings were that pressure against the skull at the top and bottom of the ear, along with an internal wingtip gave a solid fit.',
        },
        {
          kind: 'text',
          for: 'moodboard',
          body: 'Another key part of the challenge was drawing inspiration from both existing technological solutions and aesthetic and fashion accessories. These explorations informed our form in both mechanism and beauty.',
        },
        {
          kind: 'image',
          id: 'moodboard',
          src: 'https://media.noahhh.com/thermes/moodboard-1600.avif',
          alt: 'Moodboard of earpieces, ear cuffs, hearing devices and ear jewellery worn on models.',
          width: 2380,
          height: 1576,
        },
        {
          kind: 'gallery',
          caption:
            'We intended to use thermoforming, starting with a flat printed shape, and applying heat to contour a tight fit to the head. This flat starting form meant we could explore organic, wrapped and curling form, creating an avant-garde aesthetic.',
          images: [
            {
              src: 'https://media.noahhh.com/thermes/concept1-1600.avif',
              alt: 'Concept sketch on a mannequin head: a looped band framing the ear.',
              width: 1668,
              height: 1896,
            },
            {
              src: 'https://media.noahhh.com/thermes/concept2-1600.avif',
              alt: 'Concept sketch on a mannequin head: a ribbed, fanned form sweeping back from the ear.',
              width: 1668,
              height: 1896,
            },
            {
              src: 'https://media.noahhh.com/thermes/concept3-1600.avif',
              alt: 'Concept sketch on a mannequin head: a slim curling arm wrapping over and around the ear.',
              width: 1672,
              height: 1896,
            },
          ],
        },
      ],
    },
    {
      id: 'outcome',
      heading: 'Outcome',
      blocks: [
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/thermes/finalproto-1600.avif',
            alt: 'Fingers holding the final white PLA prototype, a perforated curved frame that hooks over the ear.',
            width: 4032,
            height: 3024,
          },
          body: 'The final prototypes were printed in PLA, and thermoformed around the head. They were given a preload, with the ear used as a pivot, pushing out from the back of the head gave pressure at the front.',
          strip: [
            {
              src: 'https://media.noahhh.com/thermes/protoonear-1600.avif',
              alt: 'Black and white side view of a prototype worn over the ear.',
              width: 1836,
              height: 1276,
            },
            {
              src: 'https://media.noahhh.com/thermes/protoonear2-1600.avif',
              alt: 'Black and white view from behind of a prototype curling around the back of the ear.',
              width: 1676,
              height: 1272,
            },
            {
              src: 'https://media.noahhh.com/thermes/proto2onear-1600.avif',
              alt: 'Black and white side view of a second prototype hooked around the ear.',
              width: 1696,
              height: 1276,
            },
          ],
        },
      ],
    },
  ],
};

// Cover is an image hero (local poster). Body PNGs are 1600w AVIF, SVGs
// ride as-is on R2 (competitor-map themed for the dark page). The closing
// demo is a play-once video block: WebM + Safari HEVC on R2, poster and
// backdrop shape local.
const mauve: Project = {
  slug: 'mauve',
  title: 'mauve',
  tags: [],
  selected: false,
  colors: { light: '#CD6BA1', dark: '#61304B' },
  font: {
    family: 'DM Sans',
    src: '/fonts/projects/mauve/DMSans-Bold.ttf',
    fallback: 'system-ui, sans-serif',
    letterSpacing: '-0.05em',
  },
  cover: {
    kind: 'image',
    src: '/posters/mauve/cover-800.avif',
    alt: 'Mauve on a laptop and a phone: a London heatmap of reported barriers beside a step-free route to the British Museum.',
    width: 5180,
    height: 3612,
    srcSet: [
      { src: '/posters/mauve/cover-800.avif', width: 800 },
      { src: '/posters/mauve/cover-1600.avif', width: 1600 },
      { src: '/posters/mauve/cover-2400.avif', width: 2400 },
    ],
    // All Projects plays the route demo; the page keeps the laptop + phone hero.
    cardVideo: {
      src: 'https://media.noahhh.com/mauve/route-demo-card.webm',
      srcHevc: 'https://media.noahhh.com/mauve/route-demo-card.mov',
      poster: '/posters/mauve/route-demo-card-poster.webp',
      width: 540,
      height: 1104,
    },
  },
  groups: [
    {
      id: 'challenge',
      heading: 'Challenge',
      summary:
        'Designing an app and council system to rebuild urban way-finding. Mauve brings live, personal, and accessible routes to those who need it most.',
      meta: {
        date: 'November 2026',
        scope: 'App/Web Design',
        role: 'Prototyping + Product Development',
        collaborators: [
          { name: 'Ruaridh Murdoch', url: 'https://www.linkedin.com/in/ruaridh-murdoch/' },
          { name: 'Mayli Jones', url: 'https://www.linkedin.com/in/maylijones/' },
          { name: 'Safaa Qazi', url: 'https://www.linkedin.com/in/safaaqazi/' },
          { name: 'Chiara Foschi', url: 'https://www.linkedin.com/in/chiara-foschi-36064a245/' },
        ],
      },
      blocks: [
        {
          kind: 'image',
          id: 'research-users',
          src: 'https://media.noahhh.com/mauve/research-users-1600.avif',
          alt: 'Research map: photos of people with access needs clustered in a circle, linked by paths to councils and venues.',
          width: 2971,
          height: 1733,
        },
        {
          kind: 'text',
          for: 'research-users',
          body: 'In research, we explored many perspectives, from gaining hands on feedback from those with all types of access needs, to interviews with the councils that hold the power to change how we experience streets.',
        },
      ],
    },
    {
      id: 'process',
      heading: 'Process',
      blocks: [
        {
          kind: 'gallery',
          caption:
            'Our users told us 3 key things:\nPersonal - access is different for everyone\nLive - journeys can end instantly from old info\nTrustworthy - one wrong direction can break trust forever.',
          images: [
            {
              src: 'https://media.noahhh.com/mauve/personal-live-trustworthy.svg',
              alt: 'Three phone cards: Personal shows mobility profiles to customise, Live shows a fresh barrier on a map, Trustworthy shows a lift-broken report confirmed by 4 people.',
              width: 1383,
              height: 573,
            },
          ],
        },
        {
          kind: 'text',
          for: 'competitor-map',
          body: 'Mauve targets a niche in a pretty contested market, overlapping between mapping/routing, and accessibility information providers. Though this presents exactly the unique element, no other solution is able to provide information thats personalised to you and changing as the environment does.',
        },
        {
          kind: 'image',
          id: 'competitor-map',
          src: 'https://media.noahhh.com/mauve/competitor-map.svg',
          alt: 'Competitor map from one-size-fits-all to personalised and static to live access information, with TfL Go, Google Maps, Wheelmap, Sociability and AccessAble placed, and mauve alone in the live, personalised gap.',
          width: 528,
          height: 470,
        },
        {
          kind: 'image',
          src: 'https://media.noahhh.com/mauve/how-it-works.svg',
          alt: 'A route line threading through a street map, avoiding reported stairs, a lift outage, kerb height and construction.',
          width: 1198,
          height: 874,
        },
        {
          kind: 'text',
          body: 'Primarily mauve is an aggregator, pulling sources from OpenStreetMap as well as our users’ live report data. It finds the routes that fit your profile, transport mode, and the current picture of the environment.',
        },
      ],
    },
    {
      id: 'outcome',
      heading: 'Outcome',
      blocks: [
        {
          kind: 'showcase',
          image: {
            src: 'https://media.noahhh.com/mauve/councils-1-1600.avif',
            alt: 'Council dashboard for Westminster: a list of the most reported barriers beside a heatmap of reports across the borough.',
            width: 4171,
            height: 2712,
          },
          body: 'Users shouldn’t pay, so councils do. Mauve collects live data on barriers to travel, allowing councils to pinpoint and address the issues that harm the most people.',
          strip: [
            {
              src: 'https://media.noahhh.com/mauve/councils2-1600.avif',
              alt: 'Council dashboard showing barriers as individual markers on the borough map.',
              width: 1780,
              height: 1112,
            },
            {
              src: 'https://media.noahhh.com/mauve/councils-3-1600.avif',
              alt: 'Council insights report with headline barrier counts and a trend chart.',
              width: 1880,
              height: 1116,
            },
            {
              src: 'https://media.noahhh.com/mauve/councils-4-1600.avif',
              alt: 'Detail panel for a TfL lift outage beside its location on the map.',
              width: 1784,
              height: 1116,
            },
          ],
        },
        {
          kind: 'video',
          src: 'https://media.noahhh.com/mauve/route-demo.webm',
          srcHevc: 'https://media.noahhh.com/mauve/route-demo.mov',
          poster: '/posters/mauve/route-demo-poster.webp',
          alt: 'Screen recording of the mauve app planning a step-free route across central London.',
          width: 1010,
          height: 2066,
          backdrop: '/posters/mauve/demo-backdrop.svg',
          body: 'The mauve app is a fully functioning prototype, built with react native.',
        },
        {
          kind: 'embed',
          src: 'https://mauve.noahhh.com',
          title: 'Mauve council dashboard demo',
          label: 'dashboard demo',
          poster: {
            src: '/posters/mauve/dashboard-800.avif',
            alt: 'The mauve council dashboard: a list of London councils and TfL beside a map of the borough boundaries.',
            width: 2880,
            height: 1800,
            srcSet: [
              { src: '/posters/mauve/dashboard-800.avif', width: 800 },
              { src: '/posters/mauve/dashboard-1600.avif', width: 1600 },
            ],
          },
        },
      ],
    },
  ],
};

export const projects: Project[] = [icHack26, gizmophone, buskRadio, panelcal, bietub, icrs, thermes, mauve];

export function getProject(slug: string | undefined): Project | undefined {
  const project = projects.find((p) => p.slug === slug);
  // Fail fast on bad pairing data: only the broken page throws, the rest
  // of the site keeps working. Static author-owned content — a dangling
  // reference or duplicate id is always a data error, never rendered.
  if (project) validateProject(project);
  return project;
}

export function getSelected(): Project[] {
  return projects.filter((p) => p.selected);
}

// Phase 0 pairing validation. Same-group only: `for` on a copy unit must
// match an image `id` in the same group; ids are human text, unique across
// the whole Project. Throws on duplicates, dangling references, and
// cross-group references — all three are data errors, never rendered.
export function validateProject(project: Project): void {
  const challenges = project.groups.filter((g) => g.id === 'challenge');
  if (challenges.length !== 1) {
    throw new Error(
      `Project "${project.slug}": expected exactly one challenge group, found ${challenges.length}.`,
    );
  }
  // Responsive cover variants are explicit, never derived: widths must
  // strictly ascend, srcs must be unique, and the first entry MUST be the
  // cover `src` itself (the fallback every surface can use).
  if (project.cover.kind === 'image' && project.cover.srcSet !== undefined) {
    const variants = project.cover.srcSet;
    if (variants.length === 0) {
      throw new Error(`Project "${project.slug}": cover srcSet must not be empty (omit it instead).`);
    }
    if (variants[0].src !== project.cover.src) {
      throw new Error(
        'Project "' + project.slug + '": cover srcSet[0] must equal the cover src ("' + project.cover.src + '").',
      );
    }
    const seenSrcs = new Set<string>();
    let prevWidth = -Infinity;
    for (const v of variants) {
      if (!v.src) {
        throw new Error(`Project "${project.slug}": cover srcSet has an entry with an empty src.`);
      }
      if (!Number.isInteger(v.width) || v.width <= 0) {
        throw new Error(
          `Project "${project.slug}": cover srcSet width must be a positive integer, got ${v.width}.`,
        );
      }
      if (v.width <= prevWidth) {
        throw new Error(
          'Project "' + project.slug + '": cover srcSet widths must strictly ascend, got ' + prevWidth + ' then ' + v.width + '.',
        );
      }
      if (seenSrcs.has(v.src)) {
        throw new Error(`Project "${project.slug}": cover srcSet has a duplicate src "${v.src}".`);
      }
      seenSrcs.add(v.src);
      prevWidth = v.width;
    }
  }
  const owners = new Map<string, string>(); // visual id -> group id
  for (const g of project.groups) {
    for (const b of g.blocks) {
      if (b.kind === 'image' && b.id !== undefined) {
        const owner = owners.get(b.id);
        if (owner !== undefined) {
          throw new Error(
            `Project "${project.slug}": duplicate visual id "${b.id}" (groups "${owner}" and "${g.id}"). ids must be unique across the whole Project.`,
          );
        }
        owners.set(b.id, g.id);
      }
    }
  }
  for (const g of project.groups) {
    for (const b of g.blocks) {
      if (b.kind === 'text' && b.for !== undefined) {
        const owner = owners.get(b.for);
        if (owner === undefined) {
          throw new Error(
            `Project "${project.slug}": copy references missing visual id "${b.for}" (group "${g.id}"). Dangling references are a data error.`,
          );
        }
        if (owner !== g.id) {
          throw new Error(
            `Project "${project.slug}": copy in group "${g.id}" references visual "${b.for}" from group "${owner}". References are same-group only.`,
          );
        }
      }
    }
  }
}

export function collaboratorInitials(c: ProjectCollaborator): string {
  if (c.initials) return c.initials;
  return c.name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
}

/** `"src 800w, src 1600w"` for an image cover's explicit variants, or
    `undefined` when the cover has none (single-file covers render `src`
    alone — thumbnails, gallery tiles, placeholders). */
export function coverSrcSet(cover: ProjectCover): string | undefined {
  if (cover.kind !== 'image' || !cover.srcSet?.length) return undefined;
  return cover.srcSet.map((v) => `${v.src} ${v.width}w`).join(', ');
}

// WebP twin of an AVIF poster path (iOS 15 and older can't decode AVIF).
// Every committed AVIF poster has one beside it in public/posters.
export function coverWebp(src: string): string {
  return src.replace(/\.avif$/, '.webp');
}

export function coverWebpSrcSet(cover: ProjectCover): string | undefined {
  if (cover.kind !== 'image' || !cover.srcSet?.length) return undefined;
  return cover.srcSet.map((v) => `${coverWebp(v.src)} ${v.width}w`).join(', ');
}
