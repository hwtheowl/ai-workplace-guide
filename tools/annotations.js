/*
 * Annotation specs for user captures. Coordinates are in source-image pixels.
 * src: raw capture under captures-raw/ (gitignored, local only).
 * crop: area kept in the output. Anything outside is dropped (used to remove personal info).
 * marks: box (red outline), badge (numbered circle), mask (solid cover for personal info).
 * Output: assets/img/<key>.png  (render command: see AGENTS.md "Images").
 */
window.ANNOT = {
  "sk-chatgpt-01": {
    src: "../captures-raw/chatgpt-01.png",
    crop: { x: 0, y: 0, w: 480, h: 245 },
    marks: [
      { type: "badge", n: 1, x: 128, y: 199 }
    ]
  },
  "sk-chatgpt-02": {
    src: "../captures-raw/chatgpt-02.png",
    crop: { x: 0, y: 0, w: 848, h: 300 },
    marks: [
      { type: "badge", n: 1, x: 728, y: 89 },
      { type: "badge", n: 2, x: 597, y: 217 }
    ]
  },
  "sk-chatgpt-03": {
    src: "../captures-raw/chatgpt-03.png",
    crop: { x: 0, y: 0, w: 609, h: 760 },
    marks: [
      { type: "box", x: 22, y: 124, w: 564, h: 40 },
      { type: "badge", n: 1, x: 586, y: 124 },
      { type: "box", x: 22, y: 296, w: 564, h: 40 },
      { type: "badge", n: 2, x: 586, y: 296 },
      { type: "box", x: 22, y: 370, w: 564, h: 40 },
      { type: "badge", n: 3, x: 586, y: 370 },
      { type: "box", x: 35, y: 629, w: 26, h: 26 },
      { type: "badge", n: 4, x: 48, y: 611 },
      { type: "box", x: 440, y: 702, w: 147, h: 36 },
      { type: "badge", n: 5, x: 440, y: 702 }
    ]
  }
};
