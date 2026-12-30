// HarfBuzz + FreeType + Fontconfig text for ui on Linux (pkg/ui/linux/text_linux.c): TextRuns
// shaped into 32-byte GlyphInst against one R8 2048x2048 atlas in 4 subpixel bins, the same
// instances, clip rects and layout rules metal_mac.m makes with CoreText (single lines centred on
// their rect with an ellipsis when they overflow it, and runs taller than 2.2 lines wrapped at
// 1.0 times the face's line height with no paragraph spacing).
#define _POSIX_C_SOURCE 200809L
#include "ui_linux.h"
#include "../ui_ime.h"
#include "../ui_clips.h"
#if UI_LINUX_HAS_TEXT
UI_LINUX_DEP_LIB("harfbuzz");
UI_LINUX_DEP_LIB("fontconfig");
UI_LINUX_DEP_LIB("freetype");
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <fontconfig/fontconfig.h>
#include "fc_linux.h"
#include <ft2build.h>
#include FT_FREETYPE_H
#include FT_TRUETYPE_TABLES_H
#include <hb.h>
#include <hb-ft.h>
#include "parts_linux.h"
#include "hb_linux.h"

#define FONT_CACHE   96u
// The glyph map is open-addressed; GLYPH_BITS sizes it, a power of two.
#define GLYPH_BITS   14u
#define GLYPH_CAP    (1u << GLYPH_BITS)
#define SHAPE_INIT_CAP 4096u
#define SHAPE_CACHE_SETS       128u
#define SHAPE_CACHE_WAYS       4u
#define SHAPE_CACHE_CAP        (SHAPE_CACHE_SETS * SHAPE_CACHE_WAYS)
#define SHAPE_CACHE_MAX_BYTES  512u
#define SHAPE_CACHE_MAX_GLYPHS 256u
_Static_assert((SHAPE_CACHE_SETS & (SHAPE_CACHE_SETS - 1u)) == 0u, "SHAPE_CACHE_SETS must be power of two");
_Static_assert(SHAPE_CACHE_MAX_GLYPHS <= SHAPE_INIT_CAP, "SHAPE_CACHE_MAX_GLYPHS must fit SHAPE_INIT_CAP");
#define PATH_CAP     1024u
// Largest glyph that fits an empty atlas with its 1 px border under `shelf + dim + 1 < UI_ATLAS_DIM`,
// so an oversized glyph is cached empty instead of triggering an atlas_full reset every frame.
#define GLYPH_MAX_PX        (UI_ATLAS_DIM - 3u)
// Above 128 px, keep one raster per glyph instead of four subpixel bins (matches metal_mac.m).
#define GLYPH_SINGLE_BIN_PX 128u
// The fallback face takes the slot after the last registrable one.
#define FALLBACK_SLOT UI_FACE_SLOTS
// RaktUI: and what was found for letters those lack, the slots after that.
#define FOUND_SLOT (UI_FACE_SLOTS + 1u)

// Where a face slot's glyphs come from: a font file and the face inside it.
typedef struct {
    char path[PATH_CAP];
    int  index;
    bool set;
} FaceFile;

// One face at one pixel size. key is (slot << 16) | (pixel size in quarter pixels).
typedef struct {
    uint32_t   key;
    FT_Face    ft;
    hb_font_t *hb;
    float      ascent_px;
    float      descent_px;
    float      line_px;
    // RaktUI: the letters' own ascent and descent in whole pixels, which a line's leading is shared around.
    float      own_asc, own_desc;
    float      cap_px;
    uint64_t   last_use;
    bool       used;
} SizedFont;

typedef struct {
    uint64_t key;
    uint16_t x, y, w, h;
    int16_t  bx, by;
    bool     used;
} GlyphEntry;

// One shaped glyph: its id in its font (PART_OWN, PART_SPARE or a found one), its advance and offsets in pixels. RaktUI: they are kept
// in the order they are read, and 'level' says which way they run.
typedef struct {
    uint32_t gid;
    uint32_t cluster;
    float    adv, dx, dy;
    int16_t  font;
    uint8_t  level;
    bool     fb;
    bool     blank;
} Shaped;

// One cached shaped run: keyed by (font_key, fb_key, byte_len, bytes[0..byte_len]).
// `buf` holds a single allocation: `glyph_count` `Shaped` records followed by `byte_len` UTF-8 bytes.
typedef struct {
    uint64_t hash;
    uint64_t last_use;
    uint32_t font_key;
    uint32_t fb_key;
    uint32_t byte_len;
    uint32_t glyph_count;
    float    width_px;
    void    *buf;
    bool     used;
    // RaktUI: see UiText.
    uint8_t  base;
    bool     turned;
} ShapeEntry;

static inline const Shaped *shape_entry_glyphs(const ShapeEntry *e) {
    return (const Shaped *)e->buf;
}

static inline const uint8_t *shape_entry_bytes(const ShapeEntry *e) {
    return (const uint8_t *)e->buf + (size_t)e->glyph_count * sizeof(Shaped);
}

struct UiText {
    FT_Library   ft;
    float        scale;
    FaceFile     faces[UI_FACE_SLOTS];
    FaceFile     fallback;
    SizedFont    fonts[FONT_CACHE];
    uint64_t     clock;
    GlyphEntry   glyphs[GLYPH_CAP];
    uint8_t     *atlas;
    uint32_t     shelf_x, shelf_y, shelf_h;
    uint32_t     dirty_y0, dirty_y1;
    // Set when a glyph did not fit: ui_text_begin_frame starts the atlas over.
    bool         atlas_full;
    hb_buffer_t *buf;
    Shaped      *shaped;
    uint32_t     shaped_cap;
    ShapeEntry   shapes[SHAPE_CACHE_CAP];
    TextParts    cut;
    // The size of the run being shaped, whether anything in it runs from right to left, and the order its glyphs are drawn in.
    uint16_t     size_now;
    uint8_t      base;
    bool         turned;
    uint32_t    *order;
};

static float srgb_to_lin(uint8_t c) {
    float s = (float)c / 255.0f;
    return s <= 0.04045f ? s / 12.92f : powf((s + 0.055f) / 1.055f, 2.4f);
}

// The Fontconfig weight of system weight w (0 regular, 1 medium, 2 semibold, 3 bold).
static int fc_weight(uint32_t w) {
    return w == 0 ? FC_WEIGHT_REGULAR : (w == 1 ? FC_WEIGHT_MEDIUM : (w == 2 ? FC_WEIGHT_SEMIBOLD : FC_WEIGHT_BOLD));
}

static bool fc_find_family(const char *name, int weight, bool exact, FaceFile *out) {
    if (!ui_fc_find_family(name, weight, exact,
                           out->path, sizeof(out->path), &out->index, NULL)) {
        return false;
    }
    out->set = true;
    return true;
}

static void forget_glyphs(UiText *t) {
    memset(t->glyphs, 0, sizeof(t->glyphs));
    memset(t->atlas, 0, (size_t)UI_ATLAS_DIM * UI_ATLAS_DIM);
    t->shelf_x = 1; t->shelf_y = 1; t->shelf_h = 0;
    t->dirty_y0 = 0; t->dirty_y1 = UI_ATLAS_DIM;
    t->atlas_full = false;
}

static void forget_shapes(UiText *t) {
    for (uint32_t i = 0; i < SHAPE_CACHE_CAP; i++) {
        free(t->shapes[i].buf);
    }
    memset(t->shapes, 0, sizeof(t->shapes));
}

