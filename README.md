<h1 align="center">ORVANE · Meridian 39</h1>

<p align="center">Travel from the sunburst dial to the movement inside a mechanical watch, then separate its layers.</p>

<p align="center"><a href="https://djordje3002.github.io/Orvane3D/"><strong>Explore the watch ↗</strong></a> &nbsp; · &nbsp; Three.js · WebGL 2 · Product design</p>

[![ORVANE Meridian 39 in Atlantic Blue, illustrated in steel](cover.svg)](https://djordje3002.github.io/Orvane3D/)

[Dial finishes](#dial-finishes) · [How it works](#how-it-works) · [Local setup](#local-setup)

## Follow the same watch through the tour

Pick [Juniper Green](https://djordje3002.github.io/Orvane3D/?finish=2) and open **Macro** to inspect the markers. In **Anatomy**, pull the crystal away from the case and watch the hands separate from the dial. The tour keeps one 3D model in view as the camera changes position.

Meridian 39 is an original watch concept.

## Try it

- Drag the watch to rotate it. The **View in 3D** button opens a dedicated viewer with front, back, macro, exploded and zoom controls.
- Choose **Macro** to inspect the sunburst and the applied markers. Use the download icon to save your angle as a transparent PNG up to 3840 pixels on its longest side.
- Scroll, swipe vertically, use the chapter navigation or press the arrow keys to move between views.
- In **Anatomy**, drag the slider to separate or reassemble the crystal, bezel, hands, dial, case, movement and back.
- Choose a finish and save a small configuration file with a link to that variant.
- Press **Escape** to close the viewer or specifications.

## Dial finishes

[Atlantic Blue](https://djordje3002.github.io/Orvane3D/?finish=0) · [Graphite Black](https://djordje3002.github.io/Orvane3D/?finish=1) · [Juniper Green](https://djordje3002.github.io/Orvane3D/?finish=2) · [Bordeaux Red](https://djordje3002.github.io/Orvane3D/?finish=3)

## How it works

| File | Responsibility |
| --- | --- |
| [watch.js](watch.js) | Builds the model from revolved profiles, beveled shapes and articulated bracelet links. Generates the dial artwork and studio lighting in memory. |
| [motion.js](motion.js) | Interpolates the five chapter poses, handles inertial rotation and manages the viewer, dial selection and download. |
| [index.html](index.html) and [style.css](style.css) | Responsive layout, native dialog, chapter navigation and keyboard controls. |
| [meridian.svg](meridian.svg) | Front illustration for browsers without WebGL 2. |

Static parts are batched by material. Repeating links use instancing, so the bracelet can unfold without a draw call for every single component. The perspective camera shifts its framing for each chapter. Dial and sapphire shaders move the highlights with the viewing angle. Rendering is capped on high-density screens. The page respects reduced-motion preferences and pauses rendering while hidden.

The rotor, gears and hands are animated for illustration. The design is not a functioning timekeeper or a production engineering specification.

## Local setup

Open index.html directly or serve the project folder.

```sh
git clone https://github.com/Djordje3002/Orvane3D.git
cd Orvane3D
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). GitHub Pages serves the root of the main branch. No build, keys, analytics or remote assets are required.

## Credits

Original procedural watch geometry, dial artwork, illustration and interaction design for this concept. The project includes a bundled subset of [Three.js](https://threejs.org/) r188 with its [MIT license](three-license.txt), and Plus Jakarta Sans with its [SIL Open Font License](jakarta-license.txt).

[Explore the watch ↗](https://djordje3002.github.io/Orvane3D/) · [More interactive projects](https://github.com/Djordje3002#03--creative-development--3d)
