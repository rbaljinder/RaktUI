// RaktUI: a text cut into the parts HarfBuzz can shape, each of one script, one direction and one font that has its letters.
// text_linux.c draws by them and wgpu_linux.c measures by them, so a text is as wide as it is drawn.
//
// The direction of each letter is the Unicode Bidirectional Algorithm's (UAX #9), without its explicit marks and its rule for
// brackets; a text runs the way its first letter with a direction does. A letter its own face lacks is drawn from the font that
// Fontconfig finds for it, in the weight and slant of the face; before that from the file beside RaktUI's cuts that holds the rest
// of the family's letters (tools/more.py), so that a Polish name is all of one face.
#pragma once
#include <stdint.h>
#include <stdbool.h>
#include <stdlib.h>
#include <string.h>
#include <stdio.h>
#include <math.h>
#include <fontconfig/fontconfig.h>
#include <ft2build.h>
#include FT_FREETYPE_H
#include FT_TRUETYPE_TABLES_H
#include <hb.h>

#define PART_PATH_CAP 1024u
#define FOUND_CAP     256u
#define LACKING_CAP   512u

// Which font a part is drawn from: its own face, the spare one, or from 0 on one that was found.
#define PART_OWN   (-1)
#define PART_SPARE (-2)

typedef struct {
    uint32_t    off, len;
    int32_t     font;
    uint8_t     level;
    hb_script_t script;
} TextPart;

typedef struct {
    char       path[PART_PATH_CAP];
    int        index;
    FcCharSet *has;
    int        weight;
    bool       slanted;
    char       lang[8];
    // The rest of a cut's own family, which is spaced out as the cut is.
    bool       more;
} FoundFont;

typedef struct {
    uint32_t    off, ch;
    hb_script_t script;
    int32_t     font;
    uint8_t     kind, level;
} PartChar;

typedef struct {
    FoundFont found[FOUND_CAP];
    uint32_t  found_n;
    // Letters no font has, so that they are asked for once.
    uint32_t  lacking[LACKING_CAP];
    PartChar *chars;
    uint32_t  chars_cap;
    TextPart *parts;
    uint32_t  parts_cap;
    // The cut last asked about, which of `found` has the rest of its letters, and its spacing in thousandths of an em.
    char      cut[PART_PATH_CAP];
    int32_t   more;
    int32_t   track;
} TextParts;

// The kinds of UAX #9.
enum { BIDI_L, BIDI_R, BIDI_AL, BIDI_EN, BIDI_ES, BIDI_ET, BIDI_AN, BIDI_CS, BIDI_NSM, BIDI_BN, BIDI_ON };

static inline void parts_free(TextParts *p) {
    for (uint32_t i = 0; i < p->found_n; i++) if (p->found[i].has) FcCharSetDestroy(p->found[i].has);
    free(p->chars);
    free(p->parts);
    memset(p, 0, sizeof(*p));
}

