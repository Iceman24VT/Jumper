# Jumper

One level, five generations of video games. Run, jump and climb a steel frame, collect 12 washers, dodge the dart and don't fall far.

There are two ways to play:

- **Jumper: the Journey** (`index.html`, the front page): starts in 1983 and moves on a decade as you collect washers.
- **Jumper Decade** (`decade.html`): pick any era, and switch between them mid-level.

The eras are 1983 home computer, 1991 16-bit console, 1996 early 3D, 2006 HD console and 2026 full 3D.

There is also a **Christmas edition** in `christmas/`: https://iceman24vt.github.io/Jumper/christmas/ (its source is the `christmas-jumper` branch).

## Controls

Arrow keys run, turn and climb. Space jumps. On a phone or tablet, use the on-screen buttons.

## Running it yourself

There is no build step. Serve the folder with any web server and open it in a browser:

```
python3 -m http.server
```

Then go to http://localhost:8000. Opening `index.html` directly from disk will not work, because browsers block JavaScript modules there.

## Credits

Created by Claude. The 3D eras use [three.js](https://threejs.org), included in `lib/` under the MIT License.
