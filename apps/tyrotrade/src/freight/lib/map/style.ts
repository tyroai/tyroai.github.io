import type { StyleSpecification } from "maplibre-gl"

// Free, attribution-only light basemap. Pairs well with the frosted-glass overlays.
export const CARTO_VOYAGER = "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json"

export const CARTO_POSITRON = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"

/** Default style for the app. */
export const DEFAULT_STYLE = CARTO_VOYAGER

/**
 * Fallback basemap, used when the vector style above cannot be fetched.
 *
 * Why this exists: the vector style is a style.json on basemaps.cartocdn.com,
 * and when a browser extension, corporate proxy or TLS interceptor blocks that
 * host the fetch fails with status 0. MapLibre then has no layers to draw, so
 * the map renders WHITE while the route, port pins and vessel marker still
 * paint on top — a map that looks broken rather than one that says it failed.
 *
 * This fallback is deliberately built from a different provider AND a simpler
 * mechanism: an inline style object with a raster source, so it needs no
 * style.json round-trip at all. If the first host is blocked, this usually
 * still draws; if everything is blocked, RouteMap surfaces the failure instead
 * of showing an empty white pane.
 */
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
      // Muted so the route line, port pins and vessel marker stay dominant,
      // matching how the vector style reads under the same overlays.
      paint: { "raster-saturation": -0.55, "raster-brightness-min": 0.08 },
    },
  ],
}