static uint8_t part_kind(uint32_t c, hb_script_t script, hb_unicode_general_category_t cat) {
    if (c >= '0' && c <= '9') return BIDI_EN;
    if (c >= 0x06F0u && c <= 0x06F9u) return BIDI_EN;
    if ((c >= 0x0660u && c <= 0x0669u) || c == 0x066Bu || c == 0x066Cu) return BIDI_AN;
    if (c == '+' || c == '-' || c == 0x2212u) return BIDI_ES;
    if (c == ',' || c == '.' || c == ':' || c == '/' || c == 0x00A0u || c == 0x060Cu || c == 0x202Fu) return BIDI_CS;
    if (c == '#' || c == '%' || c == 0x00B0u || c == 0x066Au || cat == HB_UNICODE_GENERAL_CATEGORY_CURRENCY_SYMBOL) return BIDI_ET;
    if (c == 0x200Eu) return BIDI_L;
    // The stretch between Arabic letters, which every script that joins shares.
    if (c == 0x0640u) return BIDI_AL;
    if (c == 0x200Fu) return BIDI_R;
    switch (cat) {
        case HB_UNICODE_GENERAL_CATEGORY_NON_SPACING_MARK:
        case HB_UNICODE_GENERAL_CATEGORY_ENCLOSING_MARK: return BIDI_NSM;
        case HB_UNICODE_GENERAL_CATEGORY_FORMAT:
        case HB_UNICODE_GENERAL_CATEGORY_CONTROL: return BIDI_BN;
        case HB_UNICODE_GENERAL_CATEGORY_UPPERCASE_LETTER:
        case HB_UNICODE_GENERAL_CATEGORY_LOWERCASE_LETTER:
        case HB_UNICODE_GENERAL_CATEGORY_TITLECASE_LETTER:
        case HB_UNICODE_GENERAL_CATEGORY_MODIFIER_LETTER:
        case HB_UNICODE_GENERAL_CATEGORY_OTHER_LETTER:
        case HB_UNICODE_GENERAL_CATEGORY_SPACING_MARK:
        case HB_UNICODE_GENERAL_CATEGORY_LETTER_NUMBER:
        case HB_UNICODE_GENERAL_CATEGORY_DECIMAL_NUMBER:
        case HB_UNICODE_GENERAL_CATEGORY_PRIVATE_USE:
        case HB_UNICODE_GENERAL_CATEGORY_UNASSIGNED: break;
        default: 
            if (script == HB_SCRIPT_COMMON || script == HB_SCRIPT_INHERITED) return BIDI_ON;
    }
    if (hb_script_get_horizontal_direction(script) != HB_DIRECTION_RTL) return BIDI_L;
    return script == HB_SCRIPT_ARABIC || script == HB_SCRIPT_SYRIAC || script == HB_SCRIPT_THAANA ? BIDI_AL : BIDI_R;
}

static bool part_neutral(uint8_t k) { return k == BIDI_ON || k == BIDI_BN; }

// The level of every letter, even from left to right and odd the other way. Answers the level of the text itself.
static uint8_t part_levels(PartChar *c, uint32_t n) {
    uint8_t base = 0;
    bool any = false;
    for (uint32_t i = 0; i < n; i++) {
        if (c[i].kind == BIDI_L) break;
        if (c[i].kind == BIDI_R || c[i].kind == BIDI_AL) { base = 1; break; }
    }
    for (uint32_t i = 0; i < n && !any; i++) any = c[i].kind == BIDI_R || c[i].kind == BIDI_AL || c[i].kind == BIDI_AN;
    if (!any) {
        for (uint32_t i = 0; i < n; i++) c[i].level = 0;
        return 0;
    }
    uint8_t sor = base ? BIDI_R : BIDI_L;
    // W1 to W3: marks take the kind of what they stand on, digits after Arabic letters are Arabic's, and those letters are R.
    uint8_t last = sor, strong = sor;
    for (uint32_t i = 0; i < n; i++) {
        if (c[i].kind == BIDI_NSM) c[i].kind = last;
        if (c[i].kind == BIDI_BN) continue;
        last = c[i].kind;
        if (last == BIDI_L || last == BIDI_R || last == BIDI_AL) strong = last;
        if (last == BIDI_EN && strong == BIDI_AL) c[i].kind = BIDI_AN;
    }
    for (uint32_t i = 0; i < n; i++) if (c[i].kind == BIDI_AL) c[i].kind = BIDI_R;
    // W4 to W6: a separator inside a number and a sign beside one belong to it.
    for (uint32_t i = 1; i + 1 < n; i++) {
        uint8_t a = c[i - 1].kind, b = c[i + 1].kind;
        if (a != b) continue;
        if ((c[i].kind == BIDI_ES || c[i].kind == BIDI_CS) && a == BIDI_EN) c[i].kind = BIDI_EN;
        else if (c[i].kind == BIDI_CS && a == BIDI_AN) c[i].kind = BIDI_AN;
    }
    for (uint32_t i = 0; i < n;) {
        if (c[i].kind != BIDI_ET) { i++; continue; }
        uint32_t j = i;
        while (j < n && c[j].kind == BIDI_ET) j++;
        bool number = (i > 0 && c[i - 1].kind == BIDI_EN) || (j < n && c[j].kind == BIDI_EN);
        for (; i < j; i++) c[i].kind = number ? BIDI_EN : BIDI_ON;
    }
    strong = sor;
    for (uint32_t i = 0; i < n; i++) {
        if (c[i].kind == BIDI_ES || c[i].kind == BIDI_CS) c[i].kind = BIDI_ON;
        if (c[i].kind == BIDI_L || c[i].kind == BIDI_R) strong = c[i].kind;
        // W7.
        if (c[i].kind == BIDI_EN && strong == BIDI_L) c[i].kind = BIDI_L;
    }
    // N1 and N2: what has no direction takes that of both its sides, or the text's own.
    for (uint32_t i = 0; i < n;) {
        if (!part_neutral(c[i].kind)) { i++; continue; }
        uint32_t j = i;
        while (j < n && part_neutral(c[j].kind)) j++;
        uint8_t a = i == 0 ? sor : (c[i - 1].kind == BIDI_L ? BIDI_L : BIDI_R);
        uint8_t b = j == n ? sor : (c[j].kind == BIDI_L ? BIDI_L : BIDI_R);
        for (; i < j; i++) c[i].kind = a == b ? a : sor;
    }
    for (uint32_t i = 0; i < n; i++) {
        uint8_t k = c[i].kind;
        c[i].level = base ? (k == BIDI_R ? 1u : 2u) : (k == BIDI_L ? 0u : (k == BIDI_R ? 1u : 2u));
    }
    return base;
}

