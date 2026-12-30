# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

- **Side look**: every button is now in one bar down the left, two to a row (tabs, Insert, board buttons, tools, undo, pages, zoom). Menus and options open right beside it. On phones the layout is as before.
- "New page" has its own picture, so it is not mistaken for zoom in.

- Fixed: small hooks flicked out at the pen tip while writing. The browser's guess at where the pen goes next is no longer drawn.
- **Steadier pen**: curves come out round instead of cornered, small shakes are taken out, and the line does not move when the pen is lifted.
- **Bottom look**: every button is now in one bar at the bottom (tabs, board buttons, tools, undo, pages, zoom), with the same coloured pictures as the side look. On phones the board buttons stay at the top.
- The Board menu and "From a book" buttons have their own pictures.

- Fixed: on Windows a right click opened the browser's menu on top of the tool wheel.
- The paint bucket is the same picture in both looks.

- **Six more shapes**: rounded box, hexagon, cylinder lying down, document, cloud, person.
- **Words inside shapes**: double tap a closed shape, or press Type inside. The words shrink to fit.
- **Arrow dots** beside a picked shape or sticky note: tap for a copy joined by an arrow, drag to another shape to join them. The arrows stay attached.
- **Name on sticky notes**, off unless you turn it on for a note.
- In the bottom look on a phone, the shapes box closes once a shape is picked.

- **Tables**, in Shapes and in Insert. Pick a size, tap a cell to type, Tab goes to the next cell. Tabs beside the rows and columns insert, colour or delete them; + adds one at the end; drag a line to resize. Pens write on top of a table.

- **A second look for the board**: tools along the bottom with a tray of pens above them. The new button beside Settings (top right) switches between the two looks; the choice is kept in this browser. The side toolbar is unchanged.
- **Marker, Brush and Hand** tools. In the side look they are under More.
- **Any colour**: the rainbow swatch, for pens, shapes, text and things already drawn.
- Fixed: the highlighter looked thin until the pen was lifted.

- **Greek letters** (Insert > Write and measure): all 24, small and capital, with how to say each one, its common uses and a small picture. Put one card, a single letter or the whole chart on the board. "Cover the names" makes the chart a quiz.

- Six **dark colours** (navy, maroon, dark green, brown, dark purple, dark grey) wherever a colour is picked: pen, shapes, text, fill, sticky notes, connectors, stamps, covers and inserted parts. Writing on a dark sticky note turns white.

- Chemistry: 17 **ready apparatus set-ups** with labels, such as distillation, titration, collecting gases and electrolysis. Each is made of ordinary parts in one group, so pieces can be refilled, ungrouped and moved, or drawn step by step. Nine new parts, including a distilling flask, fractionating column and gas jar.
- Board: **Cover the words** puts a cover on every label of the selected diagram, for a quick quiz.
- Board: a selected group shows one frame instead of one round every piece.

- Chemistry: **Dot and cross diagram**, one step at a time, for 20 substances: sharing electrons, giving them away, and the coordinate bond in ammonium.
- Chemistry: **Molecules in 3D**: 19 molecules you turn by dragging, with shape, bond angle and lone pairs, as balls and sticks or wedges and dashes. "Ask the class" hides the shape until you press the button.
- Chemistry: 17 **numericals** with new numbers each time, from moles and limiting reagent to pH, Gibbs energy, rates, the Nernst equation and electrolysis.

- Chemistry: **Structure from a name**: type butan-2-ol, cis-but-2-ene, ethyl ethanoate or aspirin and get the structure, with its name below (covered if you like).
- Molecules can be shown as lines only (skeletal) or as groups (CH₃, CH₂, OH), as well as letters and balls.
- Fixed in Chemistry: atoms can carry a charge, so ammonium is no longer marked wrong (ammonium, hydronium, hydroxide, nitrate, carbonate, sulfate and ethanoate ions are ready-made). Ammonia is written NH₃, not H₃N. Cyclohexane and cyclopentane show all their hydrogens in the formula, evenly spaced.
- Home: **Back up all boards** and **Restore a backup**. One file holds your boards, classes, question bank, lesson plans and bundles, so they can move to another device or web address. Restoring never replaces a newer board. Books and student names are not in the file.
- Inside: the site copy is now made by `scripts/build-site.sh`, for GitHub Pages and for Cloudflare Pages. With `OFFLINE_DAYS` set, the offline copy stops opening after that many days without reaching the site. The Windows installer is offered only on the GitHub Pages address, which is the one it opens.

- Maths: **Fraction bars** (compare, same value, add, take away, multiply and divide, with pieces you can tap) and thirteen sets of **Worked steps** with new numbers each time: equations, pairs of equations, quadratics three ways, HCF and LCM, progressions, compound interest, distance and mid-point, surds, mean from a table, tangents and areas. For an equation or the quadratic formula you can type your own.

- Maths: **Unit circle** (drag the point or press play: sin, cos and tan as lengths, exact values, radians, signs in each quadrant and the graph beside it) and **Heights and distances** (five kinds of question, drawn to scale and worked one line at a time).
- Inside: the shared simulation helpers moved from the Physics folder to `js/modules/sims/`, so every subject can use them.