static void drop_font(SizedFont *f) {
    if (f->hb) hb_font_destroy(f->hb);
    if (f->ft) FT_Done_Face(f->ft);
    memset(f, 0, sizeof(*f));
}

UiText *ui_text_create(float scale) {
    UiText *t = calloc(1, sizeof(UiText));
    if (!t) return NULL;
    t->atlas = calloc((size_t)UI_ATLAS_DIM * UI_ATLAS_DIM, 1);
    t->buf = hb_buffer_create();
    if (!t->atlas || !hb_buffer_allocation_successful(t->buf) || FT_Init_FreeType(&t->ft) != 0 || !FcInit()) {
        ui_text_destroy(t);
        return NULL;
    }
    t->scale = (isfinite(scale) && scale >= 0.25f) ? scale : 1.0f;
    for (uint32_t w = 0; w < 4; w++) fc_find_family("sans-serif", fc_weight(w), false, &t->faces[w]);
    fc_find_family("monospace", FC_WEIGHT_REGULAR, false, &t->faces[UI_FACE_MONO]);
    fc_find_family("sans-serif", FC_WEIGHT_LIGHT, false, &t->faces[UI_FACE_LIGHT]);
    fc_find_family("monospace", FC_WEIGHT_REGULAR, false, &t->faces[UI_FACE_TABULAR_MONO]);
    if (!fc_find_family("DejaVu Sans", FC_WEIGHT_REGULAR, true, &t->fallback) &&
        !fc_find_family("Noto Sans", FC_WEIGHT_REGULAR, true, &t->fallback)) {
        t->fallback = t->faces[0];
    }
    if (!t->faces[0].set) {
        fprintf(stderr, "ui text: Fontconfig found no sans-serif face\n");
        ui_text_destroy(t);
        return NULL;
    }
    forget_glyphs(t);
    return t;
}

void ui_text_destroy(UiText *t) {
    if (!t) return;
    for (uint32_t i = 0; i < FONT_CACHE; i++) {
        if (t->fonts[i].used) drop_font(&t->fonts[i]);
    }
    if (t->buf) hb_buffer_destroy(t->buf);
    if (t->ft) FT_Done_FreeType(t->ft);
    parts_free(&t->cut);
    free(t->shaped);
    free(t->order);
    free(t->atlas);
    forget_shapes(t);
    free(t);
}

void ui_text_set_scale(UiText *t, float scale) {
    if (!t || !isfinite(scale) || scale < 0.25f || scale == t->scale) return;
    // Faces are sized in pixels, and glyphs rasterized at the old scale would draw at the wrong size.
    t->scale = scale;
    for (uint32_t i = 0; i < FONT_CACHE; i++) {
        if (t->fonts[i].used) drop_font(&t->fonts[i]);
    }
    t->atlas_full = true;
    forget_shapes(t);
}

bool ui_text_begin_frame(UiText *t) {
    if (!t || !t->atlas_full) return false;
    forget_glyphs(t);
    return true;
}

bool ui_text_register_face(UiText *t, uint32_t face, const uint8_t *spec, uint64_t spec_len, uint32_t weight) {
    if (!t || face < UI_FACE_USER || face >= UI_FACE_SLOTS || !spec || spec_len == 0 || spec_len >= PATH_CAP) return false;
    if (memchr(spec, 0, (size_t)spec_len) != NULL) return false;
    char name[PATH_CAP];
    memcpy(name, spec, (size_t)spec_len);
    name[spec_len] = 0;
    FaceFile found = { .set = false };
    if (memchr(name, '/', (size_t)spec_len)) {
        // A spec with a slash is a font file; it counts only when FreeType opens a face in it.
        FT_Face probe = NULL;
        if (FT_New_Face(t->ft, name, 0, &probe) == 0) {
            FT_Done_Face(probe);
            snprintf(found.path, sizeof(found.path), "%s", name);
            found.set = true;
        }
    } else {
        int w = fc_weight(weight > 3 ? 3 : weight);
        if (ui_fc_resolve_name(name, w, found.path, sizeof(found.path), &found.index, NULL)) {
            found.set = true;
        }
    }
    // Whatever the slot held before, no glyph or sized face made from it is used again.
    for (uint32_t i = 0; i < FONT_CACHE; i++) {
        if (t->fonts[i].used && (t->fonts[i].key >> 16) == face) drop_font(&t->fonts[i]);
    }
    t->atlas_full = true;
    forget_shapes(t);
    t->faces[face] = found;
    return found.set;
}

// RaktUI: the line height, in ems, that a cut of RaktUI's is named for (family_weight_features_tracking_line_italic.ttf, in
// thousandths), 0 where that is left to the font, and -1 for any other file. The font's own numbers are whole units, rounded up: a
// line comes out a fraction of a pixel too tall, and forty lines one pixel.
static float told_line(const char *path) {
    const char *name = path ? strrchr(path, '/') : NULL;
    int track = 0, line = 0;
    char italic = 0;
    if (!name || sscanf(name + 1, "%*[^_]_%*[^_]_%*[^_]_%d_%d_%c.ttf", &track, &line, &italic) != 3) return -1.0f;
    return (float)line / 1000.0f;
}

