<p align="center">
  <img src="docs/banner.png" alt="Meshport, a browser extension for exporting Tripo Studio and Meshy models" width="100%">
</p>

<h1 align="center">Meshport</h1>

<p align="center">
  Export your 3D models from Tripo Studio and Meshy for Blender, game engines, and 3D printing.
</p>

<p align="center">
  <a href="https://github.com/kaikochumi/meshport/releases/latest"><img src="https://img.shields.io/badge/Download-Meshport-c9f75a?style=for-the-badge&amp;logo=github&amp;logoColor=111318&amp;labelColor=111318" alt="Download Meshport from GitHub Releases"></a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-c9f75a?style=flat-square" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/browser-Chrome%20%26%20Edge-111318?style=flat-square" alt="Chrome and Edge">
  <a href="https://github.com/kaikochumi/meshport/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/kaikochumi/meshport/test.yml?branch=main&amp;label=tests&amp;style=flat-square" alt="Tests"></a>
</p>

<p align="center">
  <a href="#installation">Installation</a> · <a href="#how-to-use">How to use</a> · <a href="#export-formats">Formats</a> · <a href="#troubleshooting">Help</a>
</p>

Meshport brings the models you have permission to export into one browser popup. Browse your Tripo Studio or Meshy library, preview an asset, choose a file format, and save it to your computer. File conversion takes place in your browser.

<p align="center">
  <img src="docs/popup.png" alt="Meshport's Tripo Studio and Meshy library views" width="740">
</p>

## Features

- **Two platforms.** Switch between Tripo Studio and Meshy. Each keeps its own library scan and selected model.
- **Batch exports.** Search by name, sort by date or name, select visible models, and follow each download in the queue. Retry failed items independently.
- **3D preview and inspection.** Rotate and zoom the selected model, check its triangle count and textures, and see format compatibility warnings.
- **Export presets.** Choose a built-in preset or save your own format and PNG conversion preferences.
- **Local export history.** Find recent downloads by model name, format, file size, and date.
- **Browser-side decoding.** Meshport decodes supported meshopt-compressed and quantized GLB data before conversion.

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

The animations use the actual extension with sample models in its browser test environment.

## Installation

Meshport is an unpacked extension for Chrome and Microsoft Edge.

1. Download the latest available package from [GitHub Releases](https://github.com/kaikochumi/meshport/releases/latest) and extract it. You can also obtain the source from this repository.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the extracted extension folder containing `manifest.json` (`chrome-extension` in the source repository).
5. Pin Meshport to your browser toolbar.

When updating, replace the extension files, reload Meshport on the extensions page, and refresh the Tripo or Meshy tab.

## How to use

| Platform                                  | Getting started                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [Tripo Studio](https://studio.tripo3d.ai) | Sign in, open your assets, and refresh the tab after installation. Select Tripo in Meshport and scan the library.   |
| [Meshy](https://www.meshy.ai/workspace)   | Sign in, open the workspace, and refresh the tab after installation. Select Meshy in Meshport and scan the library. |

Choose a model, set the output format, and click the download button. For several models, tick their checkboxes and use **Export N**. The queue processes one model at a time, so a failed export does not stop the rest. Keep the popup open until downloads finish.

Use **Inspect** to review the geometry and textures before choosing a format. The PNG option converts supported embedded images to PNG when you need that texture format in your workflow.

## Export formats

| Format   | Tripo | Meshy | Output                                  |
| -------- | :---: | :---: | --------------------------------------- |
| STL      |   ✓   |   ✓   | Binary geometry for 3D printing         |
| OBJ      |   ✓   |   ✓   | ZIP with OBJ, MTL and textures          |
| glTF     |   ✓   |   ✓   | ZIP with glTF, binary data and textures |
| GLB      |   ✓   |   ✓   | A single decoded GLB                    |
| FBX      |   ✓   |   —   | Tripo's native file when available      |
| Textures |   ✓   |   ✓   | ZIP of embedded texture images          |

STL stores geometry only. Use OBJ, glTF, or GLB for workflows that need materials and textures. When Tripo supplies a GLB or ZIP in place of a native FBX file, Meshport saves the original with its matching extension.

## Troubleshooting

| Problem                          | What to do                                                                                                                        |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Library is empty                 | Check that the workspace is open and signed in. Reload the site and rescan.                                                       |
| A model needs to be opened first | Open the asset in its platform and rescan before trying the export again.                                                         |
| A download link expires          | Rescan the library and retry the item. Meshport can request a fresh link when available.                                          |
| The popup closed during export   | Reopen the queue and retry the interrupted item. Completed items remain in the queue for the browser session.                     |
| File exceeds the size limit      | Export a smaller model or use the platform's own download option. Meshport limits downloads and individual ZIP entries to 512 MB. |

## Privacy

Meshport uses the existing browser session to read the supported libraries and obtain available model files. Conversion runs locally. Export history contains file metadata, including the name, format, size, and date.

Respect the terms of each platform and download only assets you own or have permission to export.

## Development

```bash
npm install
npm test
npm run test:e2e
```

The unit tests cover model parsing, decoding, conversion, library filters, presets, export history and queue behavior. The browser suite uses a real browser with simulated Tripo and Meshy responses to exercise the popup and downloads. It requires Microsoft Edge, with `MESHPORT_EDGE_PATH` available for a custom installation path.

Run `npm run build:vendor` to rebuild the bundled decoder after updating its dependencies. Run `npm run make:fixture` to regenerate the compressed model fixture.

Found a bug? [Open an issue](https://github.com/kaikochumi/meshport/issues) with the platform, format, extension version, and steps to reproduce it. Please remove any private model links or account details before sharing logs. If Meshport fits your workflow, a star helps others discover the project.

## License

Meshport is released under the [MIT License](LICENSE). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for bundled dependency licenses.

The exporters started from [Meshy AI to STL](https://github.com/ChesterTheCatt/meshy-ai-to-stl) by [ChesterTheCatt](https://github.com/ChesterTheCatt).
