/* Realističtější trávník: úprava materiálu hřiště (MeshStandardMaterial).
   - pruhy po sekání mění jas podle směru pohledu (stébla položená střídavě k / od kamery),
   - jemná zrnitost stébel (dvě oktávy šumu, slábne do dálky),
   - lehké barevné skvrny ve větším měřítku, sníh u postranních čar, mokrý lesk při dešti. */

export function patchGrass(mat, { wet = false, snow = false, worn = 0, checker = 0 } = {}) {
  const u = { uWet: { value: wet ? 1 : 0 }, uSnow: { value: snow ? 1 : 0 }, uT: { value: 0 }, uWorn: { value: worn }, uCheck: { value: checker } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vGW; uniform float uWet; uniform float uSnow; uniform float uT; uniform float uWorn; uniform float uCheck;
        float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float gNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 V = normalize(cameraPosition - vGW);
          float sw = 105.0 / 18.0;
          float par = mod(floor((vGW.x + 52.5) / sw), 2.0) * 2.0 - 1.0;
          // stébla položená ve směru jízdy sekačky (podél z): z jedné strany světlejší, z druhé tmavší
          float sheen = (par * V.z * 0.11 + par * 0.015) * (1.0 - 0.75 * uWorn);
          float d = length(cameraPosition - vGW);
          float fine = gNoise(vGW.xz * 34.0) * 0.6 + gNoise(vGW.xz * 9.0) * 0.4;
          float near = clamp(1.0 - d / 70.0, 0.0, 1.0);
          float patchy = gNoise(vGW.xz * 0.18) - 0.5;
          vec3 g = diffuseColor.rgb;
          // méně „neonová“ zelená: lehce odsytit a ztmavit, do teplejšího tónu
          g = mix(g, vec3(dot(g, vec3(0.299, 0.587, 0.114))), 0.22) * vec3(0.9, 0.86, 0.74);
          g *= 1.0 + sheen;
          // šachovnice po dvojím sekání (udržovaný trávník)
          float par2 = mod(floor((vGW.z + 34.0) / 8.5), 2.0) * 2.0 - 1.0;
          g *= 1.0 + uCheck * par2 * (0.05 + V.x * 0.05);
          // trsy a barevné nepravidelnosti: stébla nejsou všude stejně hustá a zelená
          float tuft = gNoise(vGW.xz * 2.3) * 0.5 + gNoise(vGW.xz * 5.7 + 3.0) * 0.5;
          g *= 1.0 + (tuft - 0.5) * 0.16 * clamp(1.0 - d / 120.0, 0.0, 1.0);
          g = mix(g, g * vec3(1.16, 1.04, 0.72), smoothstep(0.58, 0.8, gNoise(vGW.xz * 0.34 + 11.0)) * 0.35);
          g *= 1.0 + (fine - 0.5) * 0.14 * near;
          g *= vec3(1.0 + patchy * 0.08, 1.0 + patchy * 0.05, 1.0);
          g *= mix(1.0, 0.78, uWet);
          // menší hřiště: nerovný, víc flekatý trávník, vyšlapaná hlína v brankovišti a na středu
          if (uWorn > 0.0) {
            float big = gNoise(vGW.xz * 0.11 + 7.0) - 0.5;
            g *= 1.0 + par * 0.06 * uWorn; // zeslabit pruhy z textury (tmavší pruh = lichý)
            g *= vec3(1.0 + big * 0.22 * uWorn + 0.04 * uWorn, 1.0 + big * 0.14 * uWorn, 1.0 - 0.1 * uWorn);
            float gm = (1.0 - smoothstep(4.0, 11.0, 52.5 - abs(vGW.x))) * (1.0 - smoothstep(4.0, 9.0, abs(vGW.z)));
            float cm = 1.0 - smoothstep(1.5, 5.0, length(vGW.xz));
            float dn = gNoise(vGW.xz * 0.9) * 0.65 + gNoise(vGW.xz * 3.7) * 0.35;
            float bald = clamp((gm * 1.1 + cm * 0.7) * uWorn, 0.0, 1.0) * smoothstep(0.32, 0.7, dn + (gm + cm) * 0.25);
            g = mix(g, vec3(0.27, 0.21, 0.14), bald * 0.85);
          }
          // sníh: poprašek mimo hrací plochu a řidší uvnitř
          float outer = step(52.5, abs(vGW.x)) + step(34.0, abs(vGW.z));
          float sn0 = gNoise(vGW.xz * 0.22) * 0.6 + gNoise(vGW.xz * 0.9) * 0.3 + gNoise(vGW.xz * 3.1) * 0.1;
          float edgeD = max(abs(vGW.x) - 50.0, abs(vGW.z) - 31.5); // u čar víc sněhu
          float sn = uSnow * clamp(min(outer, 1.0) * 0.82 + smoothstep(-6.0, 3.0, edgeD) * 0.3 + smoothstep(0.45, 0.85, sn0) * 0.32, 0.0, 0.88);
          diffuseColor.rgb = mix(g, vec3(0.93, 0.95, 0.98), sn);
        }`);
  };
  mat.customProgramCacheKey = () => 'fm-grass-v2';
  return { update: (t) => { u.uT.value = t; } };
}
