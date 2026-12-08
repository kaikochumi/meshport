<div align="center">
  <img src="docs/banner.png" alt="Meshport" width="840">

  <p>Browse, preview, and download your 3D models from Tripo Studio and Meshy.</p>

  <p>
    <a href="https://github.com/kaikochumi/meshport/releases/download/v1.2.0/meshport-v1.2.0.zip">
      <img src="docs/download.svg" alt="Download Meshport v1.2.0 (ZIP)" width="330" height="82">
    </a>
  </p>

  <p>v1.2.0 · Chrome &amp; Edge · Free and open source</p>

  <p>
    <a href="https://github.com/kaikochumi/meshport/releases/latest">Release notes</a> ·
    <a href="https://github.com/kaikochumi/meshport/releases/download/v1.2.0/meshport-v1.2.0.sha256">SHA-256</a> ·
    <a href="#installation">Installation</a> ·
    <a href="#usage">Usage</a> ·
    <a href="#troubleshooting">Help</a>
  </p>
</div>

## Overview

Meshport is a Chrome and Edge extension for browsing and downloading 3D models from Tripo Studio and Meshy. It works through your active browser session, with no separate login or API key to configure. Before downloading the original file from the platform, you can inspect a model's geometry and textures in a local 3D preview.

<p align="center">
  <img src="docs/popup.png" alt="Meshport interface showing Tripo Studio and Meshy library views" width="740">
</p>

## Features

- Switch between Tripo Studio and Meshy, search by name, and sort your library.
- Preview GLB and FBX models locally with orbit and zoom, and check triangle counts and embedded textures.
- Download a single model or queue a batch, with individual retries if anything fails.
- Keep a local history of recent downloads and check for new releases from the popup.

## What's new in v1.2.0

Downloads now save the original file directly from Tripo Studio or Meshy, with the old format-conversion presets removed. This release also adds FBX inspection (including FBX files inside ZIP archives), fixes Z-up preview orientation, renders every triangle in dense meshes, and handles stale links and model switching more cleanly.

[Full release notes](https://github.com/kaikochumi/meshport/releases/tag/v1.2.0) · [Changelog](CHANGELOG.md)

## See it in action

<table>
  <tr>
    <th>Browse and inspect</th>
    <th>Batch downloads</th>
  </tr>
  <tr>
    <td><img src="docs/library-demo.gif" alt="Library browsing and model inspection" width="380"></td>
    <td><img src="docs/batch-demo.gif" alt="Batch selection and download queue" width="380"></td>
  </tr>
</table>

Recordings use sample models in the test environment and may show an earlier version of the interface.

## Installation

1. [Download Meshport v1.2.0 (ZIP)](https://github.com/kaikochumi/meshport/releases/download/v1.2.0/meshport-v1.2.0.zip) and extract it to a permanent folder.
2. Open `chrome://extensions` or `edge://extensions` in your browser.
3. Turn on **Developer mode** and click **Load unpacked**.
4. Select the extracted `chrome-extension` folder (the one containing `manifest.json`).
5. Pin Meshport to your toolbar, sign in to your workspace, and refresh the tab.

To update, grab the [latest release](https://github.com/kaikochumi/meshport/releases/latest), overwrite the files in your extension folder, and click **Reload** on the extensions page. Refresh your Tripo or Meshy tab afterward.

## Usage

| Platform     | Workspace                                                             |
| ------------ | --------------------------------------------------------------------- |
| Tripo Studio | [Open Tripo Studio](https://studio.tripo3d.ai) and go to My Assets.   |
| Meshy        | [Open Meshy](https://www.meshy.ai/workspace) and open your workspace. |

1. Pick the matching platform in Meshport and rescan the library.
2. Select a model. Click **Inspect** or open **Model tools** to launch the 3D preview.
3. Click **Download** for a single file, or select multiple models and start the export queue.
4. Keep the popup open until downloads finish. You can retry failed items individually from the queue.

## Supported formats

| Platform     | Original download                               |
| ------------ | ----------------------------------------------- |
| Tripo Studio | FBX, GLB, or ZIP (depending on the source file) |
| Meshy        | GLB                                             |

Meshport inspects GLB and FBX geometry, including supported models inside ZIP archives. OBJ, STL, glTF, and texture-only conversions are not included in v1.2.0.

## Troubleshooting

| Issue                             | Solution                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| Extension fails to load           | Extract the ZIP first and select the `chrome-extension` folder containing `manifest.json`. |
| Empty or incomplete library       | Make sure you are signed in, select the right platform, refresh the tab, and rescan.       |
| Model needs to be opened          | Open the model in its workspace, let the 3D viewer load, and rescan.                       |
| Expired link or HTTP 403          | Refresh the workspace and rescan the affected model before retrying.                       |
| Meshy model unavailable           | Wait until generation finishes and the model opens in Meshy.                               |
| Timeout or oversized file         | Retry one model at a time. The request limit is two minutes and the file limit is 512 MB.  |
| Invalid model or missing geometry | Check that the model loads in Tripo or Meshy, then rescan.                                 |
| Interrupted download              | Check the queue, browser download settings, and available disk space.                      |
| Incorrect thumbnail               | Rescan or clear previews in Settings. If the downloaded model is also wrong, report it.    |

If a problem persists, [open an issue](https://github.com/kaikochumi/meshport/issues) with the extension version, browser, platform, steps to reproduce, and any relevant errors. Strip tokens, signed URLs, and private account or model details from logs before sharing.

## Privacy

Meshport reads your Tripo Studio and Meshy libraries through your active browser session. Model inspection and 3D previews run locally inside the extension's sandbox, while preferences, cached library data, and download history stay in browser storage. The update check only fetches public release metadata from GitHub.

Only download models you own or have permission to export, and follow each platform's terms of service.

## Development

Requires Node.js 22.13.0 or newer. CI tests Node.js 22 and 24.

```bash
npm ci
npm run lint
npm run format:check
npm test
npm run test:e2e
```

Browser tests run against simulated platform responses in Microsoft Edge. Set `MESHPORT_EDGE_PATH` if Edge is installed in a custom location.

Additional maintenance commands:

```bash
npm run format
npm run build:vendor
npm run make:fixture
```

[Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [CI](https://github.com/kaikochumi/meshport/actions/workflows/test.yml)

## License

MIT License. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Originally based on [Meshy AI to STL](https://github.com/ChesterTheCatt/meshy-ai-to-stl) by ChesterTheCatt.

<div align="center">
  <a href="https://github.com/kaikochumi/meshport/releases/latest">Releases</a> ·
  <a href="https://github.com/kaikochumi/meshport/issues">Issues</a> ·
  <a href="https://github.com/kaikochumi/meshport">Source code</a>
</div>