- Maths: **Points on a graph** (type or tap points, join them, make a shape, or draw the line of best fit) and **Table of values** (each y stays hidden until you tap it, its point appears on the graph, and the curve is drawn when the table is full). Both can also be added to any graph from its settings.

- Physics practicals: four more, 14 in all. **Friction and load** and **Cooling curve** (Class 11), **Half deflection** of a galvanometer with its figure of merit, and **Concave mirror** (Class 12). Each has readings, a table, a graph and the result with its error.

- Physics, Class 11 units: **Combining errors** (add, take away, multiply, divide or a power, with bars that show the worst case), **Significant figures** (tap a number to see which figures count, then rounded) and **Does the formula balance?** (twelve formulas, right and wrong, checked by dimensions one term at a time).
- Physics, Class 12: **Combine resistors or capacitors** (series, parallel and mixed, joined one step at a time, then the voltage and current or charge of each part) and **Glass slab and apparent depth** (side shift of a ray, and a coin that looks raised).

- Physics: numericals for the four chapters that had none: **Error in a density** (Class 11, units), **A short bar magnet**, **An electromagnetic wave**, **Doping silicon** and **A diode with a resistor** (Class 12). New numbers each time, worked step by step.
- Physics: clearer wording on cooling and flow in a pipe, "Self-inductance of a solenoid" is named as such, and the AC generator derivation is also listed under Alternating current.

- **Kirchhoff's rules on your own circuit** (Class 12, current electricity). Draw a circuit with parts and wires, press **Kirchhoff** beside Simulate, and a sheet beside it marks the junctions, currents and loops and writes one equation at a time, then the currents. Tap a current's arrow to turn it round and see the minus sign. Works with cells, batteries, resistors, bulbs, ammeters and closed switches, up to eight currents.
- New sample circuit: Two batteries, three resistors.

- Physics: **Free-body diagram** (Class 11, laws of motion). Pick a situation (slope, rope, two strings, lift, wall, or your own forces), tap the forces that act, then show components and the net force. Each situation has one wrong force that says why it does not belong.
- Physics: **Centre of mass** (drag two to four weights; hide the answer and let the class guess) and **Moment of inertia** (five shapes, the axis through the centre, along a diameter, or moved aside; the same torque turns each one).

- Physics has one card for each topic: See it, Draw it, Do the practical, Derive it, Solve one. 172 tools become 71 cards, still by class and chapter, in Insert and on Home. Search also knows other words for a topic, such as Stokes, Atwood or moment of inertia.

- Tool kits: the first time you open ChalkLab it asks which tool kits you teach with. Change them any time from Home, My tool kits.
- Starting a board asks which kits it uses, with your usual ones already chosen. Tick "stop asking" to always use your usual set. A new lesson in a class keeps the kits of the lesson before it.
- Insert and More say which kits are on the open board, with Change beside them. What is already drawn always stays.
- Physics is streamlined: one row in Insert and More, then Class 11 or 12, then the chapter, with simulations and drawings first and long lists folded. Insert opens where you last were and shows the tools you used last.
- Search finds a chapter by its name, and tools in kits that are not on this board: tap one to add its kit and use it.
- Pressing a simulation's own buttons (Next step, Take reading, Play) no longer leaves its settings covering it. Tap beside the buttons to bring them back.
- Fixed: the stretched wire question no longer hangs more than the wire could hold; the tip for "Numbers only" on labelled pictures.
- docs/TOOL-KITS.md: what each subject could get next, for the owner to choose from.

### 3D shapes, and options that get out of the way
- **3D shapes in Shapes**: cube or box, cylinder, cone, sphere, half sphere, cone with its top cut off, pyramid,
  triangular pyramid, triangular prism. Edges behind are dashed (or hidden); filled ones are shaded.
- The options box closes as soon as you start using the tool, on every screen. Press the tool to open it again.
- What you picked keeps its options until you move it; they come back when you let go. A simulation that is
  running shows without its blue frame and options; its settings stay open.
- For developers: shape field `back`, type hook `inUse`, geometry in `js/modules/whiteboard/solids.js`.

- On a phone, the Select options close once you choose box or loop, so they do not cover the board.

### More tools, pins and new tool pictures
- **More (three dots) at the end of the toolbar**: every tool and everything in Insert in one searchable list. Tap
  to use it; tap its pin to keep it on the toolbar, and move pinned tools up or down. Kept in this browser.
  "Back to the usual toolbar" undoes it. A tool in use that is not pinned shows on the toolbar while you use it.
- Connector, laser pointer, circuit parts and wire now start in More. Their keys (C, K, Q, W) still work.
- **New coloured pictures for the tools**: a pen and a highlighter that show their colour, a pink eraser, a tipping
  paint can, a yellow note, a bulb for circuits. Drawn for ChalkLab.

### Options beside the tool, part eraser, more shapes
- **Options sit right beside what they belong to**: in a box next to the button of the tool in use (press the
  button again to put it away; on a small screen it closes when you start drawing), and next to the thing you
  picked. They fade while the pen is down.
