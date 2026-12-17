import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BIKES,
  BikeModelId,
  CHAPTERS,
  Chapter,
  LIGHTS,
  LightMode,
  PAINTS,
  PaintId,
} from "../.vite/test/data/bikes.js";
import { colors } from "../.vite/test/bike.js";

describe("src/data/bikes.ts catalog", () => {
  it("defines unique BikeModelIds matching BIKES", () => {
    const modelIds = Object.values(BikeModelId);
    assert.equal(BIKES.length, modelIds.length);

    const seenIds = new Set();
    for (const bike of BIKES) {
      assert.ok(modelIds.includes(bike.id), `unexpected model id ${bike.id}`);
      assert.equal(
        seenIds.has(bike.id),
        false,
        `duplicate model id ${bike.id}`,
      );
      seenIds.add(bike.id);
    }
  });

  it("gives every bike valid non-empty labels, specs, and paint IDs", () => {
    const paintIds = new Set(Object.values(PaintId));

    for (const bike of BIKES) {
      assert.ok(bike.name.length > 0);
      assert.ok(bike.suffix.length > 0);
      assert.ok(bike.type.length > 0);
      assert.ok(paintIds.has(bike.paint), `invalid paint id ${bike.paint}`);

      const { power, torque, weight, zeroToHundred, redline } = bike.spec;
      for (const value of [power, torque, weight, zeroToHundred, redline]) {
        assert.equal(typeof value, "number");
        assert.ok(Number.isFinite(value) && value > 0);
      }
    }
  });

  it("matches PAINTS length to PaintId and bike.ts colors", () => {
    assert.equal(PAINTS.length, Object.values(PaintId).length);
    assert.equal(PAINTS.length, colors.length);
    for (const label of PAINTS) {
      assert.ok(label.length > 0);
    }
  });

  it("defines CHAPTERS and LIGHTS with unique IDs and non-empty labels", () => {
    const chapterIds = Object.values(Chapter);
    assert.equal(CHAPTERS.length, chapterIds.length);
    assert.deepEqual(
      CHAPTERS.map((c) => c.id),
      chapterIds,
    );
    for (const chapter of CHAPTERS) {
      assert.ok(chapter.label.length > 0);
    }

    const lightIds = Object.values(LightMode);
    assert.equal(LIGHTS.length, lightIds.length);
    assert.deepEqual(
      LIGHTS.map((l) => l.id),
      lightIds,
    );
    for (const light of LIGHTS) {
      assert.ok(light.label.length > 0);
    }
  });
});
