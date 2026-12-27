import type { Location, Photo } from "./microcms";

export function photoAlbums(photos: Photo[], locations: Location[]) {
  return locations
    .map((location) => ({
      location,
      photos: photos.filter((photo) =>
        photo.locations.some((entry) => entry.id === location.id),
      ),
    }))
    .filter((album) => album.photos.length > 0);
}

export type PhotoAlbum = ReturnType<typeof photoAlbums>[number];