- **Eraser: Rub out part / Whole stroke.** "Rub out part" takes only what you pass over: ink and lines are
  divided, shapes, fills, text, stamps and diagram parts lose just that piece. Paint under ink stays when you rub
  out the ink. One undo per rub. Pictures, simulations, graphs and circuits are not rubbed out in part.
- New shapes: cylinder, triangle, diamond, parallelogram, star. **Fill** for closed shapes: outline only, light or
  solid, before drawing or afterwards.
- **Colour and thickness can be changed after drawing**: pick the thing with Select (or tap a shape with the
  Shapes tool). For text the same dots set the letter size.
- **Tap a picture, simulation, graph or diagram with the pen** and it is picked, with its settings open. Dragging
  still draws on it, and dots made while writing stay dots.
- For developers: `cut` (optional, older boards unchanged), and the type hooks `cuttable`, `tapPick`, `weight`.

### Added: bundles for a coming class
- Home and Insert have My bundles: pick simulations, practicals, derivations, tools, ready-made lesson pages and pages of your own board, put them in order, and give each its minutes and a private note.
- A bundle has a name, class and day. The next class comes first on Home.
- "Make the lesson board" makes one page for each thing; notes and minutes go into Teacher notes. Two tools can share a page. Or keep the bundle beside your open board and press things as you teach.
- Bundles stay in this browser.

### Fixed
- "New class…" in the class menus (Home, Board menu, Lesson from book marks) did not ask for a name and used a strange one. It asks now.

### Added: Physics tools by chapter
- Insert and Home list Physics by chapter, Class 11 and 12: simulations, practicals, derivations, numericals and drawings together, each with a small label saying which it is.
- Pick a chapter and it stays picked until you change it. Search still looks everywhere.

### Changed: slower drawing
- "Draw it step by step" starts at half speed, with 0.25× and 0.1× below that. Use − and + in the bar. It remembers the speed you choose.
- Large drawings are no longer squeezed into half a minute.
- "Replay this page" has 0.25× and 0.5× too.

### Added: draw it step by step
- Any diagram, graph, circuit, picture or simulation can draw itself on the board line by line, with its labels, to show how it is made. A simulation starts running once it is drawn.
- Select it and press "Draw it step by step", or tick "Draw it line by line as it goes on the board" in Insert. Insert, In class has the same for the whole page.
- Next step draws one part and waits. You can write beside the drawing while it waits.

### Added: virtual practicals
- Ten CBSE experiments. Class 11: vernier callipers, screw gauge, pendulum, spring, resonance tube. Class 12: Ohm's law, metre bridge, lens, prism, diode curves.
- Set the apparatus, take a reading, and the table and graph fill in. Result gives the answer with its error and how far it is from the real value.
- New set changes the hidden value and the small errors. Fill table takes a whole set for you. "Hide worked-out columns" leaves those for the class.
- They are in Insert, Practicals, and in the lesson of their chapter.

### Added: derivations and numericals that change
- 42 derivations for Class 11 and 12 Physics. Each has a diagram and shows one line at a time with its reason. Hide any line with the eye beside it, or turn on "Ask the class before each step".
- 32 numericals. New numbers gives the same problem with other values, with the full working one step at a time.
- Both are in Insert, and in the lesson of their chapter. The full stop key shows the next step.

### Added: handwriting to neat text
- Select your writing (or a photo of it) and turn it into typed text and proper equations. You check and correct each line first; one undo brings the writing back. Uses your own Claude key, with the same monthly limit as Read drawing; most readings cost a cent or a few.

### Added: pens and tools for live classes
- **Favourite pens**: up to four, one tap or keys 1 to 4. The star keeps the pen you are using.
- **Tool wheel** at the pointer: right mouse button, Q, or the pen's side button (Settings).
- **Magic ink**: writing that fades a few seconds after you stop. Never saved.
- **Zoom to an area**: drag a box, press again to go back.
- **Student view**: a second window with only the board, to share in a call. Teachers see through covers, students do not.
- **Teacher notes** for each page; never in the student view, PDFs or student copies.
- **Copy for students**: one file with every page that opens on any phone or computer.

### Added: everyday board handling
- **Copy, cut, paste, duplicate** anything on the board, also to another page or another board. Words copied from elsewhere paste as text.
- **Pages at a glance**: tap the page number. Drag to reorder; duplicate, delete, add.
- **Lock** a diagram or book page in place and write over it; **group** things so they move as one.
- **Pick with a loop**: draw round some handwriting to pick it up.
- **Arrange**: to the front or back, line up, equal gaps.
- **Green board and blackboard**, for a page, the whole board, or every new board. Inks change so they stay readable; PDFs still print on white.

### Added: Google sign-in is on
- Home now offers **Sign in with Google**. A signed-in teacher's boards are saved to a "Whiteboards" folder in their own Google Drive and open on their other devices. ChalkLab sees only files it made. Signing in is optional.

### Added: load CBSE Physics questions in one tap
- Question bank > **Load CBSE Physics**: multiple choice or problems, for Class 11 or 12. Loading twice adds nothing twice.

