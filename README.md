# Ambulance Route

**Game ID:** G0266  
**Team ID:** T165

## Overview

Ambulance Route is a single-screen, top-down driving game built with HTML5 Canvas and vanilla JavaScript. Drive an ambulance through city traffic, follow the route to the emergency destination, and finish each mission before time runs out.

## Features

- Four progressively harder city missions with distinct routes and traffic.
- Keyboard and on-screen touch controls for steering, accelerating, and braking.
- Traffic, collision detection, collision penalties, route guidance, and mission progress.
- Mission timer, score, pause, retry, level unlocking, game-over, and victory screens.
- Campaign score and completed-level summary on final victory.
- Responsive layouts for desktop, tablet, and mobile.
- Original synthesized sound effects with mute and volume controls.
- Level progress saved in browser `localStorage`.

## Levels

| Level | Name | Time limit | Destination | Mission |
| --- | --- | ---: | --- | --- |
| 1 | Training Road | 120 seconds | Northside Hospital | Two-lane training route with slow, sparse traffic. |
| 2 | City Traffic | 60 seconds | Central City Hospital | Busier streets, faster traffic, and tighter navigation. |
| 3 | Emergency Rush | 38 seconds | Riverside Emergency Center | Heavy traffic and a demanding route through road hazards. |
| 4 | Critical Mission | 30 seconds | Central Trauma Center | Densest traffic, three prompted junction turns, and the final campaign route. |

Winning a level unlocks the next one. Previously unlocked levels remain available to replay.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Accelerate | `Arrow Up` or `W` | Up button |
| Brake | `Arrow Down` or `S` | Down button |
| Steer / turn left | `Arrow Left` or `A` | Left button |
| Steer / turn right | `Arrow Right` or `D` | Right button |
| Pause | Pause button in the HUD | Pause button in the HUD |

## Technologies

- HTML5
- CSS
- JavaScript (no framework or third-party runtime dependencies)
- HTML Canvas for game rendering
- Web Audio API for generated sound effects
- `localStorage` for unlocked-level persistence

## Project structure

```text
Ambulance Route/
├── index.html   # Game interface, menus, HUD, and Canvas
├── style.css    # Visual design and responsive layouts
├── script.js    # Rendering, controls, traffic, scoring, and game states
└── README.md    # Project documentation
```

## Installation

No package installation, build step, or external assets are required. Keep the three application files together in the project folder. A modern browser with Canvas, JavaScript, Web Audio, and `localStorage` support is required.

## Run the game

Open `index.html` in a browser. The game was launched and tested directly from the local file in a browser; no server is required for this project.

## Gameplay rules and scoring

- Reach the destination before the mission timer expires.
- Accelerate to make progress, steer at junctions, and brake to manage traffic.
- A collision deducts **100 points** and **3 seconds** from the mission timer.
- A successful mission awards **1,000 completion points** plus **25 points per whole second remaining**. Collision deductions are reflected in the level score.
- The final campaign score is the sum of successful level scores in the current campaign.
- Running out of time ends the mission. Retry resets that level's timer, score, route progress, and traffic.

## Testing results

Testing was performed manually in a browser using the game UI and keyboard controls. The following campaign run completed all four levels in order:

| Level | Result | Time remaining | Level score |
| --- | --- | ---: | ---: |
| Training Road | Completed | 01:52 | 3,675 |
| City Traffic | Completed | 00:49 | 2,000 |
| Emergency Rush | Completed | 00:26 | 1,425 |
| Critical Mission | Completed | 00:09 | 700 |

The Final Victory screen reported **04 / 04** levels, a **7,800** total campaign score (the sum of the four level scores), and **00:07** mission time. The campaign run also verified that Levels 3 and 4 unlock after the preceding victories.

Additional browser checks covered collision penalties, game over and retry reset, pause and resume, restart, Play Again reset, Main Menu navigation, and the level-selection, instructions, and sound-settings screens. Responsive checks covered desktop, tablet, mobile portrait, and landscape viewports; the document did not require page scrolling at the tested sizes. Touch checks covered the on-screen controls, release/cancel behavior, and multi-touch input. No game JavaScript runtime errors were observed during the checked flows.

There is no automated test runner or dependency manifest in the project. Node.js and Python were unavailable in the test environment, so no Node syntax-check command or local HTTP server command was run. Browser testing used the local `index.html` file.

## Development phase coverage

The repository does not contain a separate historical 25-phase plan. This checklist reconstructs 25 implementation checkpoints from the requested scope; it is a feature-coverage summary, not a claim of 25 separate automated test runs.

1. HTML, CSS, and JavaScript entry points — implemented.
2. Single-screen Canvas game layout — implemented.
3. City road, lane markings, sidewalks, buildings, and scenery — implemented.
4. Ambulance rendering and driving — implemented.
5. Main menu and game navigation — implemented.
6. Level selection, instructions, and sound settings — implemented.
7. Keyboard driving controls — implemented.
8. Mobile touch controls — implemented.
9. Mission HUD and route progress — implemented.
10. Mission timer and explicit game states — implemented.
11. Traffic simulation and level-specific difficulty — implemented.
12. Collision detection and penalties — implemented.
13. Level scoring and result screens — implemented.
14. Pause, resume, restart, and retry flows — implemented.
15. Training Road environment — implemented.
16. Training Road gameplay and completion — implemented.
17. City Traffic environment and gameplay — implemented.
18. City Traffic completion and Level 3 unlock — implemented.
19. Emergency Rush environment and gameplay — implemented.
20. Emergency Rush completion and Level 4 unlock — implemented.
21. Critical Mission environment and final route — implemented.
22. Critical Mission timer, traffic, and junction guidance — implemented.
23. Final victory screen and campaign summary — implemented.
24. Audio effects, mute controls, and saved level progress — implemented.
25. Responsive layouts, end-to-end browser checks, and project documentation — implemented; browser checks are summarized above.
