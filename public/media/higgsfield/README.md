# Cinematic media library

All assets here are **car-agnostic** (zero vehicles in frame) so any owner photo can sit on top of
them.

| Scene | Video | Poster | Used by |
| --- | --- | --- | --- |
| Launch boot | `intro-boot.mp4` | `hero-showroom-poster.jpg` | `IntroSplash.tsx`: once per session, iris out to hero |
| Obsidian showroom | `hero-showroom.mp4` | `hero-showroom-poster.jpg` | Landing hero, garage reveal base, auth |
| Door reveal | `garage-door-reveal.mp4` | `garage-door-reveal-poster.jpg` | `GarageRevealStage.tsx`: scrubbed by scroll progress |
| Tuning atelier | `tuning-studio.mp4` | `tuning-studio-poster.jpg` | Landing media/tuning band |
| Nocturnal telemetry | `telemetry-drive.mp4` | `telemetry-drive-poster.jpg` | Landing telemetry band |

## Garage door reveal

`GarageRevealStage.tsx` scrubs `garage-door-reveal.mp4` by setting `video.currentTime` from the same
spring that drives the owner photo: 0 → fully open across the first 55% of scroll, then the photo
fades in over `[0.5, 0.74]`. The Garage tab uses the same path with a 1.4-second automatic reveal
instead of scroll.

If the clip is missing or fails to decode, the component falls back to the CSS composite: the door
plate (`public/media/garage/garage-door.jpg`) slides up with `translateY`. No car appears in any
backdrop, so any owner photo composites cleanly.

- 1920×1080, H.264, 8-second seamless ambient loops, silent.
- Synthesized from AI-generated car-free studio plates with a slow sinusoidal zoom so the first
  and last frames match.
- Every clip is remuxed with `-movflags +faststart`; each has a matching poster JPEG for zero-flicker
  first paint and instant caching by the PWA service worker.
