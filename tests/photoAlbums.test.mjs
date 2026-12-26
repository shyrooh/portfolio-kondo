import assert from "node:assert/strict";
import { test } from "node:test";
import { photoAlbums } from "../src/lib/photoAlbums.ts";

const locations = [
  { id: "a", name: "同名地域", country: "国A" },
  { id: "b", name: "同名地域", country: "国B" },
  { id: "empty", name: "写真なし", country: "国A" },
];

test("国をまたぐ同名地域をIDで区別し、空の写真集を作らず写真順を維持する", () => {
  const photos = [
    { id: "first", locations: [locations[0], locations[0]] },
    { id: "shared", locations: [locations[0], locations[1]] },
    { id: "other", locations: [locations[1]] },
    { id: "unknown", locations: [] },
  ];
  const albums = photoAlbums(photos, locations);
  assert.deepEqual(
    albums.map((album) => album.location.id),
    ["a", "b"],
  );
  assert.deepEqual(
    albums[0].photos.map((photo) => photo.id),
    ["first", "shared"],
  );
  assert.deepEqual(
    albums[1].photos.map((photo) => photo.id),
    ["shared", "other"],
  );
  assert.equal(albums[0].photos[0], photos[0]);
  assert.equal(photos.length, 4);
  assert.deepEqual(photoAlbums([], locations), []);
  assert.deepEqual(photoAlbums(photos, []), []);
});