### Added: spotlight, replay and lesson summary
- **Spotlight** (Insert, In class): darkens the board except for one lit area. Write inside it as usual, drag in the dark to move it. Round or wide, bigger or smaller, Esc turns it off. A tap in the dark never opens a cover.
- **Replay this page** (Insert, In class): the page is drawn again in the order things were added, handwriting stroke by stroke. Pause, slider, 1× to 8×. Works on boards made before this version. Things that were rubbed out are not shown.
- **Lesson summary** (Insert, or the Board menu): what we covered, key points, formulas, homework and next time, collected from the board's own text. Handwritten pages go in as pictures. Tick what you want, then put it on the board, save a PDF or copy it as text. Made on the device, without AI.
- "Fit to screen" leaves a little more room under the colour bar; messages show above the bars.

### Added: CBSE Physics question banks
- `docs/question-banks/`: 112 multiple-choice questions and 84 numerical problems for Class 11 and 12, to open from the Question bank, and an index of where NCERT exercises start.

### Changed: NCERT chapters go on the board, not to a link
- Book button, "This lesson": the chapter that fits the board shows as **page pictures**. Tap one or more and press "Put on the board" (one goes on this page, several become new board pages, one undo), or clip part of a page. Textbook and Exemplar.
- A chapter not on the device yet: "Get this chapter" loads it straight from NCERT if its site allows; if not, download it once and add the file. After that it opens from the device, offline too.
- **Zip files** can be added as they are (the whole NCERT book comes as two), here and in Material.
- NCERT files are recognised by name and listed by chapter ("Thermodynamics (NCERT, Class 11)") instead of "keph204". Books already in the library are renamed too, unless the PDF had its own title.
- "Choose pages" for any kept book shows its pages as pictures as well.
- Fixed: a whole page on the board had its page number twice in the caption.

### Added: all of Class 12 Physics
- Ready-made lessons for the other eleven Class 12 chapters: Moving Charges and Magnetism, Magnetism and Matter, Electromagnetic Induction, Alternating Current, Electromagnetic Waves, Ray Optics, Wave Optics, Dual Nature, Atoms, Nuclei and Semiconductor Electronics. All 28 chapters of Class 11 and 12 now have a lesson.
- 24 new simulations. Magnets, induction and AC: field of a loop, parallel wires, motor, galvanometer to meter, magnetic materials, magnet and coil, rod on rails, AC generator, LCR and resonance, transformer. Light: electromagnetic wave, spectrum, refraction and optical fibre, prism, microscope and telescope, Huygens wavefronts, slits and fringes. Atoms and solids: photoelectric effect, alpha scattering, Bohr atom and spectrum, binding energy with fission and fusion, energy bands and doping, p-n junction, rectifier.

### Added: rest of Class 11 Physics, and Class 12 chapters 1 to 3
- Ready-made lessons for **Kinetic Theory, Oscillations and Waves** (all 14 Class 11 chapters are now there), and for Class 12 **Electric Charges and Fields, Electrostatic Potential and Capacitance, Current Electricity**.
- 14 new simulations. Gases, oscillations and waves: gas in a box, reference circle, standing waves, beats (with sound), pulses on a rope. Charge and current: Coulomb's law, dipole in a field, Gauss's law, potential map, capacitor, drift of electrons, V–I curves, cell and internal resistance, Wheatstone bridge.

### Added: Class 11 Physics, chapters 5 to 10
- Ready-made lessons for **Work, Energy and Power; System of Particles and Rotational Motion; Gravitation; Mechanical Properties of Solids; Mechanical Properties of Fluids; Thermal Properties of Matter**.
- 16 new simulations. Energy, rotation and gravity: energy on a track, vertical circle, rolling race, balance a beam, spinning with arms in and out, orbits, g above and below the ground. Solids, fluids and heat: stretch a wire, pressure in a liquid, hydraulic lift, flow in a pipe, falling in thick oil, capillary rise, ice to steam, cooling, light from a hot body.

### Added: CBSE Physics lessons, chapter by chapter
- Ready-made Class 11 lessons on Home for **Units and Measurements, Motion in a Straight Line, Motion in a Plane, and Laws of Motion**: goals, simulations, a worked example, questions with covered answers and a summary.
- New simulations under Insert > Measuring, motion and forces: **vernier callipers and screw gauge, motion graphs, vectors, friction on a slope, car on a bend**.
- Book button > This lesson: **NCERT textbook and Exemplar links**, set to the chapter you are teaching. They open in a new tab.

### Changed: thermodynamics lesson
- Carnot's corners are now 1, 2, 3 and 4 as in NCERT, and the stages a to d.
- New pages: temperature and the zeroth law, the second law and irreversible processes, and a summary. 11 pages in all.

### Fixed: book names
- A PDF whose built-in title is a file path or source file name (as in NCERT chapters) now shows its own file name in Material. Books already added are corrected.

### Added: CBSE Physics links
- `docs/CBSE-PHYSICS.md`: chapter-wise links to official Class 11 and 12 NCERT and CBSE material.

### Added: material for each lesson
- Book button > **This lesson**: keep chapters, sections, pages and worksheets with a board, then read them or put their pages on the board in one tap.
- Add files right there, without going to the Material tab. **Photos and pictures** can now be added as well as PDFs; photos chosen together become one document.
- Section opens at the part of the book that fits the page you are teaching.

