---
name: latex-diagrams
description: Draw, redraw, debug or improve editable LaTeX figures with TikZ, CircuitikZ and PGFPlots. Use for electrical schematics, equivalent circuits, phasor diagrams, control systems, timing diagrams, waveforms, plots and general technical illustrations in notes, reports or standalone TeX.
---

# LaTeX diagrams

Start with the relationship the reader should be able to verify. Extract the relevant equation, connections, event times or geometric constraints before choosing positions. When redrawing a scan, trace faint crossings and signs separately. Flag an ambiguity that changes the answer. Keep symbolic values when data is missing.

Inspect the host preamble and one adjacent figure. Match notation, symbol family, fonts, widths and polarity conventions. For a new figure, use a compact standalone document with a small border. For an insertion, reuse the host packages, scope styles locally and provide any missing preamble lines once. Keep the source editable.

## Choose the construction

Read the matching example relative to this file if available. The guidance below also works without the bundled files.

### Electrical circuits — assets/circuit.tex

- Write a short net list first, e.g. R from in to tap, C from tap to return, output across C. Place shared rails and name taps before drawing branches. Use CircuitikZ components with enough lead length for the longest label. European resistors are a good default for these notes.
- Route wires orthogonally. Mark real branches with filled dots and exposed ports with open circles. Avoid four-way crossings. Where wires must cross without joining, reroute or show a clear jump. Keep floating returns distinct from ground.
- Check the rendered diode bar, transistor terminals, source polarity, winding dots and current arrows against the operating case. For passive sign convention, positive current enters the marked positive terminal. Trace each net again from the rendered figure, including the return. For switching circuits, check each stated conduction path.

### Phasors and vectors — assets/phasor.tex

- State the reference, time convention, current direction and RMS or peak basis when relevant. With exp(+jωt), positive angles turn counterclockwise. If V is horizontal and I lags by φ, I lies at −φ and jXI at 90°−φ. With I as reference, rotate the entire construction consistently.
- Derive the governing sum before drawing. For a synchronous generator supplying outward current, E = V + Ra I + jXs I. With motor current entering, E = V − Ra I − jXs I. Use the problem's assumptions for neglected drops.
- Define a displacement once. In TikZ, use (angle:length) for a ray and ++(angle:length) for a translated step. Name each tip and draw the resultant from the origin to the final tip. Use equal x and y scales. Give unlike units separate scales or indicate direction only.
- Compute the resultant independently from rectangular components and atan2. Compare its quadrant, magnitude and angle with the drawing. Draw angle arcs about the actual shared vertex, between the intended rays. Distinguish power factor angle from load angle. Label an intentionally exaggerated construction as schematic.

### Control blocks and general figures — assets/feedback.tex

- Arrange the forward path first with named nodes and the positioning library. Connect boundaries using anchors. Use |- and -| for elbows and calc for projections. Give feedback paths their own lanes. Mark takeoffs and put each sign beside its incoming arrow. Recover the equation from the finished loop, e.g. E = R − HY implies Y/R = G/(1+GH).
- For geometry, derive shared intersections, normals and projections from the defining points. For flowcharts, label decisions at the split and route loops outside the main flow. For pin diagrams, group related pins while preserving pin numbers, active-low marks and bus direction.

### Waveforms and plots

- Make one ordered list of breakpoints and reuse it across aligned panels. Draw transitions with horizontal and vertical segments. Break curves at discontinuities. Mark switching instants with light dashed guides. Check levels immediately before and after each event, continuity of stored-energy variables under finite excitation, and periodic endpoints.
- Prefer PGFPlots for measured or analytic data. Label units, domains and meaningful ticks. Convert radian arguments for degree-based PGF trig functions, e.g. sin(deg(x)). Check a zero, an extremum and the axis scale.

## Layout and final check

Use dark navy for the main structure, deep green or red for selected quantities and fine dashed guides for construction. Preserve meaning in grayscale with labels and line styles. Place labels in free space beside their own marks. Stagger crowded labels or move a branch before shrinking type. Fit the actual column width, including labels.

Compile with the project's engine when available. For trusted standalone examples on a POSIX system, run `sh scripts/preview.sh assets/phasor.tex` from the skill folder, substituting the desired path. It uses Tectonic or pdfLaTeX and prints a temporary directory containing the PDF, log and PNG previews when pdftoppm is available.

Open the render at reading size. Check clipped tips, touching labels, ambiguous crossings, missing glyphs and margins. Compare the result with the original equation or source, fix defects and render again. For embedded figures also check the surrounding page. Return the requested source or edited document and any requested preview. Distinguish compilation, visual inspection and technical checks. Say which checks were unavailable.
