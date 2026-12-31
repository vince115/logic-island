import type { EnvironmentId, HexColor } from '../islands/environments';

/**
 * Bright toy-box colours, for the home page's world (2026-12-29): the landmarks' own colours are deep, and in the whole
 * world they read as dark spots. In Oklch, which keeps the hue: a strong colour becomes light and vivid, a dark one (a roof, a
 * machine) is lifted and shows its hue, and grass, trees, sand and stone are lifted as well. Lighter against darker stays
 * so throughout.
 */
export function vivid(r: number, g: number, b: number): [number, number, number] {
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s, C = Math.hypot(A, B);
  const strong = Math.max(0, Math.min(1, (C - .07) / .06)), dark = Math.max(0, Math.min(1, (.62 - L) / .2)) * (1 - strong);
  const rise = L + (1 - L) * .4 * Math.min(1, L / .5), light = rise + (Math.max(L, .65 + L * .12) - rise) * strong + Math.max(0, .56 + L * .3 - rise) * dark;
  // Grey stays grey; what has a hue shows it.
  const rich = C * (C < .012 ? 1 : 1.8 + .3 * dark), chroma = rich + (Math.max(C, .185) - rich) * strong;
  // As vivid as the screen can show at that lightness, never past it: past it the hue would turn.
  for (let k = C > 0 ? chroma / C : 1; ; k *= .94) {
    const a = A * k, c = B * k, p = (light + .3963377774 * a + .2158037573 * c) ** 3, q = (light - .1055613458 * a - .0638541728 * c) ** 3, u = (light - .0894841775 * a - 1.291485548 * c) ** 3;
    const out: [number, number, number] = [4.0767416621 * p - 3.3077115913 * q + .2309699292 * u, -1.2684380046 * p + 2.6097574011 * q - .3413193965 * u, -.0041960863 * p - .7034186147 * q + 1.707614701 * u];
    if (k < .05 || out.every(v => v > -.004 && v < 1.004)) return out.map(v => Math.max(0, Math.min(1, v))) as [number, number, number];
  }
}

/**
 * The seas' colours, shallow to deep (2026-12-30, the owner's choice): cyan at the shore, straight into a calm deep blue,
 * with nothing pale between. The planet has the fourth, far from land. The light and the tone mapping change them: at noon
 * `#3a6199` is seen as `#275fa0` (measured), so a colour wanted on the screen is not the one to write here.
 */
export const VIVID_SEA = ['#4ca0b0', '#3d77a3', '#3a6199', '#305891'] as const;
/** Morning and noon: the same steps a little nearer cyan (2026-12-31, the owner's choice); sunset and dusk keep the blues above. */
export const VIVID_SEA_DAY = ['#4aa3b0', '#3981a3', '#336f99', '#2a6590'] as const;
export const vividSea = (time: EnvironmentId) => time === 'morning' || time === 'noon' ? VIVID_SEA_DAY : VIVID_SEA;
/** What multiplies them at each time of day. The home map's own: under the environments' tints a deep sea turns violet at sunset. */
export const VIVID_SEA_TINT: Readonly<Record<EnvironmentId, HexColor>> = { morning: '#f8faff', noon: '#ffffff', sunset: '#fbf3ff', dusk: '#b8b4c4' };

/** `vivid` for a shader, on linear colours: the sea chart paints with it as it draws, and no model or texture changes. */
export const VIVID_GLSL = `
vec3 vividOf( float light, vec2 ab ) {
  vec3 k = vec3( light + .3963377774 * ab.x + .2158037573 * ab.y, light - .1055613458 * ab.x - .0638541728 * ab.y, light - .0894841775 * ab.x - 1.291485548 * ab.y );
  k = k * k * k;
  return vec3( 4.0767416621 * k.x - 3.3077115913 * k.y + .2309699292 * k.z, -1.2684380046 * k.x + 2.6097574011 * k.y - .3413193965 * k.z, -.0041960863 * k.x - .7034186147 * k.y + 1.707614701 * k.z );
}
vec3 vivid( vec3 c ) {
  vec3 k = pow( max( vec3( .4122214708 * c.r + .5363325363 * c.g + .0514459929 * c.b, .2119034982 * c.r + .6806995451 * c.g + .1073969566 * c.b, .0883024619 * c.r + .2817188376 * c.g + .6299787005 * c.b ), vec3( 0. ) ), vec3( 1. / 3. ) );
  float L = .2104542553 * k.x + .793617785 * k.y - .0040720468 * k.z;
  vec2 ab = vec2( 1.9779984951 * k.x - 2.428592205 * k.y + .4505937099 * k.z, .0259040371 * k.x + .7827717662 * k.y - .808675766 * k.z );
  float C = length( ab ), strong = clamp( ( C - .07 ) / .06, 0., 1. ), dark = clamp( ( .62 - L ) / .2, 0., 1. ) * ( 1. - strong );
  float rise = L + ( 1. - L ) * .4 * min( 1., L / .5 ), light = rise + ( max( L, .65 + L * .12 ) - rise ) * strong + max( 0., .56 + L * .3 - rise ) * dark;
  float rich = C * ( C < .012 ? 1. : 1.8 + .3 * dark ), chroma = rich + ( max( C, .185 ) - rich ) * strong, by = C > 0. ? chroma / C : 1.;
  vec3 made = vividOf( light, ab * by );
  for ( int i = 0; i < 40; i ++ ) {
    if ( by < .05 || ( min( made.r, min( made.g, made.b ) ) > -.004 && max( made.r, max( made.g, made.b ) ) < 1.004 ) ) break;
    by *= .94; made = vividOf( light, ab * by );
  }
  return clamp( made, 0., 1. );
}
`;