### Added: thermodynamics for Class 11
- Four simulations under Insert > Heat and engines: **internal energy**, **work done by a gas**, **isothermal and adiabatic**, and **Carnot's engine** with its four stages, forwards or backwards.
- **Ready-made lessons** on Home, starting with "Thermodynamics, Class 11": 8 pages with simulations, equations and covered answers.

### Added: Windows installer
- **ChalkLab-Setup.exe** adds ChalkLab to the Start menu and desktop. It uses the Chrome or Edge already on the PC, so saved boards are still there. Linked from Home on Windows.

### Fixed: erasing on very full pages
- Erasing no longer slows down when a page has thousands of strokes.

### Changed: the tools are easier to find
- **Home** has "Tools for your lesson": every tool by subject, with a line saying what it does. Tap one and it opens on your board.
- **Insert** has a search box and one button per subject. On a phone the button now shows its name.

### Added: history and geography kit, languages kit
- **Timeline**: type one event on each line, starting with the date (1066, 44 BC, 1939-45 or 15 August 1947). Events or dates can be hidden until tapped.
- **Map** of the world, a continent or one country: tap for the name and capital, show all names, colour countries in, print it blank, or play "find the country". Works offline.
- **Sentence diagram**: tap a word and choose its kind and its part of the sentence. The answers can be hidden until tapped.
- **Vocabulary cards** to flip and shuffle, for any subject.
- Both kits can be switched off in Settings.

### Added: biology kit
- Labelled **animal cell**, **plant cell**, **heart**, **flower** and **plant**. Tap a label to read what the part does.
- Labels can be shown, hidden until you tap them, printed as numbers with blank lines, or left out. The full stop key shows the next one.
- **Punnett square** for one or two genes, with chances and ratios worked out. The offspring can be hidden until you tap.
- Biology can be switched off in Settings, like the other kits.

### Added: more maths tools
- **Triangle** with corners you drag: angles and sides, medians, heights, and the outer and inner circles.
- **Compass construction** in steps: perpendicular bisector, bisecting an angle, perpendicular from a point, 60°, parallel line.
- **Circle theorems**: five theorems, with points you drag round the circle.
- **Chart of your data**: type the data for a bar, pie, line, dot plot, histogram, box plot or scatter graph, with averages and best fit worked out.
- **Chance experiment**: coins, dice and a spinner, 1 to 1,000 times, against what is expected.

### Added: more physics simulations
- **Collision** of two trolleys: masses, velocities, bounciness, with momentum and energy before and after.
- **Circular motion**: force to the centre, period, and a "Cut the string" button.
- **Electric field** of up to three charges you can drag, with a measuring point.
- **Magnetic field** of a magnet, one or two wires, or a coil, with a compass to drag.
- **Charge in a magnetic field**: radius and time for one circle, for a proton, an alpha particle or your own.

### Added: question bank, exit quiz and lesson plans
- **Question bank** (Insert > In class): type questions with choices and answers, or select a problem on the board and press **Save as a question**; covers, pictures and circuits stay with it. Topics, three levels, search, and a file to move the bank to another device. Kept in this browser only.
- **Exit quiz**: tick questions or let ChalkLab pick the ones not used for longest. They go on a new page with each answer under a cover, or one question per page. One undo takes it away.
- **Lesson plans** on Home: full lesson, worked example, new word, compare, start a new topic, notes page. **Save as a lesson plan** in the Board menu adds your own.

### Added: chemistry structures and simulations
- **Draw a molecule**: drag from an atom to add another, drag onto an atom to join, tap a bond for single, double or triple. An atom with too many bonds gets a red ring and a message. Fill in or take away hydrogens with one tap; show it as letters or as balls and sticks; the formula and molar mass are in the panel. 12 ready-made molecules and rings.
- **Solid, liquid, gas**: particles with a temperature slider.
- **Titration**: run in the base by the mL or 0.1 mL, or play it; pH curve, three indicators, strong and weak acids and bases.
- **Atom and ion model** for the first 20 elements.
### Fixed
- Panels no longer scroll sideways when a menu has long names.
### Docs
- README, ideas list, handoff and architecture brought up to date.

### Added: chemistry kit, everyday tools
- **Periodic table**: all 118 elements with mass, group, state and electron arrangement; highlight a family; put an element's tile on the board.
- **Balance an equation**: type `C3H8 + O2 -> CO2 + H2O`, charges and states included. It can go on the board unbalanced with the answer under a cover. If it cannot be balanced it says why.
- **Molar mass**, worked out line by line.
- **Lab equipment**: 18 pieces, from beaker to delivery tube; choose how full and which liquid.
- The kit can be switched off in Settings, like Circuits.

### Added: physics simulations
- **Insert > Physics simulations**: projectile, lens and mirror rays, pendulum, mass on a spring, waves (one, or two adding together, standing waves). Each sits on the board with play, pause and reset, and sliders when it is selected.
- Drag the launch arrow, the object in front of a lens, the pendulum or the mass directly, with any tool. Play works while the pen is chosen.
- Ideal textbook physics: no air resistance or friction. A large pendulum swing uses the exact period and says how far the formula is off.
- Time is never saved: simulations start from the beginning when a board opens.

