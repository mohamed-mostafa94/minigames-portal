// Test 228: the full game (city rules, lessons, story, online rooms) ran only inside the Android app; the website
// played an older game. Both now run the same game: the app's WebView origin and the website's own origin.
export const FULL_ORIGIN = /^https:\/\/(appassets\.androidplatform\.net|(www\.)?boxgames\.online)$/;
export const FULL_GAME = FULL_ORIGIN.test(location.origin);
