# Wenzia

**[Play Wenzia online](https://wenzia.netlify.app/)**

A jungle snake adventure by **Wyzuk** with 30 levels across five worlds.

To play offline, download the repository and open [index.html](index.html) in a modern browser. Keep the assets and scripts in the same folder.

## Play

- Use arrow keys or WASD on a keyboard. Swipe on the board or tap the direction buttons in portrait mode.
- Press Space to pause or resume. The game also pauses when you switch tabs.
- Each fruit adds 10 points and grows the snake. Meet the fruit goal to unlock the next level.
- Red gifts give 50 points. A blue gift gives 15 points and a shield that breaks one obstacle. A second blue gift while protected gives 50 points.
- Avoid rocks, stumps, thorns, crabs, the boundary and your own tail. A shield only works on obstacles.

## Music and records

The three original tracks play through Web Audio after your first interaction. Use the player to pause music or skip tracks. Settings has separate music and sound effect volumes.

The browser stores run history, level bests, fastest clears, unlocks and audio settings locally. Keep using the same browser profile and game address to keep your records. Clearing site data removes them.

## Development

The game uses plain HTML, CSS, JavaScript and Canvas. Run `node --test` with a recent version of Node.js for the simulation tests. No dependencies are required.

[Artwork notes](ARTWORK.md) include the image generation prompts. Fraunces and Manrope are bundled under their respective SIL Open Font Licenses in [assets](assets/).
