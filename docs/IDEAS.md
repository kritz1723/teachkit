# Ideas and their status

Everything the owner has asked for, newest last. Kept up to date with each change.
Status: **Live** (on the website) · **Waiting on owner** · **Backlog** (agreed, not started) · **Idea** (offered, not agreed).

## Live
| Idea | Notes |
|---|---|
| Board for a pen tablet (pen, highlighter, eraser, shapes, text, sticky notes, connectors, laser, pages, undo) | M1. Pressure, palm policy, low-latency option |
| Saves by itself, recent boards, save/open file, PNG | Fixed early "black background" and "not saving" |
| Works on a phone for testing | Phone layouts checked with every change |
| Circuit parts and wires, Simulate (bulb glows, switch on/off) | Plus Check circuit, sample circuits |
| Current direction arrows | One direction only; net flow where wires overlap; electron flow is a setting |
| Ideal ammeter and voltmeter, optional internal resistance | |
| Name **ChalkLab** and the owner's logo | |
| Home page | Continue, new board, samples, modules |
| Install as an app (website install) | Install help for Android, iPhone, in-app browsers |
| Material tab: PDF books, reader, contents, search | M3. Books stay on the device |
| Clips and marks from books onto the board; jump back to the page | M4 |
| Board and Circuits as separate modules; **Tool kits** (first called Subject kits) | Circuits on/off |
| For teachers of any subject | Wording across the app |
| More arrows: heads either end, open/mid heads, dashed/dotted | |
| Curved lines, Paint style (draw, then click to bend); bend handle | |
| Graph axes shape (L or crossing) | |
| Paint fill (bucket) | |
| Clear selection highlight | |
| Greek letters: all 24 with names, uses and pictures; one card, one letter or the whole chart; quiz with covers | Built 2026-12-30 from a picture the owner shared |
| Every button on the same side, in both looks; steadier pen | Built 2026-12-30. On phones the board buttons stay at the top: there is no room for all of them below |
| Second look: tools along the bottom, pen tray, marker, brush, hand, any colour; a button switches looks | Built 2026-12-30 from pictures the owner shared. From the same pictures: tables and flowchart shapes, below |
| Flowchart shapes, words inside shapes, arrow dots that join or copy, name on sticky notes | Built 2026-12-30 |
| Tables: type in cells, add or remove rows and columns, colours | Built 2026-12-30 |
| Feedback button in the app, saved in Git | Works through GitHub; "no account" relay is in the backlog |
| Version, build and build time shown and sent with feedback | |
| Update software button | Never reloads by itself |
| Classes and lessons on Home | Lesson numbers, copy, move, rename, delete |
| Lesson from book marks | One problem per page |
| From a book, on the board: page, section or marks | Book button in the top bar |
| Material kept with a lesson; photos as material | Book button > This lesson |
| Equations (LaTeX with buttons and preview) and pictures | Step 7. Paste or drop pictures; resize and turn anything |
| Save as PDF, student handouts | Step 8 |
| Find a board by name, subject, tag or words on it | Step 8 |
| Ruler, protractor, compass; hold still for a clean shape; stamps | Step 10 |
| Physics and maths diagram parts, as subject kits | Step 10 |
| Read a hand-drawn circuit into parts and wires | R1 to R3. With the teacher's own Claude key, monthly limit, model comparison; or list the parts by hand for free. Accuracy on real drawings not measured yet |
| Reveal mode: cover an answer, show it when ready | Covers can be left on or off in PDFs |
| Timer, name picker, teams | Names stay in the browser, never in boards or Drive |
| Graph plotter with sliders | y = , x = , inequalities and curves such as circles |
| Physics simulations | Projectile, lenses and mirrors, pendulum, spring, waves |
| Chemistry kit: everyday tools | Periodic table, balancing, molar mass, 18 pieces of lab equipment |
| Chemistry kit: structures and simulations | Molecules (flat, not 3D), atoms and ions, solid/liquid/gas, titration |
| Question bank, exit quiz, lesson plans | Six ready-made plans, or save a board as your own. All stay in the browser |
| More physics | Collisions, circular motion, electric and magnetic fields, charge in a magnetic field |
| More maths | Triangle, compass constructions, circle theorems, charts of typed data, chance experiments |
| Biology kit | Cells, heart, flower and plant with labels to hide and reveal; Punnett squares |
| History and geography kit | Timeline from typed dates; maps with names to hide, colouring in, and a find-the-country quiz |
| Tools by subject on Home; search in Insert | Each tool says what it does |
| Windows installer (M5) | `ChalkLab-Setup.exe` on the Releases page, linked from Home on Windows. Not signed, so Windows warns the first time |
| Smooth erasing on very full pages | Tested with 5,000 strokes on one page |
| Thermodynamics for Class 11 (CBSE) | Four simulations and a ready-made 8-page lesson, internal energy to Carnot's engine |
| Languages kit | Sentence diagrams and vocabulary cards. The teacher marks the words; nothing is guessed |
| Spotlight, replay of a page, lesson summary | Insert, In class. Replay goes by the order things were added; the summary is made on the device, no AI |
| Copy and paste, page overview, lock, group, loop select, front and back, line up, green and black boards | On the board; keys in the README |
| Favourite pens, tool wheel, magic ink, zoom to an area | Pen options, right button or Q, laser tool, magnifier by the zoom |
| Student view, teacher notes, copy for students | Insert, In class |
| Bundles for a coming class; Physics by chapter | Home, and Insert, My bundles. Kept in this browser |
| Draw it step by step | Select something, or tick it in Insert; whole page: Insert, In class |
| Virtual practicals | Insert, Practicals; also in each chapter's lesson |
| Step-by-step derivations | Insert, Derivations; also in each chapter's lesson |
| Numericals that change | Insert, Numericals that change; also in each chapter's lesson |
| Handwriting to neat text and equations | Select the writing, wavy-line button; uses your own Claude key |

