# Procedural GPU Surface Textures

RaktUI includes an orthogonal procedural surface texture engine (`raktui/texture.blood`) that renders rich gradients and optical/tactile finishes directly on the GPU using vertex-colored triangle meshes and vector overlays—with zero external image assets and zero platform-specific fragment shaders.

Try every combination interactively in Bloodpanel under **`drawing/textures`** (**Surface Texture Studio**).

---

## Architecture: `Color × Shape × Surface`

A `raktui.TextureSpec` composes three independent axes:

1. **Color (`TextureHarmony` or `custom_stops`)**:
   - Derives a 5-stop palette (`[bg, c1, c2, c3, c4]`) automatically from your active `Theme` (`Monochromatic`, `Analogous`, `Complementary`, `Accent`), adapting seamlessly between Light and Dark modes, or accepts 5 explicit RGB hex stops in `custom_stops`.
2. **Shape (`GradientShape`)**:
   - `Linear` — directional smooth color sweep.
   - `Radial` — soft luminous focus bloom.
   - `Mesh` — organic 4-anchor multi-stop color field.
   - `Ribbon` — flowing diagonal iridescent wave bands.
3. **Surface (`SurfaceTexture`)** — 10 procedural optical and tactile finishes:
   - `Clean` — pure gradient color field.
   - `RibbedGlass` — vertical fluted glass refraction with specular highlights and Fresnel edges.
   - `Smoke` — soft layered atmospheric haze.
   - `LiquidMetal` — high-contrast chrome reflection ripples.
   - `Halftone` — classic print dot screen scaled by local luminance.
   - `Dither` — ordered Bayer-style retro dithering.
   - `Pixel` — quantized mosaic cells.
   - `Thread` — fine woven textile cross-hatch.
   - `Grain` — subtle analog film speckle.
   - `Silk` — diagonal satin sheen curves.

When `t.effects` is disabled, textures degrade cleanly to a zero-cost solid fill; when `t.motion == .Still`, ambient animation freezes cleanly on frame 0.

---

## Usage

Procedural textures work best on **dedicated artwork panels, welcome/splash cards, creative canvases, and subtle look backgrounds**—while regular app toolbars and headers stay clean and theme-native via `u.panel` + `u.header`.

### 1. Theme-Adaptive Surface (`custom_stops: []`)

Leaving `custom_stops` empty automatically derives a 5-stop palette from your active look and palette (and adapts cleanly between Light and Dark modes):

```blood
let surface = raktui.TextureSpec {
    shape: .Mesh
    surface: .Silk
    harmony: .Analogous
    scale: 1.2
    strength: 0.55
    seed: 6
    radius: 12.0
}

// Standalone procedural canvas (w × h)
raktui.texture_field(mut v, t, "art", 640.0, 260.0, surface)
```

### 2. Inside the Scoped DSL (`u.textured`, `u.hero_textured`)

```blood
u.textured(520.0, 220.0, raktui.TextureSpec.preset("velvet-smoke").with_scrim(0.28), 24.0) { u =>
    u.hero_title("Welcome to RaktUI", "GPU-rendered Blood UI across 25 looks")
}
```

### 3. Direct Container Widget (`raktui.textured_box`)

```blood
raktui.textured_box(mut v, t, "splash", 640.0, 220.0, raktui.TextureSpec.preset("ember-silk").with_scrim(0.30), 24.0) { v =>
    raktui.heading(mut v, t, "h", .Md, "GPU Procedural Surfaces")
}
```

### 4. Built-In Presets

`raktui.TextureSpec.preset(name)` provides curated starting presets (or omit `custom_stops` to stay 100% theme-derived):

| Preset | Shape | Surface | Character |
| --- | --- | --- | --- |
| `"velvet-smoke"` | `Mesh` | `Smoke` | Deep atmospheric violet-teal haze |
| `"ember-silk"` | `Ribbon` | `Silk` | Warm crimson-amber satin sheen |
| `"chrome-mercury"` | `Mesh` | `LiquidMetal` | High-contrast liquid chrome ripples |
| `"riso-halftone"` | `Radial` | `Halftone` | Print-inspired halftone poster gradient |
| `"noir-dither"` | `Linear` | `Dither` | Retro ordered-dither field |
| `"linen-grain"` | `Linear` | `Thread` | Subtle woven paper textile |
| `"cobalt-glass"` | `Mesh` | `RibbedGlass` | Deep cobalt fluted glass refraction |

### 5. Opt-In Look Manner (`Manner.texture`)

Any custom look can opt into a subtle procedural texture on cards or chrome via `Manner.texture` (using lowercase surface slugs: `"clean"`, `"ribbed"`, `"smoke"`, `"metal"`, `"halftone"`, `"dither"`, `"pixel"`, `"thread"`, `"grain"`, `"silk"`). See [docs/theming.md](theming.md) for custom look authoring.
