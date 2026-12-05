<p align="center">
  <img src="docs/banner.png" alt="Meshport, a browser extension for exporting Tripo Studio and Meshy models" width="100%">
</p>

<h1 align="center">Meshport</h1>

<p align="center">
  Export your Tripo Studio and Meshy models for Blender, game engines and 3D printing.
</p>

<p align="center">
  <a href="https://github.com/kaikochumi/meshport/releases/latest"><img src="https://img.shields.io/badge/Download%20Meshport-%E2%86%93%20ZIP-c9f75a?style=for-the-badge&amp;logo=github&amp;logoColor=white&amp;labelColor=181e2a" alt="Download Meshport — latest release ZIP" height="42"></a>
  <br>
  <sub>Free, open source · Chrome and Microsoft Edge · Manual installation</sub>
  <br>
  <sub>On the release page, download the meshport ZIP under Assets.</sub>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-c9f75a?style=flat-square" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/browser-Chrome%20%26%20Edge-111318?style=flat-square" alt="Chrome and Edge">
  <a href="https://github.com/kaikochumi/meshport/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/kaikochumi/meshport/test.yml?branch=main&amp;label=CI&amp;style=flat-square" alt="CI"></a>
</p>

<p align="center">
  <a href="#installation">Installation</a> · <a href="#how-to-use">How to use</a> · <a href="#export-formats">Formats</a> · <a href="#troubleshooting">Help</a>
</p>

Meshport lets you browse your models from either platform and save them in a format your 3D software can read. It uses your existing browser session and converts model files on your computer. You can inspect a model before exporting it or queue several models for download.

<p align="center">
  <img src="docs/popup.png" alt="Meshport's Tripo Studio and Meshy library views" width="740">
</p>

## Features

- Switch between Tripo Studio and Meshy without losing the last library scan for each platform.
- Search and sort your models, select several at once, and retry individual failed exports.
- Rotate and zoom a 3D preview. Inspect triangle counts, embedded textures and compatibility warnings.
- Save your own export presets, or use the included presets for printing, Blender and web projects.
- Look up recent downloads by model name, format, size and date.
- Decode supported meshopt-compressed and quantized GLB files locally.

## See it in action

<table>
  <tr>
    <th>Browse and inspect</th>
    <th>Batch export</th>
  </tr>
  <tr>
    <td><img src="docs/library-demo.gif" alt="Browsing the Tripo and Meshy demo libraries and selecting export options" width="370"></td>
    <td><img src="docs/batch-demo.gif" alt="Selecting several models and reviewing completed downloads" width="370"></td>
  </tr>
</table>

These recordings use sample models in the browser test environment. Screenshots and recordings may show an earlier version of the interface.

## Installation

Meshport is distributed as an unpacked browser extension.