### Added: graphs of equations
- **Insert > Graph of an equation**: type `y = x² − 3`, `y = a sin(bx)`, `x = 2` or `x² + y² = 25`; up to six on one graph, each in its own colour. Letters such as a and b become sliders and the curve moves as you drag.
- Roots and crossing points are marked with their coordinates. A point can be dragged along a curve with any tool.
- Move and resize it, write over it; making it wider shows more of the graph. Angles in radians or degrees. A slider drag is one undo step.
- New **controls window** for the selected graph (js/core/inspector.js), also for the coming simulations.

### Added: timer, name picker, teams
- **Insert > Timer**: countdown (1, 2, 5, 10 or any number of minutes) or stopwatch in a small window you can drag; sound at the end is off to start with.
- **Insert > Pick a name**: a list of names for each class; picks at random with no repeats until everyone has had a turn; tap a name to mark someone absent today.
- **Insert > Teams, scores**: splits who is here evenly and keeps score.
- Names stay in this browser: never in boards, PDFs or Drive. Renaming or deleting a class does the same to its list.
- The Insert panel has buttons to jump to each group.

### Added: reveal mode
- **Insert > Cover to reveal**: drag a box over an answer, a step or part of a clip to hide it; or select things and press **Cover this**. Tap a cover with the pen to open it, tap its small tab to close it, or press **Reveal next** (full stop key) to open them in the order they were made. **Cover all again** gets the board ready for the next class.
- Covers start closed every time a board opens; opening one is not an undo step. You can write on an open cover.
- **Save as PDF** can keep answers covered (students) or show them (answer copy).