## Waiting on owner
| Idea | Needs |
|---|---|
| Google sign-in, boards saved per teacher in their own Google Drive | Switched on. Needs a first try with a real account |
| How well circuit reading works on real drawings | A Claude API key, and a few dollars at most |

## Backlog
| Idea | Notes |
|---|---|
| Feedback without a GitHub account | Owner deploys the relay script (`tools/feedback-relay/README.md`) and sends its URL |
| 3D cells to turn: plant, animal, neuron, blood, yeast, bacterial cell and a virus. Labels follow the parts; tap one to read about it; hide labels and "find the nucleus" for quizzes | Planned 2026-12-29 from a video the owner shared. Modelled by us in code, nothing copied or embedded. Plant and animal cells first, tried on a tablet and phone before the rest. Ask before starting |
| 3D human body that comes apart: bones and organs spread out in rows; tap one to see it glow in its place | Planned 2026-12-29, after the cells. **Owner to choose:** a simplified body made by us, or free anatomy models (closer to the video, larger download, makers credited; licences and sizes not checked yet) |
| **Explain this page**: open a page in Material, Claude plans 4 to 8 short steps, and the board plays them one at a time (diagram drawn line by line, a simulation with the page's numbers, a graph, worked equations) | Planned 2026-12-29 from a video the owner shared. Physics pages first. Needs the teacher's own Claude key; show a cost estimate before each run; the page is sent only on tapping; the teacher sees and edits the plan before the class does. Voice and a video file later. Ask before starting |
| ChalkLab login (email and password): each teacher's boards, bundles, questions and lesson plans on any device | Owner put it in the backlog on 2026-12-26. Plan in HANDOFF, "Backlog". Nothing created yet |

## Ideas (offered, not agreed)
| Idea | Notes |
|---|---|
| Live session: students watch the board on their own screens | Big; best after Google sign-in |
| Lesson recording | |
| Stickers | |
| Class progress | |
| Claude help with text (questions, simpler wording) | Would use the teacher's own key |
