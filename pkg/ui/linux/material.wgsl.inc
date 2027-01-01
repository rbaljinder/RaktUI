
// What an app's own shader for boxes is joined to (RaktUI), with shaders.wgsl.inc. The app has `fn material(m: Material) -> vec4<f32>`
// and gives the light of a point, linear and premultiplied; corners, border, clip and how far the box is faded in are put to it here.
// `mac/material.metal.inc`, `win/material.hlsl.inc` and `web/js/draw.js` have the same.
struct Material {
    at: vec2<f32>,
    size: vec2<f32>,
    fill: vec4<f32>,
    numbers: vec4<f32>,
    scale: f32,
}

@fragment
fn material_fs(in: QuadVOut) -> @location(0) vec4<f32> {
    let q = quads[in.iid];
    let pt = frag_pt(in.pos.xy);
    let aa = 0.5 / max(u.scale, 1.0);
    let border = f16x4(q.border);
    let rest = f16x4(q.shadow);
    // Asked before anything is thrown away: a shader may look at how fast its values change from pixel to pixel.
    let own = material(Material(pt - q.rect.xy, q.rect.zw, f16x4(q.fill) / max(rest.y, 1e-4), vec4<f32>(border.yzw, rest.z), u.scale)) * rest.y;
    var clip_cov = 1.0;
    if ((q.flags & 32u) != 0u) {
        let cslot = q.flags >> 16u;
        if (cslot >= arrayLength(&clips)) { discard; }
        clip_cov = clip_coverage(clips[cslot], pt, aa);
    } else if (clipped(q.clip, pt)) {
        discard;
    }
    let half_sz = q.rect.zw * 0.5;
    let p = pt - (q.rect.xy + half_sz);
    let r4 = f16x4(q.radii);
    let d = sdf_rrect(p, half_sz, quad_corner_radius(p, r4), (q.flags & 1u) != 0u);
    var fill_cov = clamp(0.5 - d / (2.0 * aa), 0.0, 1.0);
    if (max(max(r4.x, r4.y), max(r4.z, r4.w)) <= 0.01) { fill_cov = sharp_fill_cov(q.rect, pt); }
    if (clip_cov <= 0.0005 || fill_cov <= 0.0005) { discard; }
    var line = vec4<f32>(0.0);
    let ink = f16x4(q.second_ink);
    if (border.x > 0.01 && ink.w > 0.001) {
        line = ink * clamp(fill_cov - clamp(0.5 - (d + border.x) / (2.0 * aa), 0.0, 1.0), 0.0, 1.0);
    }
    let c = (line + own * max(fill_cov - line.a, 0.0)) * clip_cov;
    return vec4<f32>(ign_dither_srgb(in.pos.xy, c), c.a);
}
