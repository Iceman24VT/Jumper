# Christmas Jumper

This is the Christmas edition of [Jumper](https://github.com/Iceman24VT/Jumper): the same level, snowed in. Presents instead of washers, candy cane ladders, a carol in each era, a knitted reindeer jumper, and a Rudolph who has slipped his harness.

One level, five generations of video games. Run, jump and climb a steel frame, save 12 presents, dodge Rudolph and don't fall far.

There are two ways to play:

- **The Journey** (`index.html`, the front page): starts in 1983 and moves on a decade as you save presents, and ends with a Christmas card (`index.html#card` shows it straight away).
- **The Decade** (`decade.html`): pick any era, and switch between them mid-level.

The eras are 1983 home computer, 1991 16-bit console, 1996 early 3D, 2006 HD console and 2026 full 3D.

## Controls

Arrow keys run, turn and climb. Space jumps. On a phone or tablet, use the on-screen buttons.

## Running it yourself

There is no build step. Serve the folder with any web server and open it in a browser:

```
python3 -m http.server
```

Then go to http://localhost:8000. Opening `index.html` directly from disk will not work, because browsers block JavaScript modules there.

## Credits

Created by Claude. The carols are Jingle Bells, Deck the Halls, Good King Wenceslas, God Rest Ye Merry, Gentlemen and O Come, All Ye Faithful, all in the public domain. The 3D eras use [three.js](https://threejs.org), included in `lib/` under the MIT License.
