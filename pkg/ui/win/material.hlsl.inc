
// What an app's own shader for boxes is joined to (RaktUI): `linux/material.wgsl.inc` says what it is. The app's text comes after this.
struct Material {
    float2 at;
    float2 size;
    float4 fill;
    float4 numbers;
    float  scale;
};

float4 material(Material m);

float4 material_fs(QuadVOut inp) : SV_Target0 {
    QuadInst q = quads[inp.iid];
    float aa = 0.5 / max(scale, 1.0);
    float4 border = unpack_f16x4(q.border);
    float4 rest = unpack_f16x4(q.shadow);
    Material m;
    m.at = inp.pt - q.rect.xy;
    m.size = q.rect.zw;
    m.fill = unpack_f16x4(q.fill) / max(rest.y, 1e-4);
    m.numbers = float4(border.yzw, rest.z);
    m.scale = scale;
    float4 own = material(m) * rest.y;
    float clip_cov = 1.0;
    if ((q.flags & 32u) != 0u) {
        uint cslot = q.flags >> 16u;
        if (cslot >= clip_count) { discard; }
        clip_cov = clip_coverage(clips[cslot], inp.pt, aa);
    } else if (clipped(q.clip, inp.pt)) {
        discard;
    }
    float2 half_sz = q.rect.zw * 0.5;
    float2 p = inp.pt - (q.rect.xy + half_sz);
    float4 r4 = unpack_f16x4(q.radii);
    float d = sdf_rrect(p, half_sz, quad_corner_radius(p, r4), (q.flags & 1u) != 0u);
    float fill_cov = saturate(0.5 - d / (2.0 * aa));
    if (max(max(r4.x, r4.y), max(r4.z, r4.w)) <= 0.01) {
        fill_cov = (abs(p.x) <= half_sz.x && abs(p.y) <= half_sz.y) ? 1.0 : 0.0;
    }
    if (clip_cov <= 0.0005 || fill_cov <= 0.0005) { discard; }
    float4 edge = float4(0.0, 0.0, 0.0, 0.0);
    float4 ink = unpack_f16x4(q.second_ink);
    if (border.x > 0.01 && ink.w > 0.001) {
        edge = ink * saturate(fill_cov - saturate(0.5 - (d + border.x) / (2.0 * aa)));
    }
    float4 c = (edge + own * max(fill_cov - edge.a, 0.0)) * clip_cov;
    return float4(ign_dither_srgb(inp.pos.xy, c), c.a);
}
