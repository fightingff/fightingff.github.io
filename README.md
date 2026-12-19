# Minghao Feng

My [interactive homepage](https://fightingff.github.io/) in [English](https://fightingff.github.io/?lang=en) and [中文](https://fightingff.github.io/?lang=zh).

The WebGL canvas draws 100,000 points. The same points move between a vortex ring, a Lorenz attractor integrated with RK4, and a basketball with curved seams. Drag to rotate, click to scatter, or use **Explore in 3D** to adjust speed and dispersion.

| Key | Action |
| --- | --- |
| 1, 2, 3 | Choose a scene |
| ← or → | Previous or next scene |
| Space | Pause or resume while the scene is focused |
| Escape | Leave the expanded view |

The page respects reduced motion and includes static views for browsers without WebGL. To preview it locally, run `python3 -m http.server 8080 --bind 127.0.0.1` in this directory and open [localhost](http://127.0.0.1:8080/).

Space Grotesk is bundled under the [SIL Open Font License](assets/font-LICENSE.txt).