static bool part_simple(hb_script_t s) {
    return s == HB_SCRIPT_LATIN || s == HB_SCRIPT_GREEK || s == HB_SCRIPT_CYRILLIC || s == HB_SCRIPT_COMMON || s == HB_SCRIPT_INHERITED;
}

// The font Fontconfig finds for 'ch', its number, or PART_OWN where there is none.
static int32_t part_find(TextParts *p, uint32_t ch, int weight, bool slanted, const char *lang) {
    for (uint32_t i = 0; i < p->found_n; i++) {
        const FoundFont *f = &p->found[i];
        if (!f->more && f->weight == weight && f->slanted == slanted && strcmp(f->lang, lang) == 0 && FcCharSetHasChar(f->has, ch)) return (int32_t)i;
    }
    uint32_t *lack = &p->lacking[(ch * 2654435761u) >> 23];
    if (*lack == ch || p->found_n >= FOUND_CAP) return PART_OWN;
    int32_t at = PART_OWN;
    FcPattern *pat = FcPatternCreate();
    FcCharSet *want = FcCharSetCreate();
    if (pat && want) {
        FcCharSetAddChar(want, ch);
        FcPatternAddCharSet(pat, FC_CHARSET, want);
        FcPatternAddString(pat, FC_FAMILY, (const FcChar8 *)"sans-serif");
        FcPatternAddInteger(pat, FC_WEIGHT, FcWeightFromOpenType(weight));
        FcPatternAddInteger(pat, FC_SLANT, slanted ? FC_SLANT_ITALIC : FC_SLANT_ROMAN);
        FcPatternAddBool(pat, FC_SCALABLE, FcTrue);
        FcPatternAddBool(pat, FC_COLOR, FcFalse);
        if (lang[0]) FcPatternAddString(pat, FC_LANG, (const FcChar8 *)lang);
        FcConfigSubstitute(NULL, pat, FcMatchPattern);
        FcDefaultSubstitute(pat);
        FcResult res = FcResultNoMatch;
        FcPattern *m = FcFontMatch(NULL, pat, &res);
        FcChar8 *file = NULL;
        FcCharSet *has = NULL;
        FcBool color = FcFalse;
        if (m) FcPatternGetBool(m, FC_COLOR, 0, &color);
        if (m && !color && FcPatternGetString(m, FC_FILE, 0, &file) == FcResultMatch && file && strlen((const char *)file) < PART_PATH_CAP &&
            FcPatternGetCharSet(m, FC_CHARSET, 0, &has) == FcResultMatch && FcCharSetHasChar(has, ch)) {
            FoundFont *f = &p->found[p->found_n];
            memset(f, 0, sizeof(*f));
            strcpy(f->path, (const char *)file);
            if (FcPatternGetInteger(m, FC_INDEX, 0, &f->index) != FcResultMatch) f->index = 0;
            f->has = FcCharSetCopy(has);
            f->weight = weight;
            f->slanted = slanted;
            strncpy(f->lang, lang, sizeof(f->lang) - 1u);
            at = (int32_t)p->found_n++;
        }
        if (m) FcPatternDestroy(m);
    }
    if (want) FcCharSetDestroy(want);
    if (pat) FcPatternDestroy(pat);
    if (at == PART_OWN) *lack = ch;
    return at;
}

