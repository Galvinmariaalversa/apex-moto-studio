import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { colors, motorcycle } from "../.vite/test/bike.js";

const originalDocument = globalThis.document;

function createCanvasStub() {
  return {
    width: 0,
    height: 0,
    getContext() {
      return {
        fillStyle: "",
        font: "",
        fillRect() {},
        fillText() {},
      };
    },
  };
}

describe("bike.ts exports", () => {
  before(() => {
    globalThis.document = { createElement: createCanvasStub };
  });

  after(() => {
    globalThis.document = originalDocument;
  });

  it("exports four valid hex finish colors", () => {
    assert.equal(colors.length, 4);
    for (const hex of colors) {
      assert.match(hex, /^#[0-9a-f]{6}$/i);
    }
  });

  it("batches geometries by material into a THREE.Group for all models", () => {
    for (let model = 0; model < 4; model++) {
      const group = motorcycle(model, 0);
      assert.ok(group instanceof T.Group);
      assert.ok(group.children.length > 0);

      const batchedMaterials = new Set();
      let decalCount = 0;

      for (const child of group.children) {
        assert.ok(child instanceof T.Mesh);
        assert.ok(child.geometry.getAttribute("position").count > 0);
        assert.ok(child.geometry.getAttribute("normal").count > 0);

        if (child.material.transparent && child.material.map) {
          decalCount++;
        } else {
          assert.equal(
            batchedMaterials.has(child.material),
            false,
            `duplicate batched material on model ${model}`,
          );
          batchedMaterials.add(child.material);
          assert.equal(child.geometry.getAttribute("uv"), undefined);
        }

        child.geometry.dispose();
        child.material.map?.dispose();
        child.material.dispose();
      }

      // Cafe (model 2) omits the 4th model-badge decal.
      assert.equal(decalCount, model === 2 ? 3 : 4);
    }
  });

  it("includes the named ignition LED material", () => {
    const group = motorcycle(0, 0);
    const ignitionMesh = group.children.find(
      (child) => child.material?.name === "ignition",
    );
    assert.ok(ignitionMesh, "expected a mesh with ignition material");

    for (const child of group.children) {
      child.geometry.dispose();
      child.material.map?.dispose();
      child.material.dispose();
    }
  });

  it("creates an extra emissive accent batch for the electric model (model 3)", () => {
    const standard = motorcycle(0, 0);
    const electric = motorcycle(3, 0);

    // Electric uses a dedicated MeshBasicMaterial for accent instead of reusing red/black.
    assert.equal(electric.children.length, standard.children.length + 1);

    for (const group of [standard, electric]) {
      for (const child of group.children) {
        child.geometry.dispose();
        child.material.map?.dispose();
        child.material.dispose();
      }
    }
  });

  it("applies the selected finish color and roughness to the paint material", () => {
    colors.forEach((expectedHex, finish) => {
      const group = motorcycle(0, finish);
      const expectedColor = new T.Color(expectedHex).getHex();
      const paintMesh = group.children.find(
        (child) =>
          child.material instanceof T.MeshStandardMaterial &&
          child.material.color.getHex() === expectedColor,
      );
      assert.ok(paintMesh, `expected paint color ${expectedHex}`);
      assert.equal(paintMesh.material.roughness, finish === 0 ? 0.47 : 0.22);

      for (const child of group.children) {
        child.geometry.dispose();
        child.material.map?.dispose();
        child.material.dispose();
      }
    });
  });
});
