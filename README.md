<div align="center">
  <img src="docs/banner.png" alt="Meshport" width="840">

  <p>Your 3D library, decoded locally and ready to move.</p>
  <p>Browse, preview, and download models from Tripo Studio and Meshy.</p>

  <p>
    <a href="https://github.com/kaikochumi/meshport/releases/download/v1.2.0/meshport-v1.2.0.zip">
      <img src="docs/download.svg" alt="Download Meshport v1.2.0 (ZIP)" width="330" height="82">
    </a>
  </p>

  <p>Chrome &amp; Edge · Local processing · Batch downloads</p>

  <p>
    <a href="https://github.com/kaikochumi/meshport/releases/latest">Release notes</a> ·
    <a href="https://github.com/kaikochumi/meshport/releases/download/v1.2.0/meshport-v1.2.0.sha256">SHA-256</a> ·
    <a href="#installation">Installation</a> ·
    <a href="#usage">Usage</a> ·
    <a href="#troubleshooting">Help</a>
  </p>
</div>

## Meet Meshport

Meshport brings your Tripo Studio and Meshy libraries into one compact workspace. Search your models, inspect geometry and textures, preview them in 3D, and download them without leaving your browser.

<p align="center">
  <img src="docs/popup.png" alt="Meshport's refreshed library interface" width="380">
</p>

> **New in the current development version:** the improvements below are available in this repository's source. The latest published release is still v1.2.0.

## Meshy Local Decode

**A smarter route from the viewer to your model.** Meshport can detect a `.meshy` asset loaded by the Meshy viewer, associate it with the selected model when the available signals permit, and decode it to GLB locally using a WebAssembly loader in the extension's sandbox.

The model bytes stay in your browser for decoding. Meshport validates the resulting GLB before saving it, and embedded materials and textures remain available when they are present in the decoded file. Open the model in Meshy and wait for its viewer to load before rescanning if the model has no download link.

## Built for the workflow

- **Browse both libraries:** switch between Tripo and Meshy, search by name, and sort by recency or name.
- **Inspect before you download:** preview supported GLB and FBX models locally, orbit and zoom, and check geometry and embedded textures.
- **Keep batches moving:** the queue continues when you close the popup while the browser stays open. Check progress and retry individual failures when you return.
- **A cleaner workspace:** refreshed surfaces, platform accents, and a dedicated action bar keep the controls within reach without covering your library.
- **Access only where needed:** supported platform domains are enabled by default; other HTTPS model hosts require an optional, per-domain permission.

## What's new

The development update introduces Meshy Local Decode, a background batch queue, narrower host permissions, model identity checks, and a redesigned popup. It also improves download progress, GLB validation, and local regression tests.

The [v1.2.0 release notes](https://github.com/kaikochumi/meshport/releases/tag/v1.2.0) describe the latest published release. See the [changelog](CHANGELOG.md) for the current development changes.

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

The current source includes the development changes above. To try them before a new release, download or clone this repository and load its `chrome-extension` folder as an unpacked extension. The ZIP linked below is the published v1.2.0 release and does not include the unreleased changes.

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
4. After starting a batch, you can close the popup while the queue runs. Reopen it to check progress or retry failed items. Single-file downloads still run in the popup.

## Supported formats

| Platform     | Original download                               |
| ------------ | ----------------------------------------------- |
| Tripo Studio | FBX, GLB, or ZIP (depending on the source file) |
| Meshy        | GLB                                             |

Meshport inspects GLB and FBX geometry, including supported models inside ZIP archives. OBJ, STL, glTF, and texture-only conversions are not offered in the popup.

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

Meshport reads your Tripo Studio and Meshy libraries through your active browser session. Model inspection, Meshy decoding, and 3D previews run locally inside the extension's sandbox, while preferences, cached library data, and download history stay in browser storage. The update check only fetches public release metadata from GitHub. Access is limited by default to HTTPS pages on the supported platforms. If a model is hosted on another HTTPS domain, Meshport requests optional access to that domain when needed.

Only download models you own or have permission to export, and follow each platform's terms of service.

## Development

Requires Node.js 22.13.0 or newer. CI tests Node.js 22 and 24.

```bash
npm ci
npm run lint
npm run format:check
npm test
npm run test:e2e
npm run test:e2e:background
```

The background queue keeps running when the popup closes while the browser stays open. If the background process is interrupted, its unfinished item is marked failed for retry.

Browser tests run against simulated platform responses in Microsoft Edge. Set `MESHPORT_EDGE_PATH` if Edge is installed in a custom location.

To run optional regression checks against your own local Meshy files, set `MESHPORT_TEST_MESHY_GLB` to a downloaded GLB and/or `MESHPORT_TEST_MESHY_FILE` to the original viewer `.meshy` file, then run `node --test test/meshy-real.test.mjs`. These files stay on your computer and are not required for the normal test suite. The GLB check validates its container and verifies that the converter can inspect its geometry and extract embedded textures; the `.meshy` check runs the local decoder.

Additional maintenance commands:

```bash
npm run format
npm run build:vendor
npm run make:fixture
```

[Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [CI](https://github.com/kaikochumi/meshport/actions/workflows/test.yml)

## License

Meshport is licensed under MIT. Bundled third-party components may be subject to their own terms. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

<div align="center">
  <a href="https://github.com/kaikochumi/meshport/releases/latest">Releases</a> ·
  <a href="https://github.com/kaikochumi/meshport/issues">Issues</a> ·
  <a href="https://github.com/kaikochumi/meshport">Source code</a>
</div>