// Which of p->found holds the rest of the letters of the cut at 'path', PART_OWN where there is none. A cut is named
// family_weight_features_tracking_line_slant.ttf, and the file with the rest more/family_weight_forms_slant.ttf.
static int32_t part_more(TextParts *p, FT_Library lib, const char *path) {
    if (!path || !path[0]) return PART_OWN;
    if (strcmp(p->cut, path) == 0) return p->more;
    if (strlen(path) >= PART_PATH_CAP) return PART_OWN;
    strcpy(p->cut, path);
    p->more = PART_OWN;
    p->track = 0;
    const char *name = strrchr(path, '/');
    char family[32], features[64], slant = 0;
    int weight = 0, track = 0, line = 0;
    if (!name || sscanf(name + 1, "%31[^_]_%d_%63[^_]_%d_%d_%c.ttf", family, &weight, features, &track, &line, &slant) != 6) return PART_OWN;
    char at[PART_PATH_CAP];
    const char *forms = strcmp(family, "inter") == 0 && strstr(features, "cv11") ? "alt" : "-";
    int n = snprintf(at, sizeof(at), "%.*s/more/%s_%d_%s_%c.ttf", (int)(name - path), path, family, weight, forms, slant);
    if (n <= 0 || (size_t)n >= sizeof(at)) return PART_OWN;
    p->track = track;
    for (uint32_t i = 0; i < p->found_n; i++) {
        if (p->found[i].more && strcmp(p->found[i].path, at) == 0) return p->more = (int32_t)i;
    }
    FT_Face face = NULL;
    if (p->found_n >= FOUND_CAP || FT_New_Face(lib, at, 0, &face) != 0) return PART_OWN;
    FcCharSet *has = FcCharSetCreate();
    FT_UInt gid = 0;
    if (has) for (FT_ULong ch = FT_Get_First_Char(face, &gid); gid != 0u; ch = FT_Get_Next_Char(face, ch, &gid)) FcCharSetAddChar(has, (FcChar32)ch);
    FT_Done_Face(face);
    if (!has) return PART_OWN;
    FoundFont *f = &p->found[p->found_n];
    memset(f, 0, sizeof(*f));
    strcpy(f->path, at);
    f->has = has;
    f->more = true;
    return p->more = (int32_t)p->found_n++;
}

// How much further each letter of 'font' moves the pen, in pixels, at 'px' pixels to the em.
static float part_track(const TextParts *p, int32_t font, float px) {
    return font >= 0 && p->found[font].more ? (float)p->track * px / 1000.0f : 0.0f;
}

static bool part_has(const TextParts *p, FT_Face own, FT_Face spare, int32_t font, uint32_t ch) {
    if (font == PART_OWN) return FT_Get_Char_Index(own, ch) != 0u;
    if (font == PART_SPARE) return spare && FT_Get_Char_Index(spare, ch) != 0u;
    return FcCharSetHasChar(p->found[font].has, ch);
}

// Whether 'c' is drawn with what is before it, as an accent is, or only says how that is joined.
static bool part_leans(uint32_t c, hb_unicode_general_category_t cat) {
    return cat == HB_UNICODE_GENERAL_CATEGORY_NON_SPACING_MARK || cat == HB_UNICODE_GENERAL_CATEGORY_SPACING_MARK ||
        cat == HB_UNICODE_GENERAL_CATEGORY_ENCLOSING_MARK || cat == HB_UNICODE_GENERAL_CATEGORY_FORMAT || (c >= 0xFE00u && c <= 0xFE0Fu);
}

