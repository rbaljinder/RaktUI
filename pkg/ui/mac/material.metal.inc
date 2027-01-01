
// What an app's own shader for boxes is joined to (RaktUI): `linux/material.wgsl.inc` says what it is. The app's text comes after this.
struct Material {
    float2 at;
    float2 size;
    float4 fill;
    float4 numbers;
    float scale;
};

float4 material(Material m);

fragment QuadFOut material_fs(
    QuadVOut in                    [[stage_in]],
    device const QuadInst *quads   [[buffer(0)]],
    constant FrameUniforms &u      [[buffer(1)]],
    device const ClipRect *clips   [[buffer(2)]],
    constant float2 &target_px     [[buffer(4)]]
) {
    device const QuadInst &q = quads[in.iid];
    float2 pt = frag_pt(in.pos, u.viewport_pt, target_px, u.scale);
    float aa = 0.5f / max(u.scale, 1.0f);
    float shown = float(q.shadow.y);
    Material m;
    m.at = pt - q.rect.xy;
    m.size = q.rect.zw;
    m.fill = float4(q.fill) / max(shown, 1e-4f);
    m.numbers = float4(float3(q.border.yzw), float(q.shadow.z));
    m.scale = u.scale;
    float4 own = material(m) * shown;
    float clip_cov = 1.0f;
    if ((q.flags & 32u) != 0u) {
        uint cslot = q.flags >> 16u;
        if (cslot >= 16384u) discard_fragment();
        clip_cov = clip_coverage(clips[cslot], pt, aa);
    } else if (clip_reject(q.clip, pt)) {
        discard_fragment();
    }
    float2 half_sz = q.rect.zw * 0.5f;
    float2 p = pt - (q.rect.xy + half_sz);
    float max_rad = max(max(float(q.radii.x), float(q.radii.y)), max(float(q.radii.z), float(q.radii.w)));
    float d = sdf_rrect(p, half_sz, quad_corner_radius(p, q.radii), (q.flags & 1u) != 0u);
    float fill_cov = clamp(0.5f - d / (2.0f * aa), 0.0f, 1.0f);
    if (max_rad <= 0.01f) {
        fill_cov = (pt.x >= q.rect.x && pt.x < q.rect.x + q.rect.z && pt.y >= q.rect.y && pt.y < q.rect.y + q.rect.w) ? 1.0f : 0.0f;
    }
    if (clip_cov <= 0.0005f || fill_cov <= 0.0005f) discard_fragment();
    float4 line = float4(0.0f);
    float bw = float(q.border.x);
    if (bw > 0.01f && float(q.second_ink.w) > 0.001f) {
        line = float4(q.second_ink) * clamp(fill_cov - clamp(0.5f - (d + bw) / (2.0f * aa), 0.0f, 1.0f), 0.0f, 1.0f);
    }
    float4 c = (line + own * max(fill_cov - line.a, 0.0f)) * clip_cov;
    c.rgb = ign_dither_srgb(in.pos.xy, c);
    return quad_over(c);
}
