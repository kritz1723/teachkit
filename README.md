# ChalkLab

*(formerly TeachKit)*

A teaching app for any subject (it started with physics and maths, hence the circuit kit), built for teaching online by sharing a browser tab in Google Meet, with a stylus.

> **Status:** in use at https://kritz1723.github.io/teachkit/. What is live and what is left: [docs/IDEAS.md](docs/IDEAS.md).

**What is in the Insert button on the board** (also on Home, under "Tools for your lesson")

| Group | What it does |
|---|---|
| Flowcharts | Double tap a shape to type inside it. With one picked, tap a blue dot for a copy joined by an arrow, or drag the dot to another shape |
| Tables | Shapes or Insert, then pick a size. Tap a cell to type, Tab for the next one; the tabs beside rows and columns add, colour or remove them |
| Two looks | Tools down the side, or every button in one bar along the bottom with a pen tray. The button beside Settings switches |
| Add, Measure | Equations, pictures, stamps, Greek letters; ruler, protractor, compass |
| In class | Hide answers and reveal them one by one, timer, name picker, teams, question bank, exit quiz |
| Graph | Plot equations, with sliders for letters such as *a* and *b* |
| Physics, maths and lab diagrams | Ready-drawn parts; glassware has a liquid level and colour |
| Maths tools | Points and tables of values on a graph, unit circle, heights and distances, fraction bars, worked steps, triangles, compass constructions, circle theorems, charts of your data, chance experiments |
| Physics, chapter by chapter | Vernier and screw gauge, motion graphs, vectors, friction, bends, energy on a track, vertical circle, rolling, balance, spinning, orbits, g, stretching a wire, pressure, lift, pipe flow, falling in oil, capillaries, ice to steam, cooling, light from a hot body, gas in a box, reference circle, standing waves, beats, pulses, Coulomb, dipole, Gauss, potential map, capacitor, drift, V–I curves, internal resistance, Wheatstone bridge, field of a loop, parallel wires, motor, meters, magnetic materials, magnet and coil, rod on rails, AC generator, LCR and resonance, transformer, electromagnetic wave, spectrum, refraction and fibre, prism, microscope and telescope, Huygens, slits, photoelectric effect, alpha scattering, Bohr atom, binding energy with fission and fusion, energy bands, p-n junction, rectifier |
| Physics simulations | Projectile, lenses and mirrors, pendulum, spring, waves, collisions, circular motion, electric and magnetic fields |
| Heat and engines | Internal energy, work done by a gas, isothermal and adiabatic, Carnot's engine |
| Biology | Cells, heart, flower and plant with labels to hide and reveal; Punnett squares |
| Chemistry | Periodic table, balancing equations, molar mass, drawing molecules and ions, organic structures from their names, 17 ready apparatus set-ups with labels |
| Draw it step by step | Any diagram, graph, circuit or simulation draws itself line by line, with Next step; a simulation then starts |
| Bundles | Pick tools, ready-made pages and your own pages for a coming class, with order, minutes and private notes; make the lesson board in one press |
| Physics practicals | 14 CBSE experiments with readings, a table, a graph and the result with its error |
| Physics derivations | 42 board-exam derivations, one line at a time beside a diagram, with the reason for each step |
| Physics numericals | 32 problems with new numbers each time, and the full working |
| Chemistry simulations | Solid, liquid and gas; titration; atoms and ions; dot and cross diagrams; molecules in 3D; 17 numericals with new numbers each time |
| History and geography | Timelines from your dates; maps with capitals, colouring in and a quiz |
| Languages | Sentence diagrams, vocabulary cards |

Each subject is a kit: switch off what you don't teach in Settings.

