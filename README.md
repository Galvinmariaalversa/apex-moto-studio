# APEX MOTO

Open APEX-MOTO-Landing.html in a current WebGL 2 browser with hardware acceleration. All stock models, scripts, styles and fonts are included. Scroll or use chapter links to move the camera. In Collection, drag horizontally to orbit. On desktop, drag vertically to tilt. Use Configure to change models, paint and lighting.

## Local development

Use Node 22.12+ and run these commands from the extracted project directory.

```sh
npm ci
npm run dev
```

Run `npm run build` for type checking and a single deployable HTML file in dist. The included standalone build already contains the compiled CSS. Editing style.css takes effect through Vite.

## Customization

- main.tsx holds the model names, illustrative specifications, navigation and booking interface.
- style.css controls layout and typography. Vite imports Tailwind and local font packages.
- Scene.tsx handles camera splines, lighting, reflection, particles and postprocessing.
- bike.ts builds the mesh batches, details and decals.

To replace a motorcycle, create public/models and add a GLB. Set the matching entry in customModels in Scene.tsx to a URL such as "/models/track.glb". Entries follow the order V4R, C12, S9 and VoltX. Serve with Vite or a web server. Copy public/models alongside the deployed page. For glTF, include the corresponding textures and binary files with their relative paths intact. A custom URL adds an external dependency to the standalone build.

Use a static Y-up bike facing negative X. The loader centers the bounding box, places the wheels on the ground and scales the length to 4.22 scene units. Name each configurable standard material with the prefix Paint. Tune targets, positions and engine anchors for models with different proportions.

## Before commercial use

The motorcycles and specifications are fictional. Replace with approved data. The reservation form validates input and generates a local text request. It does not send email, store personal data on a server or reserve an appointment. Connect the submission handler to your booking service before accepting live reservations.

Frame rate depends on the GPU and screen resolution. The renderer caps pixel density at 2, reduces it under sustained load and uses smaller reflections on narrow screens. The overhead haze uses layered gradients with real-time light reflections. Test on target hardware before release.

## Extended landing page

Open APEX-MOTO-Landing.html directly or build with the commands above. Explore collection now jumps to the lineup. The original Collection chapter still opens the turntable. The catalog navigation also links to the model comparison, engineering details and private viewing.

Showroom.tsx and showroom.css implement the sections after the five-chapter tour. The images in stills are local renders of the procedural motorcycles. Replace these with matching WebP files if you change the models or their default finishes. Files 0 through 3 are the lineup, 4 through 6 are the engineering views, and 7 is the rear view. Vite embeds all eight in the single HTML build.
