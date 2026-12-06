export type ClippedText = {text: string; side: 'top' | 'bottom' | 'left' | 'right'; px: number; element: Element; allowed: boolean; /** The block whose mask clips it (`data-block`), or null for scene code. */ block: string | null};

let ctx: CanvasRenderingContext2D | null = null;

function clipperOf(parent: Element, root: Element): Element | null {
  for (let node: Element | null = parent; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (node === root || style.clipPath !== 'none' || [style.overflow, style.overflowX, style.overflowY].some(value => value !== 'visible')) return node;
  }
  return null;
}

export function findClippedText(root: Element, {x = 1, y = 1} = {}): ClippedText[] {
  ctx ??= document.createElement('canvas').getContext('2d');
  if (!ctx) return [];
  const found: ClippedText[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const content = node.textContent ?? '';
    if (!parent || !content.trim()) continue;
    const clipper = clipperOf(parent, root);
    if (!clipper) continue;
    const style = getComputedStyle(parent);
    if (style.visibility !== 'visible') continue;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const ink = ctx.measureText(content);
    const contentArea = ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent;
    const range = document.createRange();
    range.selectNodeContents(node);
    if (!contentArea) continue;
    const lines = [...range.getClientRects()].filter(line => line.width > 0 && line.height > 0);
    const clip = clipper.getBoundingClientRect();
    const text = content.trim().slice(0, 24);
    const over: Record<ClippedText['side'], number> = {top: 0, bottom: 0, left: 0, right: 0};
    if (!lines.length) continue;
    lines.forEach((line, index) => {
      // Range rects span the font's content area whatever the line-height, and scale with CSS transforms above the clipper.
      const r = line.height / contentArea;
      const baseline = line.top + ink.fontBoundingBoxAscent * r;
      const left = index === 0 ? line.left - Math.max(0, ink.actualBoundingBoxLeft) * r : line.left;
      const right = index === lines.length - 1 ? line.right + Math.max(0, ink.actualBoundingBoxRight - ink.width) * r : line.right;
      over.top = Math.max(over.top, clip.top - (baseline - ink.actualBoundingBoxAscent * r));
      over.bottom = Math.max(over.bottom, baseline + ink.actualBoundingBoxDescent * r - clip.bottom);
      over.left = Math.max(over.left, clip.left - left);
      over.right = Math.max(over.right, right - clip.right);
    });
    for (const side of ['top', 'bottom'] as const) over[side] /= y;
    for (const side of ['left', 'right'] as const) over[side] /= x;
    const sides = (['top', 'bottom', 'left', 'right'] as const).filter(side => over[side] > 0.5);
    if (!sides.length) continue;
    const allowance = parent.closest('[data-clip="allow"]');
    const allowed = !!allowance && root.contains(allowance);
    // A rising label deliberately crosses only the bottom of its own mask.
    // A mask that would also crop the settled ink is still a defect.
    const height = parseFloat(style.height);
    const offset = clipper === parent.parentElement && clipper.hasAttribute('data-clip-reveal') && height > 0
      ? new DOMMatrixReadOnly(style.transform).m42 * parent.getBoundingClientRect().height / height / y
      : 0;
    for (const side of sides) found.push({text, side, px: Math.round(over[side] * 10) / 10, element: parent, block: parent.closest('[data-block]')?.getAttribute('data-block') ?? null, allowed: allowed || (side === 'bottom' && over.bottom - offset <= 0.5)});
  }
  return found;
}