// Slot 'slot' at 'size_milli', made on first use and kept in a small LRU; a slot nobody filled
// is the regular sans.
static SizedFont *get_font(UiText *t, uint32_t slot, uint16_t size_milli) {
    // A zero size is the invalid/non-positive sentinel: draw nothing, never clamp up to 6 pt.
    if (!t || size_milli == 0u) return NULL;
    const FaceFile *ff;
    FaceFile found;
    if (slot >= FOUND_SLOT) {
        if (slot - FOUND_SLOT >= t->cut.found_n) return NULL;
        const FoundFont *from = &t->cut.found[slot - FOUND_SLOT];
        memcpy(found.path, from->path, sizeof(found.path));
        found.index = from->index;
        ff = &found;
    } else if (slot == FALLBACK_SLOT) {
        ff = &t->fallback;
    } else {
        if (slot >= UI_FACE_SLOTS || !t->faces[slot].set) slot = 0;
        ff = &t->faces[slot];
    }
    float pt = (float)size_milli / 64.0f;
    if (pt < 6.0f) pt = 6.0f;
    // RaktUI: sizes in 1/32 pixel, not 1/4, so a run is as wide as the same text in a browser.
    float q4 = roundf(pt * t->scale * 32.0f);
    uint32_t px_q4 = q4 < 192.0f ? 192u : (q4 > 65535.0f ? 65535u : (uint32_t)q4);
    uint32_t key = (slot << 16) | px_q4;
    uint32_t free_ix = FONT_CACHE, cold = FONT_CACHE;
    for (uint32_t i = 0; i < FONT_CACHE; i++) {
        SizedFont *f = &t->fonts[i];
        if (f->used && f->key == key) {
            f->last_use = ++t->clock;
            return f;
        }
        if (!f->used) {
            if (free_ix == FONT_CACHE) free_ix = i;
        } else if (cold == FONT_CACHE || f->last_use < t->fonts[cold].last_use) {
            cold = i;
        }
    }
    // Evicting a sized face leaves the atlas alone: a raster stays keyed by slot, size and glyph,
    // and the face made again for that key is the same face.
    SizedFont *f = &t->fonts[free_ix < FONT_CACHE ? free_ix : cold];
    if (f->used) drop_font(f);
    FT_Face face = NULL;
    if (FT_New_Face(t->ft, ff->path, ff->index, &face) != 0) return NULL;
    if (FT_Set_Char_Size(face, 0, (FT_F26Dot6)(px_q4 * 2u), 72, 72) != 0) {
        FT_Done_Face(face);
        return NULL;
    }
    hb_font_t *hb = hb_ft_font_create_referenced(face);
    if (!hb) {
        FT_Done_Face(face);
        return NULL;
    }
    f->key = key;
    f->ft = face;
    f->hb = hb;
    // RaktUI: as the font has them, not rounded up to whole pixels, so ten lines are ten line heights tall.
    float em_px = (float)px_q4 / 32.0f / (float)(face->units_per_EM > 0u ? face->units_per_EM : 1000u);
    f->ascent_px = (float)face->ascender * em_px;
    f->descent_px = -(float)face->descender * em_px;
    f->line_px = fmaxf((float)face->height * em_px, f->ascent_px + f->descent_px);
    float cap_px = 0.0f;
    const TT_OS2 *os2 = (const TT_OS2 *)FT_Get_Sfnt_Table(face, FT_SFNT_OS2);
    bool win = os2 && os2->usWinAscent > 0u;
    f->own_asc = roundf(win ? (float)os2->usWinAscent * em_px : f->ascent_px);
    f->own_desc = roundf(win ? (float)os2->usWinDescent * em_px : f->descent_px);
    // RaktUI: Chromium on Linux sets the words of an installed face a pixel higher where its descent was
    // rounded down, and of a web font or Liberation Sans not. Our cuts of the installed ones say so in their names.
    float below = win ? (float)os2->usWinDescent * em_px : f->descent_px;
    bool installed = strstr(ff->path, "/sys-") && !strstr(ff->path, "/sys-helvetica_");
    if (installed && f->own_desc < below && f->own_asc >= 1.0f) {
        f->own_desc += 1.0f;
        f->own_asc -= 1.0f;
    }
    // RaktUI: a line is cut off to a sixty-fourth of a pixel, as Chromium's is, and one left to the font has its ascent, descent and
    // gap in whole pixels. Of our cuts only Liberation Sans had a gap.
    float told = win ? told_line(ff->path) : -1.0f;
    if (told > 0.0f) {
        f->line_px = floorf((float)px_q4 / 32.0f * told * 64.0f + 0.01f) / 64.0f;
        f->descent_px = f->line_px - f->ascent_px;
    } else if (told == 0.0f) {
        f->ascent_px = f->own_asc;
        f->descent_px = f->own_desc;
        f->line_px = f->own_asc + f->own_desc + (strstr(ff->path, "/sys-helvetica_") ? roundf((float)px_q4 / 32.0f * 0.0327f) : 0.0f);
    }
    if (os2 && os2->version >= 2u && os2->version != 0xFFFFu && os2->sCapHeight > 0 && face->units_per_EM > 0u) {
        cap_px = (float)FT_MulFix(os2->sCapHeight, face->size->metrics.y_scale) / 64.0f;
    }
    if (!(cap_px > 0.0f)) {
        FT_UInt h_gid = FT_Get_Char_Index(face, 'H');
        if (h_gid != 0u && FT_Load_Glyph(face, h_gid, FT_LOAD_NO_HINTING) == 0) {
            if (face->glyph->metrics.horiBearingY > 0) {
                cap_px = (float)face->glyph->metrics.horiBearingY / 64.0f;
            } else if (face->glyph->metrics.height > 0) {
                cap_px = (float)face->glyph->metrics.height / 64.0f;
            }
        }
    }
    f->cap_px = cap_px > 0.0f ? cap_px : 0.0f;
    f->last_use = ++t->clock;
    f->used = true;
    return f;
}

static const GlyphEntry *raster(UiText *t, SizedFont *f, uint32_t gid, uint32_t subbin) {
    // slot and size 25 bits | glyph 24 | subpixel bin 2.
    uint64_t key = ((uint64_t)f->key << 26) | ((uint64_t)(gid & 0xFFFFFFu) << 2) | (uint64_t)(subbin & 3u);
    uint32_t home = (uint32_t)((key * 0x9E3779B97F4A7C15uLL) >> (64u - GLYPH_BITS));
    uint32_t ix = GLYPH_CAP;
    for (uint32_t probe = 0; probe < 64u; probe++) {
        uint32_t i = (home + probe) & (GLYPH_CAP - 1u);
        if (!t->glyphs[i].used) { ix = i; break; }
        if (t->glyphs[i].key == key) return &t->glyphs[i];
    }
    // 64 occupied probes is a saturated map, not a missing glyph: start over.
    if (ix == GLYPH_CAP) { t->atlas_full = true; return NULL; }
    GlyphEntry *e = &t->glyphs[ix];

    FT_Vector delta = { (FT_Pos)(subbin * 16u), 0 };
    FT_Set_Transform(f->ft, NULL, &delta);
    FT_Error err = FT_Load_Glyph(f->ft, gid, FT_LOAD_NO_HINTING);
    if (!err) err = FT_Render_Glyph(f->ft->glyph, FT_RENDER_MODE_NORMAL);
    FT_Set_Transform(f->ft, NULL, NULL);
    const FT_Bitmap *bm = &f->ft->glyph->bitmap;
    uint32_t gw = err ? 0u : bm->width;
    uint32_t gh = err ? 0u : bm->rows;
    size_t stride = bm->pitch >= 0 ? (size_t)bm->pitch : (size_t)(-(ptrdiff_t)bm->pitch);
    FT_Int bl = err ? 0 : f->ft->glyph->bitmap_left;
    FT_Int bt = err ? 0 : f->ft->glyph->bitmap_top;
    if (gw == 0 || gh == 0 || gw > GLYPH_MAX_PX || gh > GLYPH_MAX_PX ||
        bl < INT16_MIN || bl > INT16_MAX || bt < INT16_MIN || bt > INT16_MAX ||
        !bm->buffer || stride < gw || bm->pixel_mode != FT_PIXEL_MODE_GRAY) {
        // Nothing to draw (a space, a colour bitmap, or larger than the atlas): remember that, so it is not loaded again.
        *e = (GlyphEntry){ .key = key, .used = true };
        return e;
    }
    uint32_t ax = t->shelf_x, ay = t->shelf_y, sh = t->shelf_h;
    if (ax + gw + 1u >= UI_ATLAS_DIM) {
        ax = 1u;
        ay += sh + 1u;
        sh = 0u;
    }
    if (ay + gh + 1u >= UI_ATLAS_DIM) {
        // Never wipe here: glyphs this frame already placed name these texels.
        t->atlas_full = true;
        return NULL;
    }
    for (uint32_t r = 0; r < gh; r++) {
        // A negative pitch is FreeType's bottom-up flow: the buffer holds the last row first, so
        // top row r sits (gh - 1 - r) rows of |pitch| bytes past the buffer, never before it.
        size_t row = (size_t)(bm->pitch >= 0 ? r : gh - 1u - r) * stride;
        memcpy(t->atlas + (size_t)(ay + r) * UI_ATLAS_DIM + ax, bm->buffer + row, gw);
    }
    t->shelf_x = ax + gw + 1u;
    t->shelf_y = ay;
    t->shelf_h = gh > sh ? gh : sh;
    if (ay < t->dirty_y0) t->dirty_y0 = ay;
    if (ay + gh > t->dirty_y1) t->dirty_y1 = ay + gh;
    *e = (GlyphEntry){
        .key = key,
        .x = (uint16_t)ax, .y = (uint16_t)ay, .w = (uint16_t)gw, .h = (uint16_t)gh,
        .bx = (int16_t)bl, .by = (int16_t)bt,
        .used = true,
    };
    return e;
}

