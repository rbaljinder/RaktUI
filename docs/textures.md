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

### 1. Inside the Scoped DSL (`u.hero_textured`, `u.textured`)

`u.hero_textured` measures its container width automatically, composites a contrast `scrim` behind foreground controls, and pairs cleanly with frosted `u.segmented`:

```blood
u.hero_textured(92.0, raktui.TextureSpec.preset("cobalt-glass").with_scrim(0.32).with_radius(12.0), 18.0) { u =>
    u.between { u =>
        u.heading("Regional Dispatch Console", .Md)
        u.actions { u =>
            u.segmented(["US-West", "US-Central", "US-East"], s.zone, true) { i => .Region(i) }
            u.primary("New Crew", .NewCrew, raktui.icons.PLUS)
        }
    }
}
```

For theme-adaptive heroes that automatically match whatever look & palette the user chooses (for example deep cobalt in `lumen/cobalt` and volcanic ember in `brimstone`), omit `custom_stops`:

```blood
let hero = raktui.TextureSpec {
    shape: .Mesh
    surface: .RibbedGlass
    harmony: .Analogous
    scale: 1.15
    strength: 0.72
    seed: 6
    scrim: 0.34
    radius: 12.0
}
```

### 2. Direct Widget Calls (`raktui.texture_field`, `raktui.textured_box`)

```blood
// Standalone procedural canvas of fixed size (w × h)
raktui.texture_field(mut v, t, "bg", 640.0, 240.0, raktui.TextureSpec.preset("aurora-silk"))

// Container with automatic scrim and foreground child layout
raktui.textured_box(mut v, t, "banner", 640.0, 140.0, raktui.TextureSpec.preset("noir-metal").with_scrim(0.35), 20.0) { v =>
    raktui.heading(mut v, t, "h", .Md, "GPU Procedural Surfaces")
}
```

### 3. Built-In Presets

`raktui.TextureSpec.preset(name)` provides curated starting presets:

| Preset | Shape | Surface | Character |
| --- | --- | --- | --- |
| `"cobalt-glass"` | `Mesh` | `RibbedGlass` | Deep cobalt fluted architectural glass |
| `"sunset-ribbon"` | `Ribbon` | `Grain` | Warm coral-amber film-grained ribbon |
| `"aurora-silk"` | `Mesh` | `Silk` | Emerald-teal satin sheen |
| `"noir-metal"` | `Radial` | `LiquidMetal` | Dark obsidian liquid chrome |
| `"riso-halftone"` | `Linear` | `Halftone` | Print-inspired halftone poster gradient |
| `"cyber-dither"` | `Mesh` | `Dither` | Retro ordered-dither neon field |

### 4. Opt-In Look Manner (`Manner.texture`)

Any custom look can opt into a subtle procedural texture on cards or chrome via `Manner.texture` (using lowercase surface slugs: `"clean"`, `"ribbed"`, `"smoke"`, `"metal"`, `"halftone"`, `"dither"`, `"pixel"`, `"thread"`, `"grain"`, `"silk"`). See [docs/theming.md](theming.md) for custom look authoring.