**One app, many modules.** Tabs along the top left: **Board** (Module 1) and **Material** (your PDF books: add them or link a PC folder, read, search, contents; they never leave the device). Circuits plug into the Board. See [ARCHITECTURE](docs/ARCHITECTURE.md#chalklab-shell-and-modules).

**Module 1: Board.** Infinite canvas, pressure-sensitive pen, highlighter, eraser, undo/redo, pages, autosave, circuit symbols, equations, notes and Google Drive saving (see [build order](docs/ARCHITECTURE.md#build-order)).

## Feedback

Use the **Feedback** button in the app. Each message becomes a GitHub issue labelled `feedback` and is archived in [`feedback/`](feedback/). To let people send feedback without a GitHub account, set up the relay once: [`tools/feedback-relay/README.md`](tools/feedback-relay/README.md).

## Install on Windows (or a phone)

**With a file (Windows):** download [ChalkLab-Setup.exe](https://github.com/kritz1723/teachkit/releases/latest/download/ChalkLab-Setup.exe) and open it. It adds ChalkLab to the Start menu and desktop, using the Chrome or Edge already on the PC. The file is not signed with a paid certificate, so Windows may warn you: choose **More info**, then **Run anyway**. How it is built and tested: `installer/`.

**From the website**, with no file:

1. Open https://kritz1723.github.io/teachkit/ in **Chrome** or **Edge**.
2. Click **Install** in the tab bar at the top left (or Board menu > **Install ChalkLab on this device**).
   Chrome also shows an install icon at the right end of the address bar.
3. ChalkLab opens in its own window, with a Start menu entry and a desktop icon. Right-click the taskbar icon to pin it.

It works offline and updates itself: when online it always loads the newest version.
To share it in Google Meet, choose **Share screen > A window > ChalkLab** (or keep using it in a Chrome tab and share the tab).
On Android use Chrome's menu > *Install app*; on iPhone/iPad use Safari's Share > *Add to Home Screen*.
To uninstall: in the ChalkLab window, open the ⋯ menu > *Uninstall ChalkLab*. Boards stay saved in the browser.

## Run it

ChalkLab is plain HTML, CSS and JavaScript with no build step. Because it uses ES modules, open it through a local web server rather than by double-clicking the file:

```bash
git clone https://github.com/kritz1723/teachkit
cd teachkit
python3 -m http.server 8000
# open http://localhost:8000 in Chrome
```

Run the tests with `npm test` (Node 22+).

## Deploy (GitHub Pages via GitHub Actions)

Every push to `main` runs the tests and deploys the site with `.github/workflows/pages.yml`.
One-time setup: in the repo, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
The site is then at `https://kritz1723.github.io/teachkit/`, which also works on a phone for testing.

### Cloudflare Pages (a site limited to approved teachers)

1. In Cloudflare, make a Pages project from this repo. Build command `bash scripts/build-site.sh`, output folder `_site`, environment variable `OFFLINE_DAYS` = `14`.
2. Add the custom domain to the project.
3. In Zero Trust > Access, allow only the approved email addresses, on the custom domain **and** on the project's `pages.dev` address (and its previews). Without both, the app stays open to anyone with the other link.
4. Add the new address to **Authorised JavaScript origins** in the Google client (see Google Drive above).
5. Boards do not follow a change of address: use **Back up all boards** on the old one and **Restore a backup** on the new one.

## Pen tablets (Wacom, XP-Pen, Huion) on Windows

Chrome only gets pen pressure when **Windows Ink** is on in the tablet driver (Wacom: Tablet Properties → Mapping → Use Windows Ink).
Open **Settings** (gear) in ChalkLab: the readout shows whether your pen is seen as a pen, with pressure, or as a mouse.

## Saving

Boards save automatically in your browser (IndexedDB), also offline, and reopen when you come back.
They are kept per browser and device: to move a board, use **Board → Save to file** and **Open file** on the other device.
Teachers who sign in with Google (on Home, optional) also get their boards on their other devices.

### Google Drive (one-time setup by the site's owner, done for the live site)

The code is in place but stays hidden until the site has a Google **client ID**. It is free and takes about ten minutes.
Google renames these pages now and then; the steps stay the same.

1. Open https://console.cloud.google.com, sign in, and make a project (top bar, **New project**), for example "ChalkLab".
2. **APIs & Services → Library**: find **Google Drive API** and press **Enable**.
3. **Google Auth Platform** (or "OAuth consent screen") → **Get started**: app name "ChalkLab", your email as support and contact, audience **External**.
4. **Data access → Add or remove scopes**: tick `.../auth/drive.file` ("only the specific files you use with this app"). Nothing else.
5. **Audience → Publish app**. This scope is one Google calls non-sensitive. If you leave the app in Testing, only people you add under **Test users** can sign in.
6. **Clients → Create client**: type **Web application**. Under **Authorised JavaScript origins** add `https://kritz1723.github.io` (no path, no slash at the end), and `http://localhost:8000` for local tests. No redirect address is needed.
7. Copy the **client ID** (it ends in `.apps.googleusercontent.com`) into `js/modules/drive/config.js`. It is public by design. Never put the **client secret** anywhere in this repo; ChalkLab does not use it.

## Teaching in Google Meet

1. Open ChalkLab in its own Chrome tab.
2. In Meet, choose **Present → A tab** and pick the ChalkLab tab.
3. Press **H** to hide the toolbar for a clean view.

## Tool kits

ChalkLab asks which tool kits you teach with the first time you open it, and which ones a new board uses. Change your usual set from Home, **My tool kits**, and the open board's from **Insert**, Change. Turning a kit off hides its tools only: what is on a board stays. Search in Insert or More also finds tools of kits that are off, and adds the kit when you tap one.

## Controls

**Toolbar:** press a tool to open its options beside it. **More** (three dots) finds any tool; pin the ones you want to keep on the toolbar. The eraser has two ways: *Rub out part* and *Whole stroke*. Pick anything with Select to change its colour, thickness or fill.

| Action | Stylus / mouse | Key |
|---|---|---|
| Select and move | tap, drag a box, drag to move, double tap to edit | V |
| Pen | draw | P |
| Highlighter | draw | L |
| Eraser (ink, shapes, text) | pen's eraser end or side button (setting) | E |
| Shapes (Shift keeps them straight) | drag | S |
| Text | tap, type, tap away | T |
| Sticky note | tap, type | N |
| Connector | drag from one note or box to another | C |
| Circuit parts (R rotates) | tap to place | Q |
| Wire | drag between part ends | W |
| Rotate / flip selected parts | | R / F |
| Open a sample circuit | Board menu > Sample circuits, or add `?sample=bulb` (or `battery`, `series`, `parallel`) to the address | |
| Simulate a circuit (tap a switch to flip it; arrow button: current or electron flow) | Simulate in the circuit tools | Esc stops |
| Kirchhoff's rules on your circuit (currents, loops and equations, step by step) | Kirchhoff in the circuit tools, or Insert, Physics | . shows the next step |
| Laser pointer | move | K |
| Copy, cut, paste, duplicate (also to another page or board) | Select tool, then the buttons | Ctrl+C, X, V, D |
| Lock in place / unlock | Select tool, padlock | Ctrl+L |
| Group / ungroup | Select tool, Group | Ctrl+G / Ctrl+Shift+G |
| Pick by drawing a loop | Select tool, loop button | |
| All pages: reorder, duplicate, delete | tap the page number | |
| Favourite pens (the star keeps the pen you hold) | first dots in the pen's options | 1 to 4 |
| Tool wheel | right mouse button, or the pen's side button if chosen in Settings | Q |
| Magic ink (fades by itself) | laser tool, second button | |
| Zoom to an area, and back | magnifier next to the zoom | Z, Esc |
| Student view, teacher notes, copy for students | Insert, In class | |
| Handwriting to neat text (needs your Claude key) | Select tool, then Turn into neat text | |
| Delete selection | | Delete |
| Select all | | Ctrl+A |
| Pan | two fingers, hold Space and drag, middle mouse, or scroll wheel | Space |
| Zoom | pinch, or Ctrl + scroll | Ctrl +/- , 0 to reset |
| Undo / redo | | Ctrl+Z / Ctrl+Y |
| Next / previous page (next on the last page adds one) | | PageDown / PageUp |
| Board colour (white, green, black) and lines | grid button | |
| Save now (also saves automatically) | | Ctrl+S |
| Hide toolbar | | H |

## Project docs

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture and build order](docs/ARCHITECTURE.md)
- [Changelog](CHANGELOG.md)

## Licence

MIT. See [LICENSE](LICENSE).
