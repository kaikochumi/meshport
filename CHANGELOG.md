# Changelog

All notable changes to Meshport are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.2.1] - 2026-12-14

### Added

- Decode Meshy viewer `.meshy` assets locally to GLB in the extension's WebAssembly sandbox when a matching model asset is available.
- Keep batch exports running in the background after the popup closes while the browser remains open.
- Request optional access to individual external model hosts when needed instead of granting access to all sites by default.
- Add tests for model association, streaming, GLB validation, background downloads, and optional local Meshy fixtures.

### Changed

- Refresh the popup's visual design and keep the action bar separate from the scrolling library.
- Show download progress and reduce memory copies when the response size is known.
- Improve Meshy model identification and validate decoded GLB structure before saving.

### Fixed

- Preserve useful errors when refreshing an expired Meshy link.
- Recover the decoder initialization after a failed attempt and prevent malformed Meshy output from being saved as GLB.

## [1.2.0] - 2026-12-06

### Added

- Inspect geometry and embedded textures in FBX files, including FBX files inside ZIP archives.
- Check for updates from the main popup.

### Changed

- Use one Download button to save the original file supplied by Tripo Studio or Meshy. Removing the format selector and conversion presets makes it clear which file the download will return and keeps the supplied file intact. GLB remains available when the platform supplies it. glTF, OBJ, STL, and texture-only conversions are no longer offered in the popup.
- Group 3D preview and texture details under Model tools and highlight what to do when a model file is unavailable.

### Fixed

- Keep Z-up FBX previews upright, including FBX files inside ZIP archives.
- Render every triangle in dense previews to remove gaps caused by skipping faces. Yield during rasterization so the popup can respond while a dense preview is drawing.
- Keep each download associated with the selected model and filename at the time the download starts.
- Discard stale Inspect and preview results when switching models. Load the next preview independently of an older request.
- Retry stale project file links in place and show preview errors without opening helper tabs.
- Disable the original-file download for Tripo entries that only have a captured preview link, with instructions to rescan the library.

## [1.1.0] - 2026-12-04

### Changed

- Redesigned Settings with clearer download options, a live folder path preview, format cards, and easier access to maintenance tools.
- Added short explanations for each export format so you can choose the right file for printing, Blender, or real-time 3D projects.
- Added subtle popup transitions that respect your system's reduced-motion setting.
- Improved the README with a clearer download button, installation instructions, and practical fixes for common export and library issues.

### Fixed

- FBX and Tripo-only presets are now hidden when using Meshy. If FBX was selected, Meshport switches to STL automatically. Saved presets remain available when you return to Tripo.

### Development

- Added ESLint and consistent formatting checks. CI now runs unit and browser tests on Node 22 and 24.
- Expanded browser tests for Settings, platform switching, format selection, and reduced motion.

## [1.0.0] - 2026-12-01

### Added

- Redesigned popup with two platform guides, improved contrast, grouped advanced controls, and accessible focus states.
- New README, branded screenshots, and animated demonstrations of library browsing and batch exports.

### Fixed

- Stale model details and previews when switching providers or filtering to an empty library.
- Queue persistence during startup and per-item PNG settings.
- Texture extension handling in glTF exports and PNG conversion for packaged formats.
- Export preset deletion and reset behavior, and native Tripo FBX fallback handling.
- Expanded browser tests for both providers, export formats, and queue operations.

## [0.6.0] - 2026-11-23

### Added

- Six built-in export presets and up to 20 saved custom presets for format and PNG settings.
- Export history with the last 100 completed downloads, stored as local metadata without signed URLs.
- Rotatable 3D preview with drag, zoom, and reset controls.
- Format compatibility checks during inspection, including texture and model-size warnings.
- Progressive loading for larger Tripo and Meshy libraries.
- Browser end-to-end tests on Windows in GitHub Actions and tests for export settings and history.

### Changed

- Downloads use bounded streaming with a 512 MB limit and a timeout. ZIP decoding checks declared sizes and rejects oversized entries.
- Model URL capture and metadata handling enforce tighter validation and limits.
- The export queue guards against duplicate work and makes retries more reliable.

### Fixed

