<div align="center">
  <img src="docs/banner.png" alt="Meshport" width="840">

  <p>Browse, inspect and download your 3D models from Tripo Studio and Meshy.</p>

  <a href="https://github.com/kaikochumi/meshport/releases/download/v1.2.0/meshport-v1.2.0.zip"><img src="https://img.shields.io/badge/DOWNLOAD_MESHPORT-v1.2.0-C9F75A?style=for-the-badge&amp;logo=github&amp;logoColor=white&amp;labelColor=151713" alt="Download Meshport v1.2.0 ZIP"></a>

  <p>Chrome &amp; Edge · Free and open source</p>

  <p><a href="https://github.com/kaikochumi/meshport/releases/latest">Latest release</a> · <a href="#installation">Installation</a> · <a href="#usage">Usage</a> · <a href="#troubleshooting">Help</a></p>
</div>

---

## Overview

Meshport is a browser extension for managing 3D assets from your Tripo Studio and Meshy workspaces. It works with your existing signed-in session, lets you inspect models before saving them, and downloads the original files supplied by the platform.

![Meshport interface](docs/popup.png)

## Features

- Browse, search and sort models from either supported workspace.
- Inspect mesh geometry, triangle counts and embedded textures.
- Rotate and zoom GLB and FBX models in a local 3D preview.
- Select multiple assets for batch downloads and retry failed items individually.
- Review download history and check for extension updates.

## What's new in v1.2.0

The download workflow now focuses on preserving original model files instead of converting them. This release also adds FBX inspection, including supported files inside ZIP archives, and improves preview orientation, dense geometry rendering and download reliability.

[Full release notes](https://github.com/kaikochumi/meshport/releases/tag/v1.2.0) · [Changelog](CHANGELOG.md)

## See it in action

### Browse and inspect

![Library and inspection demonstration](docs/library-demo.gif)

### Batch downloads

![Batch download demonstration](docs/batch-demo.gif)

> Demonstrations use sample assets in a test environment and may show an earlier interface.

## Installation

1. [Download Meshport v1.2.0](https://github.com/kaikochumi/meshport/releases/download/v1.2.0/meshport-v1.2.0.zip) and extract the ZIP to a permanent folder.
2. Open `chrome://extensions` or `edge://extensions` in your browser.
3. Enable **Developer mode** and select **Load unpacked**.
4. Select the extracted `chrome-extension` directory (the folder containing `manifest.json`).
5. Pin Meshport, sign in to your workspace and refresh the tab.

To update, download the [latest release](https://github.com/kaikochumi/meshport/releases/latest), replace the contents of the installed extension directory and click **Reload** on the browser's extensions page. Refresh the workspace tab afterward.

## Usage

| Platform | Workspace |
| --- | --- |
| Tripo Studio | [Open Tripo Studio](https://studio.tripo3d.ai) and go to My Assets. |
| Meshy | [Open Meshy](https://www.meshy.ai/workspace) and access your workspace. |

1. Choose the matching platform in Meshport and rescan the library.
2. Select an asset. Use **Inspect** or **Model tools → 3D preview** to examine it.
3. Select **Download** for a single file, or select multiple models and start the export queue.
4. Leave the popup open while downloads finish. Retry failed items from the queue when needed.

## Supported formats

| Platform | Original download |
| --- | --- |
| Tripo Studio | FBX, GLB or ZIP, depending on the source file |
| Meshy | GLB |

Meshport can inspect GLB and FBX geometry, including supported models stored inside ZIP archives. It does not offer OBJ, STL, glTF or texture-only conversion in v1.2.0.

## Troubleshooting

| Issue | Solution |
| --- | --- |
| Extension fails to load | Extract the archive and select the folder containing `manifest.json`. |
| Empty or incomplete library | Verify your session, select the right platform, refresh and rescan. |
| Model needs to be opened | Open the model in its workspace, let the viewer load and rescan. |
| Expired link or HTTP 403 | Refresh the workspace and rescan the affected model before retrying. |
| Meshy model unavailable | Wait until generation completes and the model can be opened. |
| Timeout or oversized file | Retry one asset at a time; the request limit is two minutes and the file limit is 512 MB. |
| Invalid model or missing geometry | Confirm that the model opens in its original workspace and rescan. |
| Interrupted download | Check the queue, browser download settings and available storage. |
| Incorrect thumbnail | Rescan or clear previews in Settings. If the downloaded model is also incorrect, report the issue. |

If a problem persists, [open an issue](https://github.com/kaikochumi/meshport/issues) with the extension version, browser, platform, steps to reproduce and relevant errors. Remove tokens, signed URLs and private account or model details from logs before sharing.

## Privacy

Meshport uses the current browser session to access supported workspaces. Model previews and inspection are handled locally in the extension's sandbox. Preferences, cached library information and download history are stored in the browser. Update checks retrieve public release information from GitHub.

Only export assets you own or are authorized to download. Follow the terms of the supported platforms.

## Development

Requires Node.js 22.13.0 or newer. CI covers Node.js 22 and 24.

```bash
npm ci
npm run lint
npm run format:check
npm test
npm run test:e2e
```

The browser tests use simulated platform responses in Microsoft Edge. Set `MESHPORT_EDGE_PATH` if Edge is installed in a custom location.

Additional maintenance commands:

```bash
npm run format
npm run build:vendor
npm run make:fixture
```

[Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [CI](https://github.com/kaikochumi/meshport/actions/workflows/test.yml)

## License

Released under the [MIT License](LICENSE). Dependency notices are available in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

The original exporter work was based on [Meshy AI to STL](https://github.com/ChesterTheCatt/meshy-ai-to-stl) by ChesterTheCatt.

---

<div align="center">
  <a href="https://github.com/kaikochumi/meshport/releases/latest">Releases</a> · <a href="https://github.com/kaikochumi/meshport/issues">Issues</a> · <a href="https://github.com/kaikochumi/meshport">Source code</a>
</div>