static uint64_t hash_shape_key(uint32_t font_key, uint32_t fb_key, const uint8_t *s, uint32_t len) {
    uint64_t h = 0xcbf29ce484222325uLL;
    uint64_t hdr = ((uint64_t)font_key << 32) | (uint64_t)fb_key;
    for (uint32_t b = 0; b < 8u; b++) {
        h = (h ^ ((hdr >> (b * 8u)) & 0xFFuLL)) * 0x00000100000001b3uLL;
    }
    for (uint32_t b = 0; b < 4u; b++) {
        h = (h ^ (((uint64_t)len >> (b * 8u)) & 0xFFuLL)) * 0x00000100000001b3uLL;
    }
    for (uint32_t i = 0; i < len; i++) {
        h = (h ^ (uint64_t)s[i]) * 0x00000100000001b3uLL;
    }
    h = (h ^ (h >> 30)) * 0xbf58476d1ce4e5b9uLL;
    h = (h ^ (h >> 27)) * 0x94d049bb133111ebuLL;
    return h ^ (h >> 31);
}

// Grows the reusable shaped-glyph scratch buffer to hold at least 'need' glyphs.
// On allocation failure or overflow, keeps the existing buffer and returns its capacity.
static uint32_t ensure_shaped(UiText *t, uint32_t need) {
    if (need <= t->shaped_cap) return need;
    if ((size_t)need > SIZE_MAX / sizeof(Shaped)) return t->shaped_cap;
    uint32_t next = t->shaped_cap ? t->shaped_cap : SHAPE_INIT_CAP;
    while (next < need) {
        if (next > UINT32_MAX / 2u) { next = need; break; }
        next *= 2u;
    }
    if ((size_t)next > SIZE_MAX / sizeof(Shaped)) next = need;
    Shaped *grown = realloc(t->shaped, (size_t)next * sizeof(Shaped));
    if (!grown) return t->shaped_cap;
    t->shaped = grown;
    uint32_t *order = realloc(t->order, (size_t)next * sizeof(uint32_t));
    if (!order) return t->shaped_cap;
    t->order = order;
    t->shaped_cap = next;
    return need;
}

// RaktUI: the font a part or a glyph is drawn from. The two at hand are touched, so that making another does not push them out.
static SizedFont *font_of(UiText *t, SizedFont *f, SizedFont *fb, int32_t font) {
    if (font == PART_OWN) return f;
    if (font == PART_SPARE) return fb ? fb : f;
    f->last_use = ++t->clock;
    if (fb) fb->last_use = ++t->clock;
    return get_font(t, FOUND_SLOT + (uint32_t)font, t->size_now);
}

// RaktUI: shapes a text that is not all of one script, direction and font, part by part.
static uint32_t shape_parts(UiText *t, SizedFont *f, SizedFont *fb, const uint8_t *s, uint32_t len, uint32_t parts, float *width_px) {
    uint32_t n = 0;
    float w = 0.0f;
    for (uint32_t k = 0; k < parts; k++) {
        TextPart at = t->cut.parts[k];
        SizedFont *in = font_of(t, f, fb, at.font);
        if (!in) { in = f; at.font = PART_OWN; }
        part_shape(t->buf, in->hb, s, len, &at);
        unsigned int count = 0;
        const hb_glyph_info_t *info = hb_buffer_get_glyph_infos(t->buf, &count);
        const hb_glyph_position_t *pos = hb_buffer_get_glyph_positions(t->buf, &count);
        bool back = (at.level & 1u) != 0u;
        t->turned = t->turned || at.level != 0u;
        float track = part_track(&t->cut, at.font, (float)(f->key & 0xFFFFu) / 32.0f);
        uint32_t room = ensure_shaped(t, n + (uint32_t)count);
        for (uint32_t i = 0; i < count && n < room; i++) {
            uint32_t j = back ? count - 1u - i : i;
            float adv = (float)pos[j].x_advance / 64.0f;
            if (adv > 0.0f) adv += track;
            t->shaped[n++] = (Shaped){
                .gid = info[j].codepoint, .cluster = info[j].cluster,
                .adv = adv,
                .dx = (float)pos[j].x_offset / 64.0f, .dy = (float)pos[j].y_offset / 64.0f,
                .font = (int16_t)at.font, .level = at.level,
            };
            w += adv;
        }
    }
    *width_px = w;
    return n;
}
// Shapes 'len' bytes; a glyph 'f' lacks comes from the fallback face. Answers the glyph count
// and, through width_px, their whole advance, and returns the glyphs in *out_glyphs.
static uint32_t shape(UiText *t, SizedFont *f, SizedFont *fb, const uint8_t *s, uint32_t len, float *width_px, const Shaped **out_glyphs) {
    t->turned = false;
    if (!s || len == 0u) {
        *width_px = 0.0f;
        *out_glyphs = t->shaped;
        return 0u;
    }
    uint32_t fb_key = fb ? fb->key : 0u;
    bool cacheable = len <= SHAPE_CACHE_MAX_BYTES;
    uint64_t key_hash = 0uLL;
    ShapeEntry *victim = NULL;
    if (cacheable) {
        key_hash = hash_shape_key(f->key, fb_key, s, len);
        ShapeEntry *set = &t->shapes[(key_hash & (SHAPE_CACHE_SETS - 1u)) * SHAPE_CACHE_WAYS];
        for (uint32_t way = 0; way < SHAPE_CACHE_WAYS; way++) {
            if (set[way].used && set[way].hash == key_hash && set[way].font_key == f->key &&
                set[way].fb_key == fb_key && set[way].byte_len == len &&
                memcmp(shape_entry_bytes(&set[way]), s, (size_t)len) == 0) {
                set[way].last_use = ++t->clock;
                *width_px = set[way].width_px;
                t->base = set[way].base;
                t->turned = set[way].turned;
                *out_glyphs = set[way].glyph_count > 0u ? shape_entry_glyphs(&set[way]) : t->shaped;
                return set[way].glyph_count;
            }
            if (!set[way].used) {
                if (!victim || victim->used) victim = &set[way];
            } else if (!victim || (victim->used && set[way].last_use < victim->last_use)) {
                victim = &set[way];
            }
        }
    }
    unsigned int count = 0;
    uint32_t n = 0;
    float w = 0.0f;
    uint32_t slot = f->key >> 16;
    uint32_t parts = parts_cut(&t->cut, t->ft, slot < UI_FACE_SLOTS ? t->faces[slot].path : "", f->ft, fb ? fb->ft : NULL, s, len > 0x7FFFFFFFu ? 0x7FFFFFFFu : len, &t->base);
    if (parts > 0) {
        n = shape_parts(t, f, fb, s, len, parts, &w);
        count = n;
        goto shaped;
    }
    ui_hb_shape_utf8(f->hb, f->ft, t->buf, s, len);
    const hb_glyph_info_t *info = hb_buffer_get_glyph_infos(t->buf, &count);
    const hb_glyph_position_t *pos = hb_buffer_get_glyph_positions(t->buf, &count);
    n = ensure_shaped(t, (uint32_t)count);
    for (uint32_t i = 0; i < n; i++) {
        Shaped g = {
            .gid = info[i].codepoint, .cluster = info[i].cluster,
            .adv = (float)pos[i].x_advance / 64.0f,
            .dx = (float)pos[i].x_offset / 64.0f, .dy = (float)pos[i].y_offset / 64.0f,
            .font = PART_OWN,
        };
        uint8_t ch = g.cluster < len ? s[g.cluster] : 0u;
        if (ch == '\t' || ch == '\r' || ch == '\n') {
            // Render tabs as a single blank space and suppress CR/LF so they never draw .notdef.
            float adv = 0.0f;
            if (ch == '\t') {
                hb_font_t *shb = f->hb;
                hb_codepoint_t sg = 0;
                if (!hb_font_get_nominal_glyph(shb, ' ', &sg) && fb) {
                    shb = fb->hb;
                    if (!hb_font_get_nominal_glyph(shb, ' ', &sg)) sg = 0;
                }
                if (sg != 0) adv = (float)hb_font_get_glyph_h_advance(shb, sg) / 64.0f;
            }
            g = (Shaped){ .cluster = g.cluster, .adv = adv, .blank = true };
        } else if (g.gid == 0 && fb) {
            FT_UInt fg = FT_Get_Char_Index(fb->ft, ui_utf8_scalar_at(s, len, g.cluster));
            if (fg && FT_Load_Glyph(fb->ft, fg, FT_LOAD_NO_HINTING) == 0) {
                g = (Shaped){ .gid = fg, .cluster = g.cluster, .adv = (float)fb->ft->glyph->advance.x / 64.0f, .font = PART_SPARE };
            }
        }
        t->shaped[i] = g;
        w += g.adv;
    }
shaped:
    *width_px = w;
    if (cacheable && victim && count <= SHAPE_CACHE_MAX_GLYPHS && n == count) {
        size_t glyph_bytes = (size_t)n * sizeof(Shaped);
        size_t total = glyph_bytes + (size_t)len;
        void *raw = malloc(total);
        if (raw) {
            if (n > 0u) memcpy(raw, t->shaped, glyph_bytes);
            memcpy((uint8_t *)raw + glyph_bytes, s, (size_t)len);
            free(victim->buf);
            *victim = (ShapeEntry){
                .hash = key_hash, .last_use = ++t->clock,
                .font_key = f->key, .fb_key = fb_key,
                .byte_len = len, .glyph_count = n, .width_px = w,
                .buf = raw, .used = true, .base = t->base, .turned = t->turned,
            };
            *out_glyphs = n > 0u ? shape_entry_glyphs(victim) : t->shaped;
            return n;
        }
    }
    *out_glyphs = t->shaped;
    return n;
}

