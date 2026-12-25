# Cake o'clock - 3D cake scene

`cake-scene.js` is a plain JavaScript module. Its only dependency is three.js (tested with 0.188).
The page around it (countdown, buttons, forms, birthday facts, link) is not in this file: see "Page design" below.

```
npm i three
```

## Use

```js
import { createCakeScene, CHOICES } from './cake-scene.js';

// the container needs a width and a height; the canvas background is transparent
const cake = createCakeScene(document.querySelector('#cake'), {
  sponge: 'chocolate',
  glaze: 'crema',
  deco: 'fresas',
  to: 'wert',
  message: 'Text written by the sender',
  from: 'Con cariño, Ana',
});

// The person who receives it
cake.cut();                    // blows out a candle and removes its slice (3 times)
cake.open();                   // opens the gift, zooms into the box and brings the card up
cake.show(1);                  // optional second card (0: first card)
cake.offer();                  // the slice that is left comes forward on its own plate
cake.regrow();                 // that slice becomes a new whole cake, ready to decorate

// The person who creates it
cake.set({ sponge: 'velvet' }); // also glaze and deco, one or more at a time
cake.cut();                    // in the decorating step: shows the sponge inside, then reset()
cake.set({ to, message, from });
cake.set({ extraTitle: 'Dato curioso', extraText: '...' }); // second card, set it before open()

cake.look(false);              // back to the cake (true: back to the card)
cake.reset();                  // whole cake again
cake.setPaused(true);          // stops the idle movement
cake.dispose();                // call it when the page or component goes away
```

`cake.rotate(radians)` still exists, but the page has no rotate or pause buttons by design.

## What the sender chooses (`CHOICES`)

Three free choices, 36 possible cakes. They start from chocolate, crema, fresas.

| On the page | Option | Values |
|---|---|---|
| Bizcocho | `sponge` | `chocolate`, `vainilla`, `velvet` |
| Glaseado | `glaze` | `crema`, `naranja`, `pistacho`, `fresa` |
| Decoración | `deco` | `perlas`, `fresas`, `flores` |

## Look options

They are fixed when the scene is created. The defaults are the final design.

| Option | Default | Other values |
|---|---|---|
| `table` | `false`: no round table | `true` |
| `confetti` | `'party'`: only when the gift appears and opens | `'always'` |
| `deep` | `true`: slightly darker cake, stands out on peach | `false`: lighter cake |
| `balloons` | `true` | `false` |
| `balloonColor` | `'#c67139'` | any colour that stands out on the page |

## Page design

Colours
- Page background, full page: `#f6cfb4`
- Titles `#7a3210`, text on the page `#5a3521`, text in panels `#201e1d` and `#5c4a3a`
- Panel `#fffaf1`, birthday facts and tabs `#fff1e2`, main button `#8c491a` with text `#fff8ec`
- Countdown circles, days to seconds: `#b2562a`, `#4f5f38`, `#fff1e2`, `#ffffff`
- Fonts: Caprasimo for titles, numbers and buttons, Figtree for the rest

Receiving
1. Countdown to the birthday (date, and time if known), closed cake, birthday facts
2. Three cuts: one candle goes out for each slice
3. The gift appears, opens, and shows the card, then the second card if there is one
4. The leftover slice: "¿Para quién es?" starts a new cake for someone else

Creating
1. Name, date of birth, optional time
2. The cake: sponge, glaze and decoration, with one slice already cut so the sponge is visible
3. Sender name and message
4. Optional second card: a game, a fun fact or nothing
5. "Generar enlace" gives the link to send

Layout
- Phone: one column (title, countdown, cake, panel, facts)
- Browser: cake on the left at full height, everything else on the right; one column at 880px or less
- "También al agitar el teléfono" appears on phones only and starts switched off. iPhone asks for permission: request it from the tap on the switch

## Notes
- Create it only in the browser (in Next.js: inside `useEffect`, loaded with a dynamic import).
- `createCakeScene` throws if WebGL is not available: catch it and show the message as text instead.
- The canvas is hidden from screen readers. Keep the cut button and the "1 de 3" text in the page.
- The card text is drawn inside the canvas: also put the message in the page for screen readers.
- Load the Caprasimo and Figtree fonts in the page. Messages up to about 500 characters fit the card.
- While the card is open, clip the scene with rounded corners, because the box fills the whole canvas.
- It respects the system "reduce motion" setting and lowers its quality on slow devices.
