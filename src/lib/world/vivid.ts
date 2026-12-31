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

/** Four colours, from the coast to the open sea: shallows, lagoon, coastal water, open sea. */
export type SeaColours = readonly [HexColor, HexColor, HexColor, HexColor];
/**
 * The home map's sea is seen as Design Island's (2026-12-31, the owner's choice; until then it was a deep blue of its own):
 * its own four colours for each time of day, not one set under a tint. Design Island writes, for morning, noon, sunset, dusk:
 *   #bdf5e2 #5fdccf #2fbdf0 #1f8fec · #a4f2dc #3dd6c9 #1b9bd8 #1470c6 · #ffe2c4 #74dfe0 #43a4ee #2c70e2 · #9be3dc #4cb8c4 #3580bd #28519c
 * The light (environments.ts) and the tone mapping here are not Design Island's, which has none (its canvas is `flat`), so the
 * colours below are not those: they are the ones that come out the same on the screen, measured in both sites. A change to
 * the light or the tone mapping asks for new ones; tests/home-sea.test.ts notices it.
 */
export const HOME_SEA: Readonly<Record<'chart' | 'planet', Readonly<Record<EnvironmentId, SeaColours>>>> = {
  chart: {
    morning: ['#c6fae0', '#70e1ce', '#4dc3ed', '#4198e8'],
    noon: ['#a5edd3', '#4bc9ba', '#3493c6', '#2f6eb5'],
    sunset: ['#ffedcf', '#82e9e8', '#5cb2f6', '#4b84e8'],
    dusk: ['#b6fbfa', '#7ad1e1', '#679bd9', '#5b72b5'],
  },
  planet: {
    morning: ['#a9d3ba', '#5dbdab', '#3da4c5', '#327fc0'],
    noon: ['#84bea9', '#3ca598', '#2678a2', '#215894'],
    sunset: ['#ead3af', '#71c6bf', '#4b97c9', '#3c6fc0'],
    dusk: ['#a6e7e5', '#6dc0cd', '#5c8ec5', '#5267a5'],
  },
};

/** The planet's colours are written for water this much brighter: white itself is too dark for the evening's shallows there. */
export const PLANET_SEA_LIGHT = 1.6;
/** The foam at the coasts, as it is seen: no light falls on it (Design Island's; at dusk it dims its own to .62). */
export const FOAM: Readonly<Record<EnvironmentId, HexColor>> = { morning: '#ffffff', noon: '#ffffff', sunset: '#fff4ea', dusk: '#b4bcce' };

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