typedef struct {
    blood_f16x4 color;
    uint32_t    clip_ix;
    GlyphInst  *out;
    uint32_t    n;
    uint32_t    cap;
    // The run's TextRun.shift in pixels and its TextRun.loose: zero for a run at rest.
    float       shift_x, shift_y, loose, zoom, zoom_y;
} Emit;

static void emit_glyph(UiText *t, Emit *em, SizedFont *f, uint32_t gid, float gx, float base_px, float dy) {
    if (em->n >= em->cap || !isfinite(gx) || !isfinite(base_px) || !isfinite(dy)) return;
    // RaktUI: to the nearest quarter pixel, not the one before it, as Skia does.
    bool single_bin = (f->key & 0xFFFFu) > GLYPH_SINGLE_BIN_PX * 32u;
    if (!single_bin && em->loose == 0.0f) gx += 0.125f;
    float fl = single_bin ? roundf(gx) : floorf(gx);
    uint32_t subbin = single_bin ? 0u : ((uint32_t)floorf((gx - fl) * 4.0f) & 3u);
    const GlyphEntry *e = raster(t, f, gid, subbin);
    if (!e || e->w == 0 || e->h == 0) return;
    float inv = 1.0f / (float)UI_ATLAS_DIM;
    GlyphInst *g = &em->out[em->n++];
    // At rest a glyph is the raster of its quarter-pixel bin on a whole pixel, and its baseline is
    // on a whole pixel. A run in motion is that same raster moved by its shift, between pixels
    // (glyph_fs), plus the share of the rest's rounding it has let go of.
    float snap_y = roundf(base_px - dy);
    g->pos = (blood_f32x2){ fl + (float)e->bx, snap_y - (float)e->by };
    if (em->shift_x != 0.0f || em->shift_y != 0.0f || em->loose != 0.0f) {
        g->pos = (blood_f32x2){
            g->pos[0] + em->shift_x + em->loose * (gx - fl - 0.25f * (float)subbin),
            g->pos[1] + em->shift_y + em->loose * (base_px - dy - snap_y),
        };
    }
    if (em->zoom != 1.0f || em->zoom_y != 1.0f) {
        g->pos = (blood_f32x2){ g->pos[0] * em->zoom, g->pos[1] * em->zoom_y };
    }
    g->color = em->color;
    g->size = (blood_f16x2){ (_Float16)(e->w * em->zoom), (_Float16)(e->h * em->zoom_y) };
    g->uv_pos = (blood_f16x2){ (_Float16)((float)e->x * inv), (_Float16)((float)e->y * inv) };
    g->uv_size = (blood_f16x2){ (_Float16)((float)e->w * inv), (_Float16)((float)e->h * inv) };
    g->clip_ix = em->clip_ix;
}

// RaktUI: the order in which the glyphs [i0, i1) of one line stand from left to right (UAX #9, L1 and L2). 's' is what they were shaped
// from: spaces at the end of a line run the way the text does.
static void turn(UiText *t, const Shaped *shaped, const uint8_t *s, uint32_t i0, uint32_t i1) {
    uint32_t tail = i1;
    while (tail > i0 && s[shaped[tail - 1u].cluster] == ' ') tail--;
#define LEVEL(i) ((i) >= tail ? t->base : shaped[i].level)
    uint8_t top = 0;
    for (uint32_t i = i0; i < i1; i++) {
        t->order[i] = i;
        if (LEVEL(i) > top) top = LEVEL(i);
    }
    for (uint8_t level = top; level > 0; level--) {
        for (uint32_t i = i0; i < i1;) {
            if (LEVEL(t->order[i]) < level) { i++; continue; }
            uint32_t j = i;
            while (j < i1 && LEVEL(t->order[j]) >= level) j++;
            for (uint32_t a = i, b = j - 1u; a < b; a++, b--) {
                uint32_t held = t->order[a];
                t->order[a] = t->order[b];
                t->order[b] = held;
            }
            i = j;
        }
    }
#undef LEVEL
}

// Shaped glyphs [i0, i1) from pen x_px on the baseline base_px.
static void emit_range(UiText *t, Emit *em, SizedFont *f, SizedFont *fb, const Shaped *shaped, const uint8_t *s, uint32_t i0, uint32_t i1, float x_px, float base_px) {
    float pen = x_px;
    if (t->turned) turn(t, shaped, s, i0, i1);
    for (uint32_t i = i0; i < i1; i++) {
        const Shaped *g = &shaped[t->turned ? t->order[i] : i];
        SizedFont *in = font_of(t, f, fb, g->font);
        if (in && !g->blank) emit_glyph(t, em, in, g->gid, pen + g->dx, base_px, g->dy);
        pen += g->adv;
    }
}

// RaktUI: how much of a line `line` pixels tall lies above its letters: whole pixels, rounded down, as browsers do.
// The hundredth is for a line a hair short of the pixel it stands for.
static float lead_above(const SizedFont *f, float line) { return floorf((line - f->own_asc - f->own_desc) * 0.5f + 0.002f); }

