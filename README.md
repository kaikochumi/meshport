<p align="center">
  <img src="docs/banner.png" alt="Meshport, a browser extension for exporting Tripo Studio and Meshy models" width="100%">
</p>

<h1 align="center">Meshport</h1>

<p align="center">
  Preview and download your Tripo Studio and Meshy models.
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

Meshport uses your existing browser session to browse and download your models from either platform. Inspect geometry and embedded textures or preview a model in 3D before downloading its original file.

<p align="center">
  <img src="docs/popup.png" alt="Meshport's Tripo Studio and Meshy library views" width="740">
</p>

## Features

- Switch between Tripo Studio and Meshy without losing the last library scan for each platform.
- Search and sort your models, select several at once, and retry individual failed exports.
- Rotate and zoom GLB and FBX previews. Inspect triangle counts and embedded textures.
- Download original model files individually or through the queue.
- Look up recent downloads by model name, format, size and date.
- Check for new releases from the main popup.

## See it in action

<table>
  <tr>
    <th>Browse and inspect</th>
    <th>Batch export</th>
  </tr>
  <tr>
    <td><img src="docs/library-demo.gif" alt="Browsing models in the Tripo and Meshy demo libraries" width="370"></td>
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

Choose **Check for updates** in the main popup to check GitHub. To install a newer version, replace the contents of that folder with the new release, click **Reload** on Meshport's extension card and refresh the workspace tab. Keep the extension in the same folder to avoid losing its local settings.

## How to use

| Platform                                  | Where to start                                                         |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| [Tripo Studio](https://studio.tripo3d.ai) | Sign in and open My Assets. Select Tripo in the popup and rescan.      |
| [Meshy](https://www.meshy.ai/workspace)   | Sign in and open your workspace. Select Meshy in the popup and rescan. |

1. Select a model. Click **Inspect** to see its triangle count and embedded textures or open **Model tools → 3D preview** to rotate and zoom.
2. Edit the filename if needed, then click **Download**. For several models, tick their checkboxes and click **Export N**.
3. Keep the popup open until the download or queue finishes. Check the queue for individual results and use **Retry** on failed items.

Settings lets you choose a subfolder inside Downloads or ask the browser where to save each file.

## Export formats

| Platform     | Original file                                                          |
| ------------ | ---------------------------------------------------------------------- |
| Tripo Studio | FBX, GLB or ZIP, according to the file Tripo provides for that project |
| Meshy        | GLB                                                                    |

Inspect and 3D preview support GLB, FBX, and model ZIPs containing one of those formats. The texture list covers embedded images in supported material slots. Meshport prepares previews locally and saves the original bytes when you click **Download**.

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
| Invalid GLB or FBX, or missing triangle geometry   | Open the model in the platform and verify it loads. Retry with a fresh scan. If it still fails, use an available native export or report the source format and error.                                           |
| A model thumbnail is wrong or out of date          | Rescan, then use **Clear previews** in Settings if needed. If the exported model is wrong too, stop exporting that item and report it.                                                                          |
| The popup closed or a batch was interrupted        | Reopen Meshport and check the queue. Retry failed or interrupted items. Queue state is kept for the browser session.                                                                                            |
| The browser interrupted or could not save the file | Check the browser's Downloads page, available disk space and download settings. Make sure the save dialog is completed if enabled. The extension waits up to ten minutes for the browser to confirm a download. |

Tripo and Meshy may change their websites or file responses. If an issue persists after refreshing and rescanning, check for a newer Meshport release.

### Reporting a bug

[Open an issue](https://github.com/kaikochumi/meshport/issues) with the following information:

- Meshport version and browser version.
- Platform, original file type when known, and the error shown in the popup.
- Steps to reproduce the issue, including whether it happens on one model or several.
- A screenshot or relevant console messages, if available.

For download problems, right-click inside the popup, choose **Inspect**, and look for messages beginning with `[Meshport]` in the Console. Remove private model names, signed download URLs, tokens and account information before sharing logs.

## Privacy

Meshport uses your signed-in browser session to read the supported libraries and retrieve model files. Inspection and preview run in a sandboxed page inside the extension. The update button reads public release information from GitHub. Preferences, thumbnails, recent library information and export history are stored locally in the browser. Some model links and queue information are cached to support retries and subsequent scans.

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
