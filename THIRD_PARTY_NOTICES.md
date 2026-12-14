# Third-party notices

`chrome-extension/vendor/tripo_loader.js` contains code from these packages:

- `@gltf-transform/core` and `@gltf-transform/extensions` by Don McCurdy, MIT License.
- `meshoptimizer` by Arseny Kapoulkine, MIT License.

`chrome-extension/vendor/fbx_loader.js` bundles three.js and its embedded fflate library. Both are MIT licensed.

`gltfpack`, used by `tools/make-fixture.mjs`, and `esbuild`, used by `tools/build-vendor.mjs`, are MIT licensed build tools. They are not part of the extension.

MIT License

Copyright (c) 2024 Don McCurdy
Copyright (c) 2016-2026 Arseny Kapoulkine
Copyright (c) 2010-2026 three.js authors
Copyright (c) 2026 Arjun Barrett

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Meshy viewer decoding follows the approach in https://github.com/ChesterTheCatt/meshy-ai-to-stl. `chrome-extension/vendor/mesh_loader.js` and `mesh_loader.wasm` are Meshy resources retrieved from `https://www.meshy.ai/pt-BR/resource/decrypt/` on 2026-12-14; they are not covered by the MIT notice above.
