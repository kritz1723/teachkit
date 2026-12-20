# TeachKit requirements (v0.1, approved)

TeachKit is a browser-based teaching toolkit for a physics and maths teacher.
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

## Later modules (designed for, not built in v1)
- Circuit simulator: solves voltages and currents live, animated current, sliders for R and V.
- Graphing, equation solver, quiz or slides.

## Non-functional
- Plain HTML, CSS, JavaScript (ES modules). No build step.
- Modular: small core plus one folder per module.
- Saved notes carry a format version so old notes keep opening.
- Public repo, MIT licence.
