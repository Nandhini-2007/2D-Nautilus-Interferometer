# Nautilus Interferometer

An atmospheric 2D underwater fantasy puzzle game built with HTML5 Canvas, Vanilla JavaScript, CSS3, and the Web Audio API.

## Overview

Deep inside an uncharted abyssal trench lies an ancient underwater civilization powered by **chamber-ballast interferometer** machines. Unstable magical energy ripples surge through narrow oceanic channels toward delicate containment chambers.

As the operator of the Nautilus Interferometer, you must align dual wave-splitter nodes to generate **destructive interference** and cancel incoming ripples before they reach the danger zone—while strategically switching the chamber between **High-Friction** and **Zero-Friction** states and surviving crushing abyssal pressure gradients.

- **Genre:** Fantasy Puzzle / 2D Puzzle Adventure
- **Platform:** Desktop Web Browser
- **Difficulty:** Medium

## Gameplay Objective

Coordinate the two wave-splitter nodes of the chamber-ballast interferometer to cancel destructive magical ripples inside narrow channels, manage chamber friction states for precision or speed, avoid moving crushing depth gradients in the deeper trench, and power up the ancient exit portal to escape each chamber.

## Core Mechanics

- **Chamber-Ballast Interferometer:** An interactive two-node machine whose splitter positions alter wave phase and amplitude alignment.
- **Destructive Ripple System:** Animated magical waves travel along narrow channels. Correct alignment cancels ripples through destructive interference, advancing portal charge; uncancelled ripples deal damage when they hit the danger zone.
- **Room Friction System:** Switch between **High-Friction Mode** (slower, high-precision control with deep blue effects) and **Zero-Friction Mode** (fast, sliding movement with glowing cyan effects) using `SPACE`.
- **Crushing Depth Gradients (Level 2):** Moving purple-and-red pressure zones sweep across the chamber, forcing careful timing and spatial awareness while solving wave puzzles.

## Controls

| Input | Action |
| :--- | :--- |
| `A` / `Left Arrow` | Shift first wave-splitter left |
| `D` / `Right Arrow` | Shift first wave-splitter right |
| `W` / `Up Arrow` | Shift second wave-splitter left |
| `S` / `Down Arrow` | Shift second wave-splitter right |
| `SPACE` | Toggle between High-Friction and Zero-Friction modes |
| `Mouse Click` | Interact with machine nodes and UI buttons |
| `R` | Restart current level instantly |
| `ESC` | Pause or resume the game |

## Levels

### Level 1: The Silent Trench
A beginner-friendly introduction set in a dark navy underwater trench lit by glowing blue crystals and ancient machinery. Learn wave-splitter shifting, destructive wave cancellation, and switching between High-Friction and Zero-Friction modes with guided tutorials.

### Level 2: The Crushing Abyss
A tense finale deeper in the abyssal trench featuring red glowing pressure cracks, faster magical ripples, floating debris, and moving crushing depth gradients that demand both timing and strategic friction switching.

## Technologies Used

- **HTML5 Canvas** — Procedural 2D graphics, lighting, waves, machinery, and particle effects
- **Vanilla JavaScript (ES6+)** — Modular game loop, wave interference math, collision detection, and state management
- **CSS3** — Underwater fantasy UI styling and responsive desktop layout
- **Web Audio API** — Procedural underwater ambient and interaction sound effects

## Project Structure

```text
abyssal-interferometer/
|-- index.html
|-- style.css
|-- game.js
|-- README.md
|-- .gitignore
|-- assets/
    |-- sounds/
```

## How to Install and Run

1. Clone the repository:
   ```bash
   git clone https://github.com/<your-username>/abyssal-interferometer.git
   cd abyssal-interferometer
   ```
2. Open `index.html` directly in a modern desktop web browser (Chrome, Edge, or Firefox), **or** run a local HTTP server from the project folder:
   ```bash
   # Using Python 3
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000` in your browser.

## Screenshots

> Screenshots will be added here once the game interface and levels are completed.
