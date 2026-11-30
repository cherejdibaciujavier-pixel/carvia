# CarVia · Higgsfield media prompts

Car-agnostic cinematic loops power the landing hero, the signature garage-door reveal and the
telemetry band. Every prompt explicitly contains **zero vehicles**: each user supplies their own
car photo, so no backdrop can show someone else's silhouette.

The Higgsfield generation integration was not available in the build session. The delivered
`hero-showroom.mp4`, `tuning-studio.mp4` and `telemetry-drive.mp4` are synthesized from AI-generated,
car-free studio plates (a slow seamless zoom + grade, 1920×1080, 8 s, H.264, silent).

`garage-door-reveal.mp4` is **not generated**. The scroll reveal currently composites the empty
showroom loop with `public/media/garage/garage-door.jpg` and a CSS sectional door. To replace it,
generate the clip with the prompt below and save it as
`public/media/higgsfield/garage-door-reveal.mp4`, then swap the video source in
`src/components/garage/GarageRevealStage.tsx`.

## Shared settings

| Setting | Value |
| --- | --- |
| Model | Seedance 2.5 — Text to Video (`bytedance/seedance-2.5/text-to-video`) |
| Duration | 5 s (or 8 s if available) |
| Resolution | 1080p preferred, 720p minimum |
| Aspect ratio | 16:9 |
| Output | MP4 (H.264), silent, seamless loop |
| Audio | Off |

**Negative prompt (all four):** cars, vehicles, automobile, motorcycle, truck, reflective car
body, steering wheel, dashboard, wheels, tyres, people, hands, text, logos, badges, watermark,
cuts, camera shake, flicker.

Keep the camera move slow and continuous, with the first and last frame close enough to loop
without a visible seam. For the door clip, the opening motion must be monotonic so scroll scrubbing
feels physical.

---

## 01 · Hero showroom

**File:** `public/media/higgsfield/hero-showroom.mp4`  
**Poster:** `hero-showroom-poster.jpg`

```text
Ultra-luxury empty automotive showroom at night, obsidian black architectural interior, vast polished wet concrete floor with mirror reflections, long volumetric overhead light beams cutting through faint atmospheric haze, dark ribbed concrete walls with vertical fins, thin electric cyan light strip tracing the floor perimeter, slow continuous dolly-in camera movement at human height, high contrast, deep blacks, anamorphic lens, photorealistic architectural cinematography, no cars, no vehicles, no people, no text, no logos.
```

## 02 · Garage door reveal

**File:** `public/media/higgsfield/garage-door-reveal.mp4`  
**Poster:** `garage-door-reveal-poster.jpg`

```text
Cinematic low-angle dolly-in camera approaching a sleek modern obsidian-black aluminum and frosted-glass architectural garage door, subtle electric cyan LED edge lighting tracing the door frame, the segmented door smoothly slides upward, warm and cyan volumetric showroom light spilling across wet reflective concrete into a completely empty luxury garage interior, atmospheric haze, slow steady forward camera move, deep blacks, anamorphic lens, photorealistic architectural cinematography, no cars, no vehicles, no people, no text, no logos.
```

## 03 · Tuning studio

**File:** `public/media/higgsfield/tuning-studio.mp4`  
**Poster:** `tuning-studio-poster.jpg`

```text
Abstract dark luxury tuning atelier surface, macro detail of carbon fibre weave beside brushed titanium geometric panels, dramatic electric cyan rim light along one edge and warm amber rim light along the opposite edge, a slow specular light sweep travelling across the metal, deep obsidian black background, shallow depth of field, slow steady lateral camera dolly with subtle rack focus, high contrast, photorealistic product cinematography, no cars, no wheels, no vehicles, no people, no text, no logos.
```

## 04 · Telemetry drive

**File:** `public/media/higgsfield/telemetry-drive.mp4`  
**Poster:** `telemetry-drive-poster.jpg`

```text
Abstract high-speed nocturnal highway light trails rushing through deep obsidian space, long red and white streaks converging toward a distant vanishing point, aerodynamic wind-tunnel laser lines pulling through atmospheric fog, subtle motion blur, moody teal and amber highlights, slow forward camera push, cinematic long-exposure motion perspective, photorealistic, no cars, no vehicles, no people, no text, no logos.
```

---

## Poster fallbacks

Posters are 1920×1080-class JPEGs served from the same folder. `<video>` elements use
`poster`, `autoPlay`, `loop`, `muted`, `playsInline` and `preload="auto"`, so the stage paints
instantly and never flashes a black frame.

## Swapping a clip

1. Generate in Higgsfield with the prompt and negative prompt above.
2. Export MP4 (H.264), silent, 16:9.
3. Overwrite `public/media/higgsfield/<name>.mp4`.
4. Optionally export a matching frame as `<name>-poster.jpg`.
5. Rebuild: `npm run build`.