1. Open the [latest release](https://github.com/kaikochumi/meshport/releases/latest), expand **Assets**, and download the file named `meshport-v*.zip`. Extract it somewhere you can keep it.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Turn on **Developer mode** and click **Load unpacked**.
4. Select the extracted `chrome-extension` folder containing `manifest.json`.
5. Pin Meshport to your toolbar. Open Tripo Studio or Meshy, sign in, and refresh the site's tab.

You can also install directly from a local checkout of this repository by selecting its `chrome-extension` folder.

To update, replace the contents of that folder with the new release, click **Reload** on Meshport's extension card and refresh the workspace tab. Keep the extension in the same folder to avoid losing its local settings.

## How to use

| Platform                                  | Where to start                                                         |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| [Tripo Studio](https://studio.tripo3d.ai) | Sign in and open My Assets. Select Tripo in the popup and rescan.      |
| [Meshy](https://www.meshy.ai/workspace)   | Sign in and open your workspace. Select Meshy in the popup and rescan. |

1. Click a model in the library. Use **Inspect** or open the preview to check its geometry and textures.
2. Choose an output format. You can edit the filename before downloading.
3. Click the download button. To export several models, tick their checkboxes and click **Export N**.
4. Keep the popup open until the download or queue finishes. You can check individual results in the queue and retry failed items.

In **Advanced export options**, choose a preset or save your current format and image settings as a new one. The settings view lets you choose a subfolder inside Downloads or ask the browser where to save each file.

## Export formats

| Format   | Tripo | Meshy | What you get                                                                                                                          |
| -------- | :---: | :---: | ------------------------------------------------------------------------------------------------------------------------------------- |
| STL      |   ✓   |   ✓   | Binary triangle mesh for slicers. No colors or textures.                                                                              |
| OBJ      |   ✓   |   ✓   | ZIP containing an OBJ mesh, its MTL material file and available texture maps. Extract it before importing into your editor.           |
| glTF     |   ✓   |   ✓   | ZIP containing a .gltf file, .bin geometry and separate texture images. Useful when you need to edit individual files.                |
| GLB      |   ✓   |   ✓   | One decoded binary file containing the geometry, materials and embedded textures. Convenient for real-time 3D workflows.              |
| FBX      |   ✓   |   —   | The original file provided by Tripo. If Tripo stores a GLB or ZIP instead, Meshport saves that file with the corresponding extension. |
| Textures |   ✓   |   ✓   | ZIP of embedded image maps, such as base color and normals, for use in your material editor.                                          |

FBX is available only in Tripo. Meshport does not convert GLB files to FBX. Switching to Meshy with FBX selected switches the output to STL. Tripo-only presets are available again when you return to Tripo.

For OBJ and glTF, the PNG setting attempts to convert other supported image types to PNG. Existing PNG and JPEG files stay as they are. If an image cannot be converted by the browser, its original format may remain. Keep the extracted files together so the importer can find the textures.

## Troubleshooting

Most download errors come from the workspace session, an unavailable model file or the browser's download settings. Try the steps that match your symptom.

| Problem                                            | What to try                                                                                                                                                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension will not load                        | Extract the ZIP and select the directory containing `manifest.json`. Check for errors on the browser's extensions page.                                                                                         |
| The library is empty or incomplete                 | Check that you are signed in to the correct account, the correct source is selected and the workspace tab is open. Allow Meshport access to the site, refresh the tab, clear any search filter and rescan.      |
| A model says it needs to be opened first           | Open that exact model in Tripo or Meshy. Wait for the 3D viewer to load, then rescan before adding the model to the queue.                                                                                      |
| The link expired or the download returned HTTP 403 | Refresh the workspace, open the affected model and rescan. Retry the export to request a fresh link when available.                                                                                             |
| Meshy has no GLB ready                             | Wait until generation finishes and the model opens in Meshy. Rescan and try again.                                                                                                                              |
| Download timed out                                 | The file request has a two-minute limit. Check your connection, retry one model at a time, or use a smaller model.                                                                                              |
| The model exceeds the 512 MB limit                 | The limit applies to downloaded files and individual ZIP model entries. Try a smaller model or use the platform's own download option.                                                                          |
| Invalid GLB or missing triangle geometry           | Open the model in the platform and verify it loads. Retry with a fresh scan. If it still fails, use an available native export or report the source format and error.                                           |
| Texture ZIP is empty or unavailable                | Inspect the model. Texture export requires embedded image data. STL also omits textures by design.                                                                                                              |
| An OBJ or glTF import is missing textures          | Extract the entire ZIP and keep the material and image files next to the model. Try the PNG setting for supported image types.                                                                                  |
| FBX is missing or the download is a GLB            | FBX is exclusive to Tripo, and its native file may be a GLB or ZIP. Check the file extension before importing.                                                                                                  |
| A model thumbnail is wrong or out of date          | Rescan, then use **Clear previews** in Settings if needed. If the exported model is wrong too, stop exporting that item and report it.                                                                          |
| The popup closed or a batch was interrupted        | Reopen Meshport and check the queue. Retry failed or interrupted items. Queue state is kept for the browser session.                                                                                            |
| The browser interrupted or could not save the file | Check the browser's Downloads page, available disk space and download settings. Make sure the save dialog is completed if enabled. The extension waits up to ten minutes for the browser to confirm a download. |

Tripo and Meshy may change their websites or file responses. If an issue persists after refreshing and rescanning, check for a newer Meshport release.

### Reporting a bug

[Open an issue](https://github.com/kaikochumi/meshport/issues) with the following information:

- Meshport version and browser version.
- Platform, selected output format and the error shown in the popup.
- Steps to reproduce the issue, including whether it happens on one model or several.
- A screenshot or relevant console messages, if available.

For download problems, right-click inside the popup, choose **Inspect**, and look for messages beginning with `[Meshport]` in the Console. Remove private model names, signed download URLs, tokens and account information before sharing logs.

## Privacy

Meshport uses your signed-in browser session to read the supported libraries and retrieve model files. Conversion takes place in a sandboxed page inside the extension. Preferences, thumbnails, recent library information and export history are stored locally in the browser. Some model links and queue information are cached to support retries and subsequent scans.

Download only models you own or have permission to export, and follow the terms of each platform.

## Development

Use Node.js 22.13.0 or later. CI tests Node.js 22 and 24.

```bash
npm install
npm run lint
npm run format
npm run format:check
npm test
npm run test:e2e
```

For a reproducible clean installation, use `npm ci`.

The unit tests cover model parsing, decoding, conversion, library filters, presets, export history and queue behavior. The E2E suite launches Microsoft Edge and uses simulated Tripo and Meshy responses to exercise the popup and downloads. Set `MESHPORT_EDGE_PATH` if Edge is installed in a nonstandard location.

Run `npm run build:vendor` after updating the bundled decoder's dependencies. Run `npm run make:fixture` to regenerate the compressed model fixture.

## License

Meshport is released under the [MIT License](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for bundled dependency licenses.

The exporters started from [Meshy AI to STL](https://github.com/ChesterTheCatt/meshy-ai-to-stl) by [ChesterTheCatt](https://github.com/ChesterTheCatt).
