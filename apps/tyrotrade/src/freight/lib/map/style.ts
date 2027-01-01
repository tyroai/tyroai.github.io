import type { StyleSpecification } from "maplibre-gl"

export const CARTO_VOYAGER = "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json"

export const CARTO_POSITRON = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"

export const DEFAULT_STYLE = CARTO_VOYAGER

export const RASTER_FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    },
  },
  layers: [
    {
      id: "osm",
      type: "raster",
      source: "osm",
      paint: { "raster-saturation": -0.55, "raster-brightness-min": 0.08 },
    },
  ],
}
