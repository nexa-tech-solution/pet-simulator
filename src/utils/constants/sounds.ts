/**
 * One voice clip per pet, wired to each pet via the `sound` field in `PETS`.
 *
 * `new URL(..., import.meta.url)` is the bundler-native way to reference a non-code
 * asset: Turbopack emits the file and hands back its served URL. Paths must stay
 * inline string literals for that detection to work.
 */
export const SOUNDS = {
  BUDDY: new URL('../../assets/sound/buddy-sound.mp3', import.meta.url).href,
  LUNA: new URL('../../assets/sound/luna-sound.mp3', import.meta.url).href,
  MISO: new URL('../../assets/sound/miso-sound.mp3', import.meta.url).href,
  MOCHI: new URL('../../assets/sound/mochi-sound.mp3', import.meta.url).href,
  PUMPKIN: new URL('../../assets/sound/pumpkin-sound.mp3', import.meta.url).href,
  SNOOPY: new URL('../../assets/sound/snoopy-sound.mp3', import.meta.url).href,
  SNOWY: new URL('../../assets/sound/snowy-sound.mp3', import.meta.url).href,
};

/** Default playback volume before the user changes it. */
export const DEFAULT_VOLUME = 0.7;

/** Looping background track for the mini-game screens. */
export const GAME_MUSIC = new URL('../../assets/sound/game-music.mp3', import.meta.url).href;

/** Whack-a-Mouse hit: mallet thud and squeak. */
export const WHACK_HIT = new URL('../../assets/sound/whack-hit.mp3', import.meta.url).href;

/** Pet Racer. The engine is a seamless 1s WAV loop; MP3 padding would click at the seam. */
export const RACE_ENGINE = new URL('../../assets/sound/race-engine.wav', import.meta.url).href;
export const RACE_BOOST = new URL('../../assets/sound/race-boost.mp3', import.meta.url).href;
export const RACE_GEM = new URL('../../assets/sound/race-gem.mp3', import.meta.url).href;
export const RACE_CRASH = new URL('../../assets/sound/race-crash.mp3', import.meta.url).href;

/** Treat Stack: marimba loop, a drop plop and a perfect-drop chime. */
export const STACK_MUSIC = new URL('../../assets/sound/stack-music.mp3', import.meta.url).href;
export const STACK_DROP = new URL('../../assets/sound/stack-drop.mp3', import.meta.url).href;
export const STACK_PERFECT = new URL('../../assets/sound/stack-perfect.mp3', import.meta.url).href;

/** Hoop Shot: sports groove, net swish, rim clank. */
export const HOOP_MUSIC = new URL('../../assets/sound/hoop-music.mp3', import.meta.url).href;
export const HOOP_SWISH = new URL('../../assets/sound/hoop-swish.mp3', import.meta.url).href;
export const HOOP_CLANK = new URL('../../assets/sound/hoop-clank.mp3', import.meta.url).href;

/** Pet Fishing: calm lake loop, cast splash, bite bloop, reel-in catch. */
export const FISHING_MUSIC = new URL('../../assets/sound/fishing-music.mp3', import.meta.url).href;
export const FISHING_SPLASH = new URL('../../assets/sound/fishing-splash.mp3', import.meta.url).href;
export const FISHING_BITE = new URL('../../assets/sound/fishing-bite.mp3', import.meta.url).href;
export const FISHING_CATCH = new URL('../../assets/sound/fishing-catch.mp3', import.meta.url).href;
