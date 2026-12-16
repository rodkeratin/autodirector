/* EZBot Radar feed — the weekly Radar rewrites THIS file; the app
   re-loads it (cache-busted) every time Rodrigo taps Refresh.
   RADAR_FEED_LOADS counts real re-loads so the app never fakes an update. */
window.RADAR_FEED_DATA = [
  { co: "Kling", date: "2026-12-14", tag: "radar_add", pri: "breaking", tk: "rf1_t", wk: "rf1_w", bk: "rf1_b", url: "https://kling.ai/" },
  { co: "Google Flow", date: "2026-12-14", tag: "radar_watch", pri: "daily", tk: "rf2_t", wk: "rf2_w", bk: "rf2_b", url: "https://labs.google/flow" },
  { co: "Luma", date: "2026-12-14", tag: "radar_watch", pri: "monday", tk: "rf3_t", wk: "rf3_w", bk: "rf3_b", url: "https://lumalabs.ai/" },
];
window.RADAR_FEED_LOADS = (window.RADAR_FEED_LOADS || 0) + 1;