static void emit_line(UiText *t, Emit *em, SizedFont *f, SizedFont *fb, const uint8_t *s, uint32_t len, const TextRun *tr) {
    float sc = t->scale;
    float box_x = tr->rect[0] * sc, box_w = tr->rect[2] * sc;
    float tw = 0.0f;
    const Shaped *shaped = NULL;
    uint32_t n = shape(t, f, fb, s, len, &tw, &shaped);
    uint32_t keep = n;
    uint32_t ell = 0;
    float kept_px = tw;
    if (tw > (tr->rect[2] + 1.0f) * sc && tr->rect[2] > 20.0f) {
        // Too wide: as many glyphs as fit beside an ellipsis, then the ellipsis.
        float ell_adv = 0.0f;
        ell = FT_Get_Char_Index(f->ft, 0x2026u);
        if (ell && FT_Load_Glyph(f->ft, ell, FT_LOAD_NO_HINTING) == 0) ell_adv = (float)f->ft->glyph->advance.x / 64.0f;
        float w = 0.0f;
        keep = 0;
        while (keep < n && w + shaped[keep].adv <= box_w - ell_adv) w += shaped[keep++].adv;
        // RaktUI: a letter and its accents stay together.
        while (keep > 0 && keep < n && shaped[keep].cluster == shaped[keep - 1u].cluster) w -= shaped[--keep].adv;
        // RaktUI: avoid four-dot "...." runs when truncation lands right after a sentence period.
        while (keep > 0 && shaped[keep - 1u].cluster < len && s[shaped[keep - 1u].cluster] == '.') w -= shaped[--keep].adv;
        kept_px = w;
        tw = w + ell_adv;
    }
    float ox = box_x;
    uint8_t al = tr->align & 0x03u;
    if (al == 1 && tw < box_w) ox += (box_w - tw) * 0.5f;
    else if (al == 2 && tw < box_w) ox += box_w - tw;
    float base = ((tr->align & UI_RUN_TRIM_CAP) != 0u && f->cap_px > 0.0f)
        ? (tr->rect[1] * sc + (tr->rect[3] * sc + f->cap_px) * 0.5f)
        : (tr->rect[1] * sc + lead_above(f, tr->rect[3] * sc) + f->own_asc);
    // RaktUI: what is cut off a text that runs from right to left is at its left.
    if (keep < n && ell && t->base == 1u) {
        emit_glyph(t, em, f, ell, ox, base, 0.0f);
        emit_range(t, em, f, fb, shaped, s, 0, keep, ox + tw - kept_px, base);
        return;
    }
    emit_range(t, em, f, fb, shaped, s, 0, keep, ox, base);
    if (keep < n && ell) {
        float pen = ox;
        for (uint32_t i = 0; i < keep; i++) pen += shaped[i].adv;
        emit_glyph(t, em, f, ell, pen, base, 0.0f);
    }
}

// A run taller than 2.2 lines: each paragraph wrapped greedily at its spaces.
// Returns the number of lines visited; when em is NULL, counts lines without rasterizing.
static uint32_t emit_wrapped(UiText *t, Emit *em, SizedFont *f, SizedFont *fb, const uint8_t *s, uint32_t len, const TextRun *tr) {
    float sc = t->scale;
    float box_x = tr->rect[0] * sc, box_w = tr->rect[2] * sc;
    float top = tr->rect[1] * sc;
    float bottom = (tr->rect[1] + tr->rect[3]) * sc;
    double rel_bottom = (double)tr->rect[3] * (double)sc + 0.5;
    bool untrimmed = false;
    float pitch_pt = ui_run_line_pitch(tr, &untrimmed);
    bool explicit_pitch = pitch_pt > 0.0f;
    float pitch = explicit_pitch ? pitch_pt * sc : f->line_px;
    float nat_px = 0.0f, nat_base = 0.0f;
    ui_norm_line_metrics(f->ascent_px, f->descent_px, f->line_px, &nat_px, &nat_base);
    float inset = untrimmed ? ui_line_inset(pitch, nat_px, nat_base) : 0.0f;
    float base0 = explicit_pitch
        ? (top + inset + nat_base)
        : (tr->rect[1] * sc + lead_above(f, pitch) + f->own_asc);
    float base = base0;
    uint32_t line_idx = 0u;
    uint32_t p0 = 0;
    while (p0 <= len) {
        if (line_idx == UINT32_MAX || (em && em->n >= em->cap)) return line_idx;
        uint32_t p1 = p0;
        while (p1 < len && s[p1] != '\n' && s[p1] != '\r') p1++;
        float pw = 0.0f;
        const Shaped *shaped = NULL;
        uint32_t n = p1 > p0 ? shape(t, f, fb, s + p0, p1 - p0, &pw, &shaped) : 0u;
        uint32_t start = 0;
        do {
            if (line_idx == UINT32_MAX || (em && em->n >= em->cap)) return line_idx;
            if (explicit_pitch) {
                double rel_end = untrimmed
                    ? ((double)line_idx + 1.0) * (double)pitch
                    : (double)line_idx * (double)pitch + (double)nat_px;
                if (!(rel_end <= rel_bottom)) return line_idx;
                base = base0 + (float)line_idx * pitch;
            } else if (base + f->descent_px > bottom + 0.5f) {
                return line_idx;
            }
            float w = 0.0f;
            uint32_t i = start, brk = UINT32_MAX;
            while (i < n) {
                float a = shaped[i].adv;
                bool space = s[p0 + shaped[i].cluster] == ' ';
                if (w + a > box_w + sc / 64.0f && i > start) {
                    // RaktUI: a space that does not fit hangs past the edge; the word before it stays on its line.
                    if (space) brk = i;
                    break;
                }
                if (space) brk = i;
                w += a;
                i++;
            }
            // RaktUI: a letter and its accents stay together.
            uint32_t whole = i;
            while (whole > start && whole < n && shaped[whole].cluster == shaped[whole - 1u].cluster) whole--;
            if (whole > start) i = whole;
            uint32_t end = i, next = i;
            if (i < n && brk != UINT32_MAX && brk > start) { end = brk; next = brk + 1; }
            if (em) {
                float ox = box_x;
                uint8_t al = tr->align & 0x03u;
                if (al == 1u || al == 2u) {
                    uint32_t trim_start = start, trim_end = end;
                    float lead_w = 0.0f;
                    // HarfBuzz emits monotone descending clusters for RTL paragraphs, placing
                    // logically trailing spaces at the visual start of the line.
                    if (end - start > 1u && shaped[start].cluster > shaped[end - 1u].cluster) {
                        while (trim_start < end && s[p0 + shaped[trim_start].cluster] == ' ') {
                            lead_w += shaped[trim_start].adv;
                            trim_start++;
                        }
                    } else {
                        while (trim_end > start && s[p0 + shaped[trim_end - 1u].cluster] == ' ') {
                            trim_end--;
                        }
                    }
                    float lw = 0.0f;
                    for (uint32_t k = trim_start; k < trim_end; k++) lw += shaped[k].adv;
                    ox += ui_align_offset(al, box_w, lw);
                    if (trim_start < end && isfinite(lead_w)) ox -= lead_w;
                }
                emit_range(t, em, f, fb, shaped, s + p0, start, end, ox, base);
            }
            if (!explicit_pitch) base += pitch;
            line_idx++;
            start = next;
        } while (start < n);
        if (p1 >= len) break;
        p0 = p1 + ((s[p1] == '\r' && p1 + 1u < len && s[p1 + 1u] == '\n') ? 2u : 1u);
    }
    return line_idx;
}

