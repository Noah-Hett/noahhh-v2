# Showcase: research and ideas (parked, December 2026)

How the site shows the work. Not started. Two layers: the structure of
the home page (how range reads without clicking through), then the detail
on every project surface.

## Where we are

- Home is 7.4 screens (at 623px wide), Contact at 6.4: the same length as
  Collins, Koto and Layer. Length is not the problem.
- WORK = three big featured cards (Gizmophone, Busk Radio, IC Hack 26;
  title + one sentence + View project) then the photo collage + See all.
- Range is never named: the cards carry no discipline, the collage photos
  carry no names, and `tags` is empty on all eight projects.
- The featured card works very well for video covers, less well for
  photo covers (Noah, Dec 2026).

## What strong studios and designers do

Read from their live home pages, December 2026.

| Site | Home | How range shows |
| --- | --- | --- |
| Pentagram | long, sectioned | capped shelves headed "8 latest Brand Identity projects", "8 latest Industrial/Product Design projects"…, between big feature stories; discipline + sector filters on Work; credits panel on each case study |
| Collins | ~7 screens | leads with offerings ("Programs", 4 of 11), then case studies as a list of 9 names; category filters on Work; credits block on each story |
| Koto | ~7 screens | 5 projects, each with a 3–6 word hook ("A new mark with old memories") |
| Map Project Office | image-led | ~9 projects labelled client + product only; range from how different the objects are |
| Layer (closest mix) | ~7 screens | 9 projects (name + client), then a separate "Our Expertise" list: industrial design, engineering, branding, digital, spatial, one line each |
| Morrama | ~5 screens | 7 case studies as "name / year", then See all |
| Rauno Freiberg | 1 screen | one sentence, then separate doors: Projects, Craft (experiments) |
| Emil Kowalski | <2 screens | text index: name + one line, no images |

Patterns:

1. **Cap it.** Always 4–9 projects on the home page; the archive is one
   link away. Nobody shows everything.
2. **Every project carries a label:** discipline, client, year or a hook.
   Never a bare image.
3. **State range as its own section** (Layer, Collins): what you do,
   separate from what you made.
4. **A name index is cheap:** every project in a few lines (Collins,
   Morrama, Emil).
5. **Experiments get their own door** (Rauno).

Hiring advice (ACM Interactions, Nov–Dec 2025, and repeated recruiter
advice): junior portfolios look alike; show one piece taken end to end;
case studies without outcomes are a dealbreaker; name your role; 2–4
strong case studies up front.

## Decisions so far (Dec 2026)

- Featured cards stay for video projects; photo projects are shown other
  ways (no photo variant of the card). Video-only leaves Gizmophone and
  Busk Radio (mauve's card video is portrait, so it doesn't fit the card).
- One shelf, for Recent — not a shelf per field (too much).
- Named index belongs on All work: adapt the existing List view
  (discipline, year, outcome, hover preview), not the home page.
- Capability rows: concept liked, but must be expressive, not a table.
- Home is a combination: featured cards + Recent shelf + one or two more.
- Cut: In the making strip; Outcomes strip (too braggy / software-company).
- Kept: Recent (practical); Fields (was "What I do", then "Disciplines":
  typographic, breaks up the page), trimmed to the field names + its
  projects, with no layout movement. Each field name links to All work
  filtered to it (`/projects?d=…`).
- Chosen order (Dec 16): featured cards (video only, stacked) → Recent
  (4 newest, tall cropped covers on project colour) → Fields → collage.
  IC Hack 26 left the featured cards (selected: false).
- All work (Dec 16): left-aligned controls; Field filter on both views;
  List runs newest first with a Details on/off line (discipline + year);
  Gallery keeps the manifest order. No sort control.
- Cursor (Dec 16): a dot trailing the native cursor inside the hero and
  WORK only; over images it opens a label in the Project's colour, after
  a hover-intent delay. Collage photos open their Project only once the
  label is up.

## Structural ideas (home page)

- **Variation in the featured cards.** One card format for every cover
  undersells photo projects. Match the format to the media: keep the
  current card for video covers; give photo projects a different layout
  (e.g. a larger still, a pair or strip of photos, an image-led split).
  Varying the rhythm also makes the three read as different kinds of work.
- **A. Capability rows** (Layer model; first pick). Keep the featured
  cards; turn the Experience skills strip into ~4 rows (Physical +
  electronics, Interaction, Digital + service, Brand), each naming its
  projects as links. Claims point at proof; the page barely grows.
- **B. Discipline shelf / shelves** (Pentagram, scaled down). Noah likes
  a shelf for range. Either replace the three cards with 3–4 shelves of
  2–3 projects, or add one shelf (e.g. "More in …" or one per field) under
  the featured cards. Shows range most directly; watch the page length.
- **C. Named index** (Collins / Morrama). One line per project under the
  collage: name, discipline, year; hover shows its photo. About one screen
  for all eight.
- **D. Hook + discipline on each card** (Koto / Pentagram). Small; pairs
  with any of the above.

A and C don't conflict; D fits either; the card variation applies
whichever structure wins.

## Detail ideas (every project surface)

Ranked by impact for effort:

1. **Discipline everywhere a project appears.** Fill `tags`; print a small
   line on the home cards, gallery captions and list rows (Gizmophone:
   interaction + electronics; Busk Radio: service + app; IC Hack 26: brand
   identity). Needed by A–D anyway.
2. **Discipline filter on All work** (Pentagram / Collins). The Gallery /
   List ChoiceGroup was built to take filters; capability rows or the
   skills strip could link into it.
3. **One outcome line per project,** on the card and in the meta: e.g.
   Thermes won Maison Voyage's first hackathon; IC Hack's brand served
   900+ attendees. Say plainly when something didn't ship.
4. **Specific roles.** Replace "Solo" / "Co-Creator" with what was done,
   e.g. "CAD, PCB and firmware; team of 3" (Pentagram / Collins credits).
5. **Show the making on hardware projects** (Gizmophone, Bietub,
   Thermes): CAD, schematics, prototypes, one trade-off (Lanpdt: brief →
   constraints → decisions → shipped or not). The pdf block exists; the
   model3d block exists but is unused and unstyled.
6. **A small Lab section** of short clips (button system, page transition,
   worn-text filter): the site as evidence of craft (Rauno's Craft door).
7. **Collage labels:** photos stay non-links; a hover / tap label with
   project and discipline.

## Suggested order

Tags + outcome lines first (cheap, and every structure needs them), then
mock the structure in the lab: capability rows (A), a shelf (B), and the
video / photo card variation side by side.

## Sources

pentagram.com, wearecollins.com, koto.com, mapprojectoffice.com,
layerdesign.com, morrama.com, rauno.me, emilkowal.ski (home pages read
Dec 2026); pentagram.com/work/twelvelabs/story and /work/zoo/story
(credits panel); lanpdt.com/portfolio; design1st.com/portfolio;
builtin.com/hardware/hardware-engineering-portfolio;
interactions.acm.org Nov–Dec 2025 (junior UX portfolios);
adplist.org portfolio roundup.
