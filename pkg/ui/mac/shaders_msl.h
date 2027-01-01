#pragma once

// .inc sources are also dependencies of Blood's native object cache.
static const char ui_shaders_msl[] = {
#embed "ui_types.metal.inc" suffix(,)
#embed "shaders.metal.inc" suffix(,)
    0
};

// RaktUI.
[[maybe_unused]] static const char ui_material_msl[] = {
#embed "material.metal.inc" suffix(,)
    0
};
