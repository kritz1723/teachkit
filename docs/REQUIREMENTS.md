# ChalkLab requirements (v0.2, approved)

> **v0.2 amendment (approved by the owner, 2026-12-20):** the app is now called **ChalkLab** (formerly TeachKit).
> It is one app hosting several modules, with tabs: **Board** (Module 1, the whiteboard) and **Material** (books).
> Circuits are a module that plugs into the Board. It must install on Windows (first as an app installed from the
> website in Chrome or Edge; a Windows installer file later if wanted). See "Material" and "Install" below.

ChalkLab is a browser-based teaching toolkit for teachers of any subject. It started with a physics and maths teacher, so subject kits (circuits first) plug in as modules; the board, books and saving work for everyone. (Owner, 2026-12-21: not limited to physics and maths.)
It is used mainly in Google Meet by sharing a browser tab, and it is stylus-first.
The whiteboard is module 1. Later modules reuse the same board format, notes library and Drive connection.

## Module 1: Whiteboard

### Stylus first
- Palm rejection, pen pressure, barrel button or eraser end to erase.
- Smooth, low-latency ink.
- Optional snap: rough line, circle or rectangle becomes a clean shape.

### Classic Zoom tools
Pen, highlighter, text, shapes (line, arrow, rectangle, ellipse), stamps, laser pointer, eraser,
colour and width, undo and redo, clear, save as image.

### Canvas
- Infinite canvas with zoom and pan. Next and previous page.
- Backgrounds: plain, grid, graph paper, lined.
- Sticky notes and connectors that stay attached when moved.
- Insert image and annotate over it.
- Clean mode with the toolbar hidden (for screen sharing).

### Physics and maths kit
- Circuit symbols: resistor, capacitor, inductor, cell, battery, switch, bulb, ammeter, voltmeter,
  diode, ground, AC source. Grid snap. Wires attach to terminals. Editable values (for example R = 10 ohm).
- Diagram parts: vectors and force arrows, lens and mirror parts, axes and number lines.
- Measuring tools: ruler, protractor, compass.
- Equations typed as LaTeX and rendered; handwritten derivations kept as ink.

### Notes
- A board is saved as a note: title, subject, tags.
- Notes library with search.
- Export PDF, PNG, JSON. Optional student handout export (no toolbar or pointer marks).

### Storage and Drive
- Autosave locally (works offline).
- Save and open notes in a "Whiteboards" Drive folder. Sign in with Google, `drive.file` scope only.
- JSON export remains as a fallback.

## Material module (books)
- A Material tab where the teacher adds books and resources: PDFs from a books folder on the PC, or imported into the app (phones too). Both are supported.
- Read, search text, jump to the book's chapters and sections.
- Mark a diagram, problem or section (a named box on a page).
- Insert a mark or page into the board as a clip that can be written on; the clip links back to its book, page and box.
- A book page can become the background of a board page.
- Books stay on the device and are never uploaded or committed.

## Install
- Installable on Windows from the website (Chrome/Edge), with its own window, Start menu entry, offline use and automatic updates.
- A Windows installer file (.msi/.exe, unsigned unless a certificate is bought) is optional, later.

## Hand-drawn recognition (built)
- Convert a selected hand-drawn circuit into parts and wires, with a preview to correct before accepting (one undo step).
- Uses the teacher's own Claude API key stored on the device. The app shows cost per conversion and monthly totals,
  supports a monthly budget, and compares models: all three can read the same drawing, and the app counts how often each was right.
- Accuracy on real drawings has not been measured yet; it needs the owner's key.

## Later modules (designed for, not built in v1)
- Circuit simulator: solves voltages and currents live, animated current, sliders for R and V.
- Graphing, equation solver, quiz or slides.

## Non-functional
- Plain HTML, CSS, JavaScript (ES modules). No build step.
- Modular: small core plus one folder per module.
- Saved notes carry a format version so old notes keep opening.
- Public repo, MIT licence.
