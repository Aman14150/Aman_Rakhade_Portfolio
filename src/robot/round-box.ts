/** Adds a rounded box to the path. Browsers before Safari 16 and Firefox 112 have no roundRect of their own. */
export function roundBox(pen: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number | number[]) {
  if (typeof pen.roundRect === "function") return pen.roundRect(x, y, width, height, radius);
  const corner = Math.min(Array.isArray(radius) ? Math.max(...radius) : radius, width / 2, height / 2);
  pen.moveTo(x + corner, y);
  pen.arcTo(x + width, y, x + width, y + height, corner);
  pen.arcTo(x + width, y + height, x, y + height, corner);
  pen.arcTo(x, y + height, x, y, corner);
  pen.arcTo(x, y, x + width, y, corner);
  pen.closePath();
}
