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

/** Four colours, from the coast outwards: shore, near water, open sea, and (on the planet) the deep sea far from any land. */
export type SeaColours = readonly [HexColor, HexColor, HexColor, HexColor];
/**
 * The home map's sea is seen as Science Island's, the standard of the whole series (2026-12-31, the owner's choice): its own
 * four colours for each time of day, not one set under a tint. Science Island writes, for morning, noon, sunset, dusk:
 *   #6fdcf0 #4aaeea #3a88e6 #3886e4 · #62dcf4 #36a8f2 #2474d8 #2272d6 · #86c8f6 #6a9cee #5a84e6 #5780e2 · #52b8e0 #3a86d8 #2f6cc8 #2d69c4
 * The light here (environments.ts) is not Science Island's, so the colours below are not those: they are the ones that come
 * out the same on the screen, measured in both sites. A change to the light or the tone mapping asks for new ones;
 * tests/home-sea.test.ts notices it.
 */
export const HOME_SEA: Readonly<Record<'chart' | 'planet', Readonly<Record<EnvironmentId, SeaColours>>>> = {
  chart: {
    morning: ['#77deed', '#50b1e8', '#3f8ae3', '#3c86e3'],
    noon: ['#5ed4e6', '#32a4e5', '#2371cc', '#206dcb'],
    sunset: ['#8ac3f9', '#6d99f0', '#5d80e9', '#597be4'],
    dusk: ['#56bee9', '#3c8ae0', '#3572d1', '#326fcd'],
  },
  planet: {
    morning: ['#74dcea', '#4eade5', '#3d88e2', '#3b85df'],
    noon: ['#5dd1e4', '#319fe2', '#206dc9', '#1e6ac6'],
    sunset: ['#86c0f5', '#6a95ed', '#597ee5', '#577ae0'],
    dusk: ['#59ccfa', '#4095f1', '#3278df', '#3575dc'],
  },
};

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