uint32_t ui_text_shape(
    UiText *t,
    const TextRun *runs, uint32_t run_count,
    const uint8_t *text_bytes, uint64_t text_len,
    bool overlay,
    GlyphInst *out, uint32_t start, uint32_t cap,
    ClipRect *clips, uint32_t *clip_count, uint32_t clip_cap, uint32_t frame_clips
) {
    return ui_text_shape_band(t, runs, run_count, text_bytes, text_len, overlay,
        out, start, cap, clips, clip_count, clip_cap, frame_clips, -1);
}

uint32_t ui_text_shape_band(
    UiText *t,
    const TextRun *runs, uint32_t run_count,
    const uint8_t *text_bytes, uint64_t text_len,
    bool overlay,
    GlyphInst *out, uint32_t start, uint32_t cap,
    ClipRect *clips, uint32_t *clip_count, uint32_t clip_cap, uint32_t frame_clips,
    int32_t want_band
) {
    if (!t || !runs || !text_bytes || !out || want_band > (int32_t)UI_MAX_DRAW_BAND) return 0;
    Emit em = { .out = out, .n = start, .cap = cap };
    for (uint32_t i = 0; i < run_count; i++) {
        const TextRun *tr = &runs[i];
        if (((tr->align & UI_RUN_OVERLAY) != 0) != overlay) continue;
        if (want_band >= 0 && ui_run_band(tr) != (uint32_t)want_band) continue;
        // size_milli == 0 encodes a non-positive/NaN/Inf point size: draw zero pixels.
        if (tr->size_milli == 0u) continue;
        if (tr->byte_len == 0 || (uint64_t)tr->byte_off + (uint64_t)tr->byte_len > text_len) continue;
        if (!isfinite(tr->rect[0]) || !isfinite(tr->rect[1]) || !isfinite(tr->rect[2]) || !isfinite(tr->rect[3])) continue;
        if (!(tr->rect[2] > 1.0f) || !(tr->rect[3] > 1.0f) || tr->rgba[3] == 0) continue;

        // A run in motion is drawn TextRun.shift points from its rect.
        float shift_x = isfinite(tr->shift[0]) ? tr->shift[0] : 0.0f;
        float shift_y = isfinite(tr->shift[1]) ? tr->shift[1] : 0.0f;
        em.shift_x = shift_x * t->scale;
        em.shift_y = shift_y * t->scale;
        em.loose = isfinite(tr->loose) ? fminf(fmaxf(tr->loose, 0.0f), 1.0f) : 0.0f;

        bool clip_indexed = (tr->align & UI_RUN_CLIP_INDEX) != 0u;
        bool banded = (tr->align & (UI_RUN_BANDED | UI_RUN_CLIP_INDEX)) == (UI_RUN_BANDED | UI_RUN_CLIP_INDEX);
        ClipRect ref_clip = { { 0.0f, 0.0f, 0.0f, 0.0f }, { 0.0f, 0.0f, 0.0f, 0.0f } };
        bool has_ref = false;
        bool has_clip = false;
        float parent_y = 0.0f, parent_h = 0.0f;
        bool trim_cap = (tr->align & UI_RUN_TRIM_CAP) != 0u;
        bool untrimmed = false;
        float pitch_pt = ui_run_line_pitch(tr, &untrimmed);
        // Untrimmed pitched runs can shift outside tr->rect (including zero-cap_px fonts with
        // UI_RUN_TRIM_CAP), so defer vertical culling until font metrics are loaded.
        bool defer_vclip = untrimmed && pitch_pt > 0.0f;
        // Glyphs are clipped to the run's rect, where it is drawn, cut by its clip when it has one.
        float box_y = tr->rect[1] + shift_y, box_h = tr->rect[3];
        // RaktUI: a quarter of the size round it is theirs too: tails in lines lower than the letters, and the last of letters set close together.
        float over = (float)tr->size_milli / 256.0f, side = tr->rect[2] > 20.0f ? over : 0.0f;
        float cx = tr->rect[0] + shift_x - side, cy = box_y - over, cw = tr->rect[2] + side * 2.0f, ch = box_h + over * 2.0f;
        if (clip_indexed) {
            uint32_t ref_ix = 0u;
            memcpy(&ref_ix, &tr->clip, sizeof(ref_ix));
            if (!(banded && ref_ix == UI_NO_CLIP)) {
                if (!clips || ref_ix >= frame_clips || ref_ix >= clip_cap) continue;
                ref_clip = clips[ref_ix];
                if (!isfinite(ref_clip.rect[0]) || !isfinite(ref_clip.rect[1]) ||
                    !isfinite(ref_clip.rect[2]) || !isfinite(ref_clip.rect[3])) continue;
                if (ref_clip.rect[0] != 0.0f || ref_clip.rect[1] != 0.0f || ref_clip.rect[2] != 0.0f || ref_clip.rect[3] != 0.0f) {
                    float x0 = fmaxf(cx, ref_clip.rect[0]), y0 = fmaxf(cy, ref_clip.rect[1]);
                    float x1 = fminf(cx + cw, ref_clip.rect[0] + ref_clip.rect[2]), y1 = fminf(cy + ch, ref_clip.rect[1] + ref_clip.rect[3]);
                    cx = x0; cy = y0; cw = fmaxf(0.0f, x1 - x0); ch = fmaxf(0.0f, y1 - y0);
                    has_ref = true;
                    has_clip = true;
                    parent_y = ref_clip.rect[1];
                    parent_h = ref_clip.rect[3];
                }
            }
        } else if (tr->clip[0] != 0.0f || tr->clip[1] != 0.0f || tr->clip[2] != 0.0f || tr->clip[3] != 0.0f) {
            if (!isfinite(tr->clip[0]) || !isfinite(tr->clip[1]) ||
                !isfinite(tr->clip[2]) || !isfinite(tr->clip[3])) continue;
            float x0 = fmaxf(cx, tr->clip[0]), y0 = fmaxf(cy, tr->clip[1]);
            float x1 = fminf(cx + cw, tr->clip[0] + tr->clip[2]), y1 = fminf(cy + ch, tr->clip[1] + tr->clip[3]);
            cx = x0; cy = y0; cw = fmaxf(0.0f, x1 - x0); ch = fmaxf(0.0f, y1 - y0);
            has_clip = true;
            parent_y = tr->clip[1];
            parent_h = tr->clip[3];
        }
        if (!isfinite(cx) || !isfinite(cy) || !isfinite(box_y) || !(cw > 0.5f) ||
            (!defer_vclip && !(ch > 0.5f)) || (has_clip && !(parent_h > 0.5f))) continue;
        // Every text run requires a clip slot; fail closed (drop) when the clip table is full.
        if (!clips || !clip_count || *clip_count >= clip_cap) continue;
        t->size_now = tr->size_milli;
        if (defer_vclip && em.n >= em.cap) continue;
        SizedFont *fb = get_font(t, FALLBACK_SLOT, tr->size_milli);
        SizedFont *f = get_font(t, tr->face, tr->size_milli);
        if (!f) continue;
        // Making f may have evicted fb; the fallback is optional, so look it up once more.
        if (fb && !fb->used) fb = get_font(t, FALLBACK_SLOT, tr->size_milli);
        if (fb == f) fb = NULL;
        const uint8_t *s = text_bytes + tr->byte_off;
        em.zoom = ui_run_scale(tr);
        em.zoom_y = ui_run_scale_y(tr, em.zoom);
        TextRun natural;
        if (em.zoom != 1.0f || em.zoom_y != 1.0f) {
            natural = ui_natural_run_xy(tr, em.zoom, em.zoom_y);
            tr = &natural;
            em.loose = 1.0f;
            em.shift_x /= em.zoom;
            em.shift_y /= em.zoom_y;
        }
        float size_pt = (float)tr->size_milli / 64.0f;
        bool wrapped = !trim_cap && tr->rect[3] > size_pt * 2.2f;
        bool has_fade_y = ui_run_has_fade_y(tr, clip_indexed, has_ref, ref_clip);
        UiVclipPlan vp = {
            .defer = defer_vclip, .has_ref = has_ref, .has_clip = has_clip,
            .has_fade_y = has_fade_y, .sc = t->scale, .box_y = box_y, .box_h = box_h,
            .cx = cx, .cy = cy, .cw = cw, .ch = ch, .zoom_y = em.zoom_y, .shift_y = shift_y,
            .parent_y = parent_y, .parent_h = parent_h, .ref_clip = ref_clip,
        };
        if (defer_vclip) {
            UiVclipStatus st = ui_vclip_plan(&vp, tr, wrapped, trim_cap, pitch_pt,
                f->ascent_px, f->descent_px, f->line_px, f->cap_px);
            if (st == UI_VCLIP_DROP) continue;
            if (st == UI_VCLIP_COUNT && !ui_vclip_apply_count(
                    &vp, emit_wrapped(t, NULL, f, fb, s, tr->byte_len, tr))) continue;
        }
        ClipRect want_clip;
        if (!ui_vclip_make_clip(&vp, &want_clip)) continue;
        uint32_t slot = *clip_count;
        uint32_t clip_ix = slot;
        if (has_fade_y) {
            uint32_t feather = (uint32_t)lrintf(fminf(255.0f, tr->fade_y) * 64.0f) & 0x3FFFu;
            clip_ix |= feather << 16;
        }
        uint32_t pol = ((tr->align & UI_RUN_ON_LIGHT) ? 1u : 0u) | ((tr->align & UI_RUN_ON_DARK) ? 2u : 0u); // RaktUI: both, a ground between
        em.clip_ix = clip_ix | (pol << 30);
        float a = (float)tr->rgba[3] / 255.0f;
        em.color = (blood_f16x4){
            (_Float16)(srgb_to_lin(tr->rgba[0]) * a), (_Float16)(srgb_to_lin(tr->rgba[1]) * a),
            (_Float16)(srgb_to_lin(tr->rgba[2]) * a), (_Float16)a,
        };
        uint32_t g_start = em.n;
        uint32_t drawn = 0u;
        if (wrapped) drawn = emit_wrapped(t, &em, f, fb, s, tr->byte_len, tr);
        else emit_line(t, &em, f, fb, s, tr->byte_len, tr);
        if (!ui_vclip_finish(&vp, em.n != g_start, drawn, &want_clip)) {
            em.n = g_start;
            continue;
        }
        clips[slot] = want_clip;
        (*clip_count)++;
    }
    return em.n - start;
}

