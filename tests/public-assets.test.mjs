import assert from "node:assert/strict";
import { stat, readdir } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";

test("public assets are at most 600 KB, with a 1.5 MB budget for each homepage video", async () => {
  const root = "public";
  for (const file of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || /\.(?:mp4|webm)$/i.test(file.name)) continue;
    const path = join(file.parentPath, file.name);
    assert.ok((await stat(path)).size <= 600_000, path + " exceeds its budget");
  }
  for (const extension of ["mp4", "webm"]) {
    const { size } = await stat(join(root, "videos", "ayurveda-home-preview." + extension));
    assert.ok(size > 0 && size < 1_500_000, extension + " exceeds its budget");
  }
  assert.ok((await stat(join(root, "images", "featured-video-poster.jpg"))).size < 60_000);
});