- **Google sign-in and Drive** (ready, but hidden until the site's Google client ID is added; see README): sign in on Home and your boards are saved to your own Drive by themselves and open on your other devices. Each teacher sees only their own boards in a shared browser. A board changed on two devices is never overwritten without asking (keep one, or both); deleting a board moves its Drive copy to the Drive bin. ChalkLab sees only files it made, and the sign-in is never stored.

- **Read a drawn circuit** (circuit tools, Insert, or select a drawing): Claude turns a hand-drawn or photographed circuit into real parts and wires, using your own API key. The result is shown next to the drawing with every part, value and join open to correction; accepting it is one undo step. Parts can also be listed by hand, with no key and no cost.
- **Cost control for reading**: the price before each reading, this month's total, a monthly limit ($2 to start), and a choice of three models. "Compare all" reads with each; the app then keeps count of how often each model was right first time, judged by what you accepted. The key stays in the browser and is sent only to Claude.

- **Ruler, protractor and compass** (Insert > Measure): move, turn, put away. Ink beside a ruler edge runs straight; the compass draws arcs and circles. They are helpers, never saved or printed.
- **Clean shapes**: hold the pen still at the end of a rough line, circle or box and it becomes a clean one (Settings: when I hold still, always, never).
- **Stamps**: tick, cross, star, question, numbers that count up, and more.
- **Diagram parts**, as two subject kits: physics (force arrow, block, slope, spring, pulley, pendulum, lenses, mirrors, prism, rays) and maths (number line, triangles, angle, circle, solids). Stretch, turn, recolour; double tap to label.

- **Save as PDF** (Board menu): the whole board or one page on A4 or Letter; long pages run over several sheets without cutting through writing. **Student handout**: heading with class and date, a name line, white paper, optional ruled lines for notes.
- **Find a board** on Home by name, class, subject, tag, or words written on it (typed text, notes, equations).
- **Subject and tags** for each board, in the Board menu.

- **Equations** (Insert > Equation): type LaTeX or press buttons (fraction, root, Greek, matrix, chemistry), see it as you type, put it on the board; double tap to edit. MathJax 3.2.2 vendored; works offline.
- **Pictures** (Insert > Picture, paste, or drop a file on the board): large photos are made smaller, ink draws over them, the eraser leaves them alone.
- **Resize and turn**: selected things have corner handles, side handles for boxes and sticky notes, and a round handle to turn. Works on several things together, one undo step.
- Insert button in the top bar; other modules can add to it. Messages now show at the bottom on wide screens, clear of the tabs.
### Added
- **Classes and lessons**: on Home, make classes (e.g. "Grade 10 Physics"); each shows its lessons in order (Lesson 1, 2, 3…) with New lesson, Rename and Delete class. Every board card has a class menu (move it) and a Copy button (e.g. reuse last year's lesson). The Board menu has a Class field. Boards keep an optional `class` field; older boards have none and load as before.
- **Lesson from book marks**: tick saved marks from any of your books, name the lesson and pick its class; ChalkLab makes the board, one problem or diagram per page (or all on one page), each linking back to its book page. On Home (in a class) and in Material.
- **From a book, on the board**: a book button in the board's top bar. Choose a book, then a page number (with preview), a section from its contents (its pages become new board pages), or saved marks, and put them on the board without leaving it. "Clip part of it" opens that page in Material ready to clip.
- `docs/IDEAS.md`: every idea so far and its status.
- **Paint fill** (bucket tool, key B): tap inside a closed area to fill it with colour. Works on hand-drawn outlines (small gaps are bridged), parts of a divided shape, rectangles and ellipses (the box itself is filled and moves with it). Fills sit under the ink; tap a fill again to recolour it. The eraser removes a fill only when it touches nothing else, so rubbing out ink on a fill keeps the fill. New `fill` object type (outlines in board units, even-odd).
- **Graph axes** in Shapes: drag a box to draw x and y axes with arrowheads and x, y, O labels, as an L (origin bottom left) or crossing (four quadrants).
- **Bend lines like Paint**: with Curved chosen, draw a straight line, then click or drag where it should bend. Any selected line or arrow now has handles: drag an end to move it, or the middle to bend it (drag back onto the line to straighten).
- **Subject kits** (Settings > Subject kits): each teacher chooses which subject tools appear on the board. Circuits is the first kit (on by default). Turning it off hides the circuit part and wire tools, their keys (Q, W), circuit samples and circuit settings; circuit parts already on a board stay and still draw. Modules declare kits with `app.registerKit()` and tag tools, samples and settings with `kit`.
- **Update ChalkLab**: the app checks every 30 minutes (and when it comes back online) whether a newer build is live. If so, an **Update** button appears in the top bar; it saves the board, fetches the new version and reloads. It never reloads by itself, so a lesson is never cut short. **Check for updates** in Settings and on Home checks now. Boards, books and settings are kept.
- **Feedback from inside the app**: a Feedback button in the tab bar (and on Home and in Settings) opens a short form: idea, problem, something new, works well. The app version, build, commit, build time, screen and browser are attached automatically (shown before sending). It goes to a small relay (Google Apps Script, `tools/feedback-relay/`, owner sets it up once) that files a GitHub issue, so no account is needed; until then the form opens a ready-filled GitHub issue. Written offline, it waits and sends later. A GitHub Action saves every feedback issue as a file in `feedback/` in the repo.
- **Version and build details**: ChalkLab 0.9.0; the deploy stamps the build number, commit and build time (`js/build.js`), shown on Home and in Settings.
- **More arrow options** (Shapes > Arrow): head at the end, the start or both ends; filled, open, or in the middle of the line (for current direction and ray diagrams); solid, dashed or dotted (lines and boxes too); and **curved** lines and arrows that follow the bend you draw. Older boards look the same.
- **Clips from books** (M4): in a book press **Clip**, drag a box round a diagram or problem, name it, then **Put on board** or **Save mark**. On the board the clip sits under your ink so you can write on it; select it to make it larger or smaller, or press the book button to jump back to that page with the box outlined. **Marks** lists saved boxes per book to reuse in any lesson. **Whole page to board** puts a full page on the board. Clip pictures are kept inside the board, so saved files carry them.
- **Material library** (M3): add PDF books (button or drop), or link a folder of PDFs on the PC (Chrome/Edge; read in place, nothing copied, Refresh picks up new files). Covers, page counts, find a book. Reader: smooth scrolling pages drawn only near the screen, contents from the book's outline, search inside the book with highlighted results, zoom (buttons, Ctrl+wheel, + / −, Fit), page box, arrow keys, and it reopens each book where you left off. Books stay on this device; works offline once opened. pdf.js 6.5.438 vendored.
- **Home** (M1.5): ChalkLab now opens on Home: continue the last board, new board, open a file, recent boards with preview pictures (delete from this device), samples, module tiles, Meet tip, install. "Open ChalkLab on: Home / Last board" setting. Every tab has its own address (`#home`, `#board`, `#material`); app shortcuts for each.
- **ChalkLab logo** (owner's design) for the app icons, favicon, tab bar and Home.
- **Install ChalkLab** as an app (M2): Install button in the tab bar and Board menu (Chrome/Edge on Windows, Android; Safari Add to Home Screen). Own window, Start menu and desktop icon, app shortcuts to Board and Material, works offline (service worker, network first so updates arrive straight away), asks the browser to keep saved boards. New ChalkLab icon.
- **ChalkLab** (formerly TeachKit): one app with tabs at the top left, **Board** (Module 1) and **Material** (books; the library arrives in M3). Modules can extend the board, add a tab, or answer links from other modules. `#material` in the address opens that tab. Saved boards, settings and files carry over unchanged; new files are named `*.chalklab.json`.
- Board menu > Recent boards: every board saved in this browser, newest first; tap to reopen (opening a sample or a new board no longer looks like it wiped the last one).
### Changed
- **Clearer selection**: each selected item gets a blue tint, a solid outline and corner marks; several selected get a dashed box round them with "N selected".
- **Ideal meters by default**: the ammeter is a perfect short (reads the exact current, no voltage across it) and the voltmeter takes no current. To show real meter effects, give one an internal resistance in Edit values (e.g. a 10k voltmeter loading a divider); leave it empty for ideal. Existing boards' meters become ideal.
- ChalkLab is for teachers of any subject, not only physics and maths: Home, app description and docs say so (subject kits such as circuits are add-ons).
- Where wires overlap (one runs back over another), the current arrows show the net flow on that stretch: none for an out-and-back stub, one direction everywhere else.
- Simulation shows one direction only: the arrow next to Simulate is now a fixed key ("Current flows + to −"), not a switch that flipped the arrows. Showing electron flow (− to +) instead is a choice under Settings > Simulation arrows show.
### Fixed
- Install help: clearer steps for Chrome on Android, Samsung Internet, iPhone, and links opened inside another app (Gmail, WhatsApp…), which cannot install; says what to do if ChalkLab is already installed.
- The tool options bar (circuit parts, pen colours) no longer hides under the tab bar on a PC screen; it now sits just below it.
- Deploy: shell quoting in the service worker file-list step (`$#` was expanded by bash), which stopped the M2 deploy before publishing.
- Deploys tag every module and stylesheet link with the commit, so a phone that cached files for a few minutes never mixes old and new code after an update.
- Board and Settings panels no longer run off the bottom of short screens.

### Added
- Sample circuits (Board menu > Sample circuits, or a link ending in `?sample=bulb`, `battery`, `series` or `parallel`): ready to simulate, opened as a new board fitted to the screen with the wire tool selected. Your previous board stays saved.
- Circuit simulation proof of concept: "Simulate" (in the circuit tools) solves the circuit live (DC, with cells, batteries, switches, bulbs, resistors, meters, diodes, and AC in slow motion). Tap a switch to flip it, bulbs glow by power, ammeters and voltmeters read, and short or broken circuits are reported. Esc or Stop ends it.
- Current direction: moving arrows on every wire show which way current flows, sized by speed for more current, including wires that split and rejoin at junctions. A button on the simulation bar switches between conventional current (+ to −, orange) and electron flow (− to +, blue); the choice is remembered.
- Setting: resistor symbol as a box (UK) or zigzag (US).

### Added
- Build step 6: circuit kit. Twelve symbols (cell, battery, switch, filament bulb, resistor, capacitor, inductor, diode, ammeter, voltmeter, AC supply, ground) placed on the grid with the parts tool (Q, R rotates before placing).
- Wires (W) drag between part ends and stay attached when parts move; dropping a wire on another wire adds a junction (dot shown where three or more wires meet); joining at a loose wire end works too.
- Double tap a part to edit its label and values ("4.7k", "220n", "1.5"); rotate (R) and flip (F) selected parts.
- "Check circuit" reports parts, connection points and anything not connected (netlist).
- Format v1 frozen, with a fixture holding every object type.
### Changed
- Taps pick parts before wires and connectors when they overlap.

### Added
- Build step 5: sticky notes (N; tap to add and type, five colours, ink stays on top) and connectors (C; drag between notes or boxes). Connectors stay attached when things move, always use the facing sides, and are removed with the note they point to (undo brings both back).
- Attachment points (ports) on notes, rectangles and ellipses; shown while using the connector tool.

### Added
- Build step 4: select and move (tap, Shift+tap, drag a box; recolour; Delete; double tap to edit), shapes (line, arrow, rectangle, ellipse; Shift keeps them straight), text (tap to type, tap again to edit), laser pointer (K), Save page as image (PNG).
- New toolbar layout: tools on the left, options for the active tool at the top (bottom on phones), board actions top right, undo/redo with pages and zoom bottom right.
### Changed
- The eraser removes ink, shapes and text only, so it can't wipe out circuits or sticky notes by accident.
- Rectangle/ellipse line width is stored as `sw` (their `w`/`h` are the size).

### Added
- Autosave (build step 3): boards save automatically to IndexedDB in the browser (works offline) and reopen on load; save indicator in the bottom bar; Ctrl+S saves immediately.
- Board menu: rename, Save to file (`.teachkit.json`), Open file, New board.
- Format loader with `migrate()` (fills missing fields, refuses newer versions with a clear message, per-type migrate hooks) and a v1 fixture with tests.

### Fixed
- Board showing as solid black on some Windows/Android GPUs: the low-latency (desynchronized) ink canvas is now off by default and available as an experimental setting.

### Added
- Core (build step 1): board format v1 scene, serialisable commands with exact undo/redo,
  per-page pan/zoom viewport, layered canvases (bg, objects, live desynchronized, overlay),
  stylus-first input policy (pointer capture, coalesced + predicted events, palm rejection,
  pen eraser end and side button, two-finger pan/zoom), module registry for types and tools.
- Whiteboard (build step 2): pressure-sensitive pen with smoothing and RDP simplification,
  highlighter (drawn under ink), stroke eraser, undo/redo, pages, plain/grid/graph/lined backgrounds,
  clean mode (H), zoom controls.
- Settings panel (stored per device): pen pressure, smoothing, side button, finger drawing,
  live input readout and Windows Ink tip for pen tablets.
- Phone and tablet layout; finger drawing until a pen is used.
- Unit tests for history and geometry (`npm test`).
- GitHub Actions workflow that runs the tests and deploys to GitHub Pages.
- Requirements, architecture (advisor-reviewed) and handoff docs.
- README, MIT licence, CLAUDE.md for Claude Code.
