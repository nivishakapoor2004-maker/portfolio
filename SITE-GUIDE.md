# Site guide — what each element is and how to change it

## Folders
- `index.html` — all content. Open it to read or edit any text.
- `styles/` — `style.css`, `style-2.css` (original), `refine.css` (crisp edges, readability), `creative.css` (the playful layer: explorer, flip photos, icons, shelf, turntable).
- `scripts/` — `creative.js` (tabs, flips, counters, covers, turntable), `enhance.js` (vinyl player), others open pop-ups and the contact form.
- `assets/images/` — pictures. `assets/documents/` — resume PDF. `assets/books/` — optional book covers (see below).

## Page order
Home → About → Work → Projects → Skills → *personal divider* → Snapshots page 1 → Poems → Snapshots page 2 → Sketches → Snapshots page 3 → Books → Songs → Contact

## Page elements
| Element | What it does | Where |
|---|---|---|
| Header menu | 9 links; the taped label follows where you are. | top |
| Hero stickers | Three floating sticker notes around the photo. | `#home` |
| Ticker | Scrolling keyword ribbon (pauses on touch). | under hero |
| Snapshot album | Three scrapbook pages: a film strip (Big days), overlapping polaroids (After hours) and a clothesline (Slow days). Hover a photo (tap on a phone) to read the caption on the back. Edit captions in the `<b>` inside each `.back`, and page titles in `.spread-info`. | About |
| Experience explorer | Three ticket tabs (Ogilvy, Kati Patang, JMC Study Hub). Arrow keys work. | `#work` |
| Brand stickers | Tap a brand to read the work areas for that Ogilvy account. | Ogilvy tab |
| Stat badge | Circular counter (7 brands / 12 roles / 200+ blogs) that counts up. | each tab |
| Role stickers | Kati Patang responsibilities with icons. | Kati Patang tab |
| Project cards | Case-study cards that open pop-ups with slides. | `#projects` |
| Skill cards | Icon badge + chips for each skill group. | `#skills` |
| Achievement medals | One medal per achievement; includes the marketing book presentation. | `#skills` |
| Poem / sketch notes | Sticky notes that open the piece. | Creative corner |
| Bookshelf | Covers on a shelf. Tap a book to open its pop-up: cover, genre, year and a short spoiler-free summary. Edit the text in the `book-0` … `book-6` pop-ups in `index.html`. | `#books` |
| Vinyl stage | Big vinyl in the centre, always spinning, with four song tags around it. Hover a tag (tap on a phone) to play it on the page; tap again to pause. | `#songs` |
| Personal divider | The “Now, the personal side ♡” band: everything above is professional, everything below is personal. | between Skills and Snapshots |
| Contact form | Opens the visitor's email app with the message filled in. | `#contact` |

## Book covers
Your seven covers are already in `assets/books/`. To swap one, replace that file (keep the name). The shelf looks for each cover in this order: (1) your own file in `assets/books/`, (2) the Open Library cover for that book's ISBN, (3) a designed cover. To use your own, save the image with exactly these names:
`the-silent-patient.jpg`, `the-psychology-of-money.jpg`, `a-good-girl-s-guide-to-murder.jpg`, `pride-and-prejudice.jpg`, `the-invisible-man.jpg`, `a-little-life.jpg`, `the-subtle-art-of-not-giving-a-f-ck.jpg`
To change an edition, edit `data-isbn` on that book in `index.html`.

## Songs play on the page (no YouTube, no files)
Hovering a song (tapping on a phone) plays a ~30-second preview right on the page. The page looks each song up by its title and artist in Apple's free public iTunes preview service, so nothing needs to be uploaded. Visitors are never sent to another site.
- If a song shows "Preview unavailable", the service had no exact match for that title + artist (or the visitor is offline). You can add your own file by setting `data-audio="assets/audio/your-clip.mp3"` on that song's `<button class="song">` in `index.html`, or `data-yt="VIDEO_ID"` for an embedded YouTube player (needs the site hosted online).
- To play only part of a clip, add `data-start="5" data-end="25"` (seconds).
- On phones, tap a song to play it (the tag says "Tap to play"). The first tap also "unlocks" sound for iPhone/Safari, which only allows audio right after a tap.
- Browsers allow sound only after the visitor has clicked once on the page; until then the tag shows "Click to play".
- Song names and artists come from the visible text on each tag, so edit them there.

## Add a work photo
Copy the picture into `assets/images/` and add `<figure class="polaroid dialogphoto xp-photo"><img alt="…" src="assets/images/your-photo.jpg"/></figure>` inside a tab's `.xp-side`.