static uint32_t part_read(const uint8_t *s, uint32_t len, uint32_t *i) {
    uint32_t b = s[*i], n = b < 0x80u ? 1u : ((b >> 5) == 6u ? 2u : ((b >> 4) == 14u ? 3u : ((b >> 3) == 30u ? 4u : 1u)));
    uint32_t c = n == 1u ? (b < 0x80u ? b : 0xFFFDu) : b & (0x7Fu >> n);
    if (*i + n > len) { *i = len; return 0xFFFDu; }
    for (uint32_t k = 1; k < n; k++) c = (c << 6) | (s[*i + k] & 0x3Fu);
    *i += n;
    return c;
}

// Cuts 's' into p->parts, in the order it is read. Answers how many there are, 0 where nothing is to be cut: then the whole of
// it runs from left to right in its own face, as most text does. 'path' is where that face is. 'base' gets the level of the text itself.
static uint32_t parts_cut(TextParts *p, FT_Library lib, const char *path, FT_Face own, FT_Face spare, const uint8_t *s, uint32_t len, uint8_t *base) {
    *base = 0;
    uint32_t i = 0;
    while (i < len && s[i] < 0x80u) i++;
    if (i == len) return 0;
    hb_unicode_funcs_t *u = hb_unicode_funcs_get_default();
    if (p->chars_cap < len) {
        PartChar *more = realloc(p->chars, (size_t)len * sizeof(PartChar));
        if (!more) return 0;
        p->chars = more;
        p->chars_cap = len;
    }
    PartChar *c = p->chars;
    uint32_t n = 0;
    bool whole = true, kana = false, hangul = false;
    hb_script_t before = HB_SCRIPT_COMMON;
    for (i = 0; i < len; n++) {
        PartChar *at = &c[n];
        at->off = i;
        at->ch = part_read(s, len, &i);
        hb_unicode_general_category_t cat = hb_unicode_general_category(u, at->ch);
        hb_script_t script = hb_unicode_script(u, at->ch);
        at->kind = part_kind(at->ch, script, cat);
        // What is of no script in particular goes with what is before it.
        if (script == HB_SCRIPT_COMMON || script == HB_SCRIPT_INHERITED || script == HB_SCRIPT_UNKNOWN) script = before;
        at->script = before = script;
        kana = kana || script == HB_SCRIPT_HIRAGANA || script == HB_SCRIPT_KATAKANA;
        hangul = hangul || script == HB_SCRIPT_HANGUL;
        bool leans = n > 0 && part_leans(at->ch, cat);
        at->font = leans ? INT32_MIN : (part_has(p, own, spare, PART_OWN, at->ch) || at->kind == BIDI_BN ? PART_OWN : INT32_MAX);
        whole = whole && at->font == PART_OWN && at->kind != BIDI_R && at->kind != BIDI_AL && at->kind != BIDI_AN && part_simple(script);
    }
    if (whole) return 0;
    *base = part_levels(c, n);
    int32_t more = part_more(p, lib, path);

    const TT_OS2 *os2 = (const TT_OS2 *)FT_Get_Sfnt_Table(own, FT_SFNT_OS2);
    int weight = os2 && os2->usWeightClass >= 100u && os2->usWeightClass <= 900u ? os2->usWeightClass : 400;
    bool slanted = (own->style_flags & FT_STYLE_FLAG_ITALIC) != 0;
    // Chinese and Japanese write some of the same characters differently.
    const char *home = getenv("LC_ALL");
    if (!home || !home[0]) home = getenv("LC_CTYPE");
    if (!home || !home[0]) home = getenv("LANG");
    bool eastern = home && (strncmp(home, "zh", 2) == 0 || strncmp(home, "ja", 2) == 0 || strncmp(home, "ko", 2) == 0);
    const char *han = kana ? "ja" : (hangul ? "ko" : (eastern ? "" : "zh-cn"));
    for (uint32_t k = 0; k < n; k++) {
        PartChar *at = &c[k];
        PartChar *prev = k > 0 ? &c[k - 1] : NULL;
        if (at->font == INT32_MIN) {
            // An accent is drawn from the font of its letter; where that lacks it, both from one that has it, if there is one.
            at->font = prev->font;
            at->script = prev->script;
            hb_codepoint_t both = 0;
            if (at->kind == BIDI_BN || part_has(p, own, spare, at->font, at->ch)) continue;
            // An e and an accent are drawn as the one letter they make.
            if (hb_unicode_compose(u, prev->ch, at->ch, &both) && part_has(p, own, spare, at->font, both)) continue;
            if (more != PART_OWN && prev->font == PART_OWN && hb_unicode_compose(u, prev->ch, at->ch, &both) && part_has(p, own, spare, more, both)) {
                prev->font = at->font = more;
                continue;
            }
            int32_t other = part_has(p, own, spare, PART_SPARE, at->ch) ? PART_SPARE : part_find(p, at->ch, weight, slanted, "");
            if (other == PART_OWN) continue;
            at->font = other;
            for (uint32_t j = k; j-- > 0;) {
                bool letter = !part_leans(c[j].ch, hb_unicode_general_category(u, c[j].ch));
                if (!part_has(p, own, spare, other, c[j].ch)) break;
                c[j].font = other;
                if (letter) break;
            }
            continue;
        }
        if (at->font == PART_OWN) continue;
        if (more != PART_OWN && part_has(p, own, spare, more, at->ch)) { at->font = more; continue; }
        bool cjk = at->script == HB_SCRIPT_HAN || at->script == HB_SCRIPT_HIRAGANA || at->script == HB_SCRIPT_KATAKANA || at->script == HB_SCRIPT_HANGUL ||
            (at->ch >= 0x3000u && at->ch <= 0x303Fu) || (at->ch >= 0xFF00u && at->ch <= 0xFFEFu);
        if (prev && prev->font != PART_OWN && prev->font != more && prev->script == at->script && part_has(p, own, spare, prev->font, at->ch)) { at->font = prev->font; continue; }
        bool sign = hb_unicode_script(u, at->ch) == HB_SCRIPT_COMMON;
        if (sign && !cjk && part_has(p, own, spare, PART_SPARE, at->ch)) { at->font = PART_SPARE; continue; }
        at->font = part_find(p, at->ch, weight, slanted, cjk ? han : "");
        if (at->font == PART_OWN && part_has(p, own, spare, PART_SPARE, at->ch)) at->font = PART_SPARE;
    }
    uint32_t count = 0;
    for (uint32_t k = 0; k < n; k++) {
        TextPart *last = count > 0 ? &p->parts[count - 1u] : NULL;
        uint32_t end = k + 1 < n ? c[k + 1].off : len;
        if (last && last->font == c[k].font && last->level == c[k].level && (last->script == c[k].script || (part_simple(last->script) && part_simple(c[k].script)))) {
            last->len = end - last->off;
            if (last->script == HB_SCRIPT_COMMON) last->script = c[k].script;
            continue;
        }
        if (count == p->parts_cap) {
            uint32_t cap = p->parts_cap ? p->parts_cap * 2u : 32u;
            TextPart *more = realloc(p->parts, (size_t)cap * sizeof(TextPart));
            if (!more) return 0;
            p->parts = more;
            p->parts_cap = cap;
        }
        p->parts[count++] = (TextPart){ .off = c[k].off, .len = end - c[k].off, .font = c[k].font, .level = c[k].level, .script = c[k].script };
    }
    return count;
}

// Shapes part 'at' of 's' in 'font', with what is around it known, as Arabic's letters take their form from their neighbours.
static void part_shape(hb_buffer_t *buf, hb_font_t *font, const uint8_t *s, uint32_t len, const TextPart *at) {
    hb_buffer_clear_contents(buf);
    hb_buffer_add_utf8(buf, (const char *)s, (int)len, at->off, (int)at->len);
    hb_buffer_set_direction(buf, (at->level & 1u) != 0u ? HB_DIRECTION_RTL : HB_DIRECTION_LTR);
    if (at->script != HB_SCRIPT_COMMON) hb_buffer_set_script(buf, at->script);
    hb_buffer_guess_segment_properties(buf);
    hb_shape(font, buf, NULL, 0);
}
