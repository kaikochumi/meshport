import { LoadingManager } from "three";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";

const missingImage =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

export async function fbxForModelTools(buffer) {
  const manager = new LoadingManager();
  const blobs = new Set();
  manager.setURLModifier((url) => {
    if (url.startsWith("blob:")) {
      blobs.add(url);
      return url;
    }
    return url.startsWith("data:image/") ? url : missingImage;
  });

  const imagesReady = new Promise((resolve) => {
    manager.onLoad = resolve;
  });
  const parseTask = "meshport-fbx";
  manager.itemStart(parseTask);
  try {
    const scene = new FBXLoader(manager).parse(buffer, "");
    manager.itemEnd(parseTask);
    await imagesReady;

    const materials = new Set();
    scene.traverse((object) => {
      if (Array.isArray(object.material)) {
        object.material.forEach((material) => materials.add(material));
      } else if (object.material) {
        materials.add(object.material);
      }
    });
    for (const material of materials) {
      for (const [slot, value] of Object.entries(material)) {
        if (value?.isTexture && (!value.image?.width || value.image.src === missingImage)) {
          material[slot] = null;
        }
      }
    }
    return await new GLTFExporter().parseAsync(scene, { binary: true });
  } finally {
    for (const url of blobs) URL.revokeObjectURL(url);
  }
}
