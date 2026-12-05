# route-story: The route of one order {#route-story-주문-한-건의-길}

Purpose: To show the journey of an order from the time an order is placed to the time it arrives at the door as a line on the map.

Format: 1920×1080, 30fps, 600 frames (20 seconds). Only Korean screen text is used.

Virtual brand: “Naru Delivery”. It has nothing to do with the actual company, product, or logo. The numbers on the screen (order number A-0427, 14:20) are indicated as “example” or “sample data.”

Colors (four): Ink #1C1917, Paper #FFFBEB, Accent #EA580C, Light Orange #FED7AA. The part where the length warms from a light color to an accent color is an intermediate color created by `interpolateColors`, with this one exception.

Fonts: Display Jua (headline, numbers), UI Noto Sans KR (label). Both families are available from Google Fonts. I chose the font for this piece myself. Gothic A1 and #06C755 are not used.

Assets: The cart (scooter), road, stop pin, and door are all hand-drawn SVGs. The line thickness is 18px and the corner radius is 12px. The icon library is not used.

## Scene table (absolute frame) {#장면표-절대-프레임}

| frame | seconds | filling the screen | movement | letters |
|---|---|---|---|---|
| 0–100 | 0–3.3 | Light orange background and large order card | The card pops up from below (spring). The paper circle around the card circle grows from 0–100 and turns into a map. | “Order / came in” 150px |
| 70–412 | 2.3–13.7 | Paper-based map (three roads, three stops) | The road is drawn, and the cart runs along the curved road at 96–420. The road is heated with an accent color from the point where the cart passed. The rectifier pin sets at 86, 258, and 416. | “The Way of One Spell” 120px. Pin labels "Shop", "Hub", "Home" |
| 412–528 | 13.7–17.6 | Accent color background and door | The highlight color circle grows at the zip pin location and covers the screen (412–440). Two doors open to far and near (440–480). | “Arrival” 260px, 466–480 |
| 528–600 | 17.6–20 | Ink background and name | Wipe from left (528–540) followed by 540–600 stop | “Naru Delivery” 320px, short bar below and “From order to door · Virtual brand” |

## sound {#소리}

- Music: `audio.json`, warm, 96 BPM (bar 2.5 seconds), hits 2.5 seconds (75 frames) and 15 seconds (450 frames). Sections are placed at node lines.
- The sound effects are not released by hand. The x-value of the cart (card family, x-axis) is `whoosh` (start), the scale (shape family) of the rectifier pin is `pop` (landing), the progress (wipe) of the door is `ding` (appearance), and `MotionSound` is derived. Areas around hit 75 and 450 are empty.
- Volume is below 0.6, music is below 0.9.

## prohibited {#금지}

- Real maps, real place names, real brand logos.
- Lines that bleed out of the letters, decorative dots, and shadow effects.
- Movement that relies on random numbers, time, and state. All values ​​are frame functions.
- Movement in the last 2 seconds (540–600).

## inspection frame {#검사-프레임}

20, 60, 110, 180, 260, 340, 410, 450, 500, 570. Check whether the main character of each scene fills the screen, whether the letters are cut off, and whether it is different from the previous chapter.
