# Floor lighting verification v8

Both images are resized to 1600×900, blurred with Gaussian σ=25px in sRGB, then converted to D65 CIELAB. Measurements cover y=560–899. ΔE uses CIEDE2000.

| Metric | Result | Goal |
|---|---:|---:|
| Mean ΔE00 | 2.37 | ≤6 |
| 95th percentile ΔE00 | 8.79 | ≤12 |
| Max mockup L* gradient | 0.902 L*/px at (939, 593) | — |
| Max render L* gradient | 0.939 L*/px at (829, 561) | ≤1.5× mockup |
| Gradient ratio | 1.041 | ≤1.5 |

Gradient magnitude uses centered differences on blurred L*. Pixels on the image and region boundaries are excluded.

## Lightness profiles

Each cell is mockup / render L* at the specified x coordinate.

| x | y=620 | y=700 | y=780 | y=860 |
|---:|---:|---:|---:|---:|
| 0 | 0.3 / 0.0 | 0.5 / 0.0 | 0.5 / 0.0 | 0.3 / 0.0 |
| 100 | 0.8 / 0.8 | 0.8 / 1.1 | 0.8 / 1.1 | 0.8 / 0.8 |
| 200 | 1.2 / 1.3 | 1.3 / 1.5 | 1.3 / 1.5 | 1.3 / 1.3 |
| 300 | 2.0 / 2.3 | 2.0 / 2.6 | 2.4 / 2.6 | 1.7 / 2.0 |
| 400 | 4.8 / 6.0 | 3.6 / 5.4 | 2.9 / 3.6 | 2.3 / 2.7 |
| 500 | 15.4 / 14.1 | 12.1 / 12.1 | 5.8 / 7.7 | 2.9 / 4.1 |
| 600 | 20.4 / 29.4 | 27.1 / 26.0 | 8.6 / 16.8 | 5.7 / 9.2 |
| 700 | 45.3 / 54.6 | 43.2 / 46.6 | 28.8 / 33.1 | 11.2 / 18.5 |
| 800 | 65.4 / 59.8 | 63.6 / 66.8 | 53.4 / 46.0 | 24.7 / 31.0 |
| 900 | 60.5 / 56.8 | 58.4 / 60.6 | 35.4 / 42.4 | 13.7 / 20.2 |
| 1000 | 23.6 / 37.9 | 33.0 / 40.6 | 20.5 / 20.8 | 7.9 / 13.7 |
| 1100 | 8.1 / 19.8 | 19.2 / 21.9 | 13.5 / 18.4 | 8.2 / 9.5 |
| 1200 | 2.9 / 4.5 | 6.0 / 7.7 | 8.3 / 9.0 | 4.0 / 5.1 |
| 1300 | 1.3 / 1.8 | 2.2 / 2.9 | 3.3 / 4.0 | 2.7 / 3.3 |
| 1400 | 1.0 / 1.0 | 1.2 / 1.5 | 1.6 / 1.8 | 1.3 / 1.6 |
| 1500 | 0.5 / 0.6 | 0.6 / 0.9 | 0.6 / 0.9 | 0.6 / 0.6 |

## Highest-error tiles

Tiles are 100×85px, ranked by mean ΔE00. Coordinates are top-left.

| Tile | Mean ΔE00 |
|---|---:|
| 1000, 560 | 12.0 |
| 600, 560 | 10.3 |
| 800, 560 | 9.9 |
| 900, 560 | 9.1 |
| 700, 560 | 6.2 |
| 700, 815 | 5.6 |
| 500, 560 | 5.4 |
| 900, 645 | 5.3 |

The highest errors lie around y=560, where the mockup and current scene have different letter, beam and shadow placement. The floor map excludes those objects. The shadow silhouette and floor texture remain visibly different.

The frozen p=1 RGB maximum difference is 0 on desktop and mobile. Mobile p=0 and p=0.5 letter bounds are inside 390×844. The compact floor uses the map with a taller foreground projection.

Build passed. Lint passed with the existing postcss.config.mjs warning. The map is 256×144 and approximately 7.3 KB using lossless WebP. Its small size reflects the smooth lighting field.