bool ui_text_take_dirty(UiText *t, uint32_t *y0, uint32_t *y1) {
    if (!t || t->dirty_y1 <= t->dirty_y0) return false;
    *y0 = t->dirty_y0;
    *y1 = t->dirty_y1 > UI_ATLAS_DIM ? UI_ATLAS_DIM : t->dirty_y1;
    t->dirty_y0 = UI_ATLAS_DIM;
    t->dirty_y1 = 0;
    return true;
}

const uint8_t *ui_text_atlas(const UiText *t) {
    return t ? t->atlas : NULL;
}

// Matches ui.engine.size_pt_to_milli in pkg/ui/gpu/abi.blood for finite sizes; invalid/non-finite sizes return 0.
static uint16_t ft_size_milli(float size_pt) {
    if (!(size_pt > 0.0f) || !isfinite(size_pt)) return 0u;
    if (size_pt >= 1023.984375f) return 65535u;
    long long sm = llround((double)size_pt * 64.0);
    if (sm < 1) sm = 1;
    return (uint16_t)sm;
}

bool ui_text_font_metrics(UiText *t, float size_pt, uint32_t face, float out[4]) {
    if (!t || !out) return false;
    uint16_t sm = ft_size_milli(size_pt);
    if (sm == 0u) return false;
    // Clamp out-of-range face slots to 0 so face == UI_FACE_SLOTS never selects FALLBACK_SLOT.
    uint32_t slot = face < UI_FACE_SLOTS ? face : 0u;
    SizedFont *f = get_font(t, slot, sm);
    if (!f) return false;
    float sc = (isfinite(t->scale) && t->scale > 0.0f) ? t->scale : 1.0f;
    float asc = f->ascent_px / sc;
    float desc = fmaxf(f->descent_px / sc, 0.0f);
    float line = fmaxf(f->line_px / sc, asc + desc);
    float lead = fmaxf(line - asc - desc, 0.0f);
    float cap = fmaxf(f->cap_px / sc, 0.0f);
    if (!isfinite(asc) || !(asc > 0.0f) || !isfinite(desc) || !isfinite(lead) || !isfinite(cap)) {
        return false;
    }
    out[0] = asc;
    out[1] = desc;
    out[2] = lead;
    out[3] = cap;
    return true;
}

#else
#include <errno.h>

UiText *ui_text_create(float scale) {
    (void)scale;
    errno = ENOSYS;
    return NULL;
}

void ui_text_destroy(UiText *t) {
    (void)t;
}

void ui_text_set_scale(UiText *t, float scale) {
    (void)t; (void)scale;
}

bool ui_text_begin_frame(UiText *t) {
    (void)t;
    return false;
}

bool ui_text_register_face(UiText *t, uint32_t face, const uint8_t *spec, uint64_t spec_len, uint32_t weight) {
    (void)t; (void)face; (void)spec; (void)spec_len; (void)weight;
    errno = ENOSYS;
    return false;
}

uint32_t ui_text_shape(
    UiText *t,
    const TextRun *runs, uint32_t run_count,
    const uint8_t *text_bytes, uint64_t text_len,
    bool overlay,
    GlyphInst *out, uint32_t start, uint32_t cap,
    ClipRect *clips, uint32_t *clip_count, uint32_t clip_cap, uint32_t frame_clips
) {
    return ui_text_shape_band(t, runs, run_count, text_bytes, text_len, overlay,
        out, start, cap, clips, clip_count, clip_cap, frame_clips, -1);
}

uint32_t ui_text_shape_band(
    UiText *t,
    const TextRun *runs, uint32_t run_count,
    const uint8_t *text_bytes, uint64_t text_len,
    bool overlay,
    GlyphInst *out, uint32_t start, uint32_t cap,
    ClipRect *clips, uint32_t *clip_count, uint32_t clip_cap, uint32_t frame_clips,
    int32_t want_band
) {
    (void)t; (void)runs; (void)run_count; (void)text_bytes; (void)text_len;
    (void)overlay; (void)out; (void)start; (void)cap;
    (void)clips; (void)clip_count; (void)clip_cap; (void)frame_clips; (void)want_band;
    errno = ENOSYS;
    return 0;
}

bool ui_text_take_dirty(UiText *t, uint32_t *y0, uint32_t *y1) {
    (void)t; (void)y0; (void)y1;
    errno = ENOSYS;
    return false;
}

const uint8_t *ui_text_atlas(const UiText *t) {
    (void)t;
    errno = ENOSYS;
    return NULL;
}

bool ui_text_font_metrics(UiText *t, float size_pt, uint32_t face, float out[4]) {
    (void)t; (void)size_pt; (void)face; (void)out;
    errno = ENOSYS;
    return false;
}
#endif
