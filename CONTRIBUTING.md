# Contributing

Bug reports and pull requests are welcome.

## Reporting a bug

Open an issue with the bug report template. Right-click the Meshport icon, choose `Inspect popup`, and open the Console tab. Look for `[Meshport]` messages describing the export decision. Remove any signed links, session data, or personal model names before sharing logs.

## Development

```bash
npm install
npm test
```

The unit suite covers the GLB parser, texture extraction, OBJ and MTL output, the zip writer, the glTF package builder, the meshopt decode path, library card parsing, export queue behavior, presets, history, compatibility checks, and model file detection. It runs against `test/fixtures/cube-meshopt.glb`, a cube compressed with `gltfpack -cc`. The browser suite also uses `test/fixtures/triangle-textured.fbx`, a hand-built binary FBX 7.4 triangle. The wide edge sits at Z = -1 and the tip at Z = 1, with Z declared as the up axis. Its Lambert material references an embedded 2 × 2 PNG. `npm run make:fixture` regenerates it.

`npm run test:e2e` drives a real browser through both platforms, queue persistence, original downloads, and the GLB and FBX preview. It runs in the Windows CI job. Locally it looks for Edge in the standard install location; set `MESHPORT_EDGE_PATH` when it lives somewhere else.

To try changes by hand, load the folder as an unpacked extension: `chrome://extensions`, developer mode, `Load unpacked`, select `chrome-extension`. Reload the extension and the Tripo or Meshy tab after every code change, because content scripts do not re-inject into open tabs.

Rebuild the decoder bundles after changing glTF Transform, meshoptimizer, or three.js.

```bash
npm run build:vendor
```

`chrome-extension/vendor/tripo_loader.js` is generated from `tools/vendor-entry.js` and bundles `@gltf-transform/core`, `@gltf-transform/extensions`, and the meshoptimizer decoder. `chrome-extension/vendor/fbx_loader.js` is generated from `tools/fbx-entry.js` and bundles the FBX loader and glTF exporter from three.js.

## Pull requests

Keep one idea per pull request. Run `npm test` before you push, and include the console lines when the change touches downloads. Match the code around you: plain functions, comments that say why, and error messages that tell the person what to do next.