- Tripo model capture requires matching model IDs to avoid exporting unrelated preview files.
- Library paging handles repeated results without looping indefinitely.

## [0.5.0] - 2026-11-17

### Added

- Batch export from the Tripo and Meshy libraries. Tick models, use `Select all` for the current search, pick one format, and send the selection to the export queue.
- Meshy now lists the whole workspace library. Finished models keep the signed links the workspace page already fetched, so they can be searched, selected, and queued without opening each one.
- Export queue view with waiting, exporting, completed, failed, and cancelled states per item, live details, and a header badge that counts unfinished work.
- Cancel waiting items, retry failures, and clear finished work without touching the rest of the queue.
- Queue persistence in `chrome.storage.session`. A popup reload keeps finished items, and an export that was mid-flight returns as failed with an interrupted message.
- Search by name over the last scan, case and accent insensitive, plus sort by newest or by name.
- Multi-select that survives search and sort. Hidden models are never exported, and the Export button counts only the visible selection.

### Changed

- Single downloads and batch items share the same fetch, verify, convert, and save path, so a batch goes through the same content checks.
- Each Meshy model's signed GLB link is read from the library answers the workspace page already received, so a batch can include models the page never opened. An expired link is refreshed by re-reading the library.
- Batch export never opens or navigates the user's Tripo tab. A model Tripo cannot resolve as a GLB says so and the rest of the queue continues.
- The popup subtitle and manifest description now cover Tripo, Meshy, and queued batches.

### Fixed

- Meshy task dates are parsed from ISO strings or epoch values, so newest-first sorting uses the real creation time.
- Author display rules no longer override the `hidden` attribute on the new flex and grid controls.
- A textured Meshy task exports the textured mesh, not the auto-UV base that shares the same result object.
- A retried queue item keeps the file name it used before the popup closed, instead of picking a new suffix.
- Switching platforms during a library scan no longer re-enables the controls early, and a stale scan cannot overwrite the library that is open now.
- The Meshy scan no longer lets the extension's direct `/v2/tasks` call erase signed links that only the workspace's authenticated answer carries. The page also replays its captured library when the content script starts late, and filtered list pages accumulate instead of replacing the full list.
- Meshy multi-select now leaves models with no download link out of the selection, marks their card `Open once in Meshy`, and skips any that still reach the queue, instead of failing them one by one after the batch starts.

## [0.4.0] - 2026-11-16

### Added

- Meshy as a second source. The popup switches between Tripo and Meshy, and each platform keeps its own list, selection, and theme.
- Meshy reading runs inside the tab: the workspace already fetched the model status and the library, and a page-world script hands those answers to the extension, which never calls the Meshy API and needs no login or key.
- Meshy exports as STL, OBJ, glTF, GLB, or a zip of textures, with the render Meshy already made as the thumbnail.
- An inline Rescan button on the Meshy empty state, matching the Reload tab button on Tripo.

### Changed

- The thumbnail cache writes once per scan instead of once per card, and Meshy previews are stored at card size, so the cache stays small and survives the storage quota.
- Meshy error messages carry the Meshport version, so a stale tab reads differently from a live failure.

### Fixed

- The first Meshy download died with a transferable-type error before any bytes moved.

## [0.3.4] - 2026-11-16

### Added

- First public release. Reads the Tripo Studio library already open in the browser and saves models as STL, OBJ, glTF, GLB, FBX, or a zip of textures.
- Output ships without `EXT_meshopt_compression` or `KHR_mesh_quantization`, so Blender, slicers, and game engines open the files right away.
- Native FBX path that downloads Tripo's stored file with quad topology intact.
- Content-verified downloads: every GLB is probed for the ids Tripo embeds inside the file, so a preview of another asset never wins.
- Settings tab with a download subfolder, an ask-where-to-save switch, and a default format.

[1.2.1]: https://github.com/kaikochumi/meshport/compare/v1.2.0...v1.2.1
[0.6.0]: https://github.com/kaikochumi/meshport/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/kaikochumi/meshport/releases/tag/v0.5.0
[0.4.0]: https://github.com/kaikochumi/meshport/releases/tag/v0.4.0
[0.3.4]: https://github.com/kaikochumi/meshport/releases/tag/v0.3.4
