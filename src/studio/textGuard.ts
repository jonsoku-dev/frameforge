export type ClippedText = {text: string; side: 'top' | 'bottom' | 'left' | 'right'; px: number; element: Element; /** The block whose mask clips it (`data-block`), or null for scene code. */ block: string | null};

/** The render failure for clipped text: where it is clipped, by which block, and what to change. */
export function clippedTextMessage(clipped: Pick<ClippedText, 'text' | 'side' | 'px' | 'block'>[]): string {
  const where = clipped.slice(0, 3).map(item => `"${item.text}" ${item.side} ${item.px}px${item.block ? ` in <${item.block}>` : ''}`).join(', ');
  const block = clipped.find(item => item.block)?.block;
  const fix = block
    ? `this font's ink leaves the <${block}> mask (0.4em below and 0.3em beside each glyph); pick a display face that fits it, or widen blockMask in src/blocks/text.tsx by the clipped amount with an equal negative margin`
    : 'grow the clipping box by the clipped px on that side (padding with an equal negative margin keeps the layout)';
  return `Clipped text: ${where}. Fix: ${fix}. For an intentional entrance or exit only, set data-clip="allow" on the moving text or its wrapper.`;
}

let ctx: CanvasRenderingContext2D | null = null;

type Clipper = {element: Element; moving: HTMLElement[]; allowed: boolean};

function clipperOf(parent: Element, root: Element, includeAllowed: boolean): Clipper | null {
  const moving: HTMLElement[] = [];
  for (let node: Element | null = parent; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    const clips = node === root || style.clipPath !== 'none' || [style.overflow, style.overflowX, style.overflowY].some(value => value !== 'visible');
    if (!clips) {
      // A transform between text and its mask is a reveal in motion; the check is made with those transforms removed.
      if (style.transform !== 'none' && node instanceof HTMLElement) moving.push(node);
      continue;
    }
    const allow = parent.closest('[data-clip="allow"]');
    const allowed = !!allow && root.contains(allow);
    return allowed && !includeAllowed ? null : {element: node, moving: allowed ? [] : moving, allowed};
  }
  return null;
}

type RenderedClip = ClippedText & {motion?: {node: Node; mask: Element; position: number[]}};

export function clipPosition(node: Node, mask: Element): number[] {
  const range = document.createRange();
  range.selectNodeContents(node);
  const {left, top} = mask.getBoundingClientRect();
  return [...range.getClientRects()].flatMap(rect => [rect.left - left, rect.top - top]);
}

export function findClippedText(root: Element, includeAllowed = false): RenderedClip[] {
  ctx ??= document.createElement('canvas').getContext('2d');
  if (!ctx) return [];
  const found: RenderedClip[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const content = node.textContent ?? '';
    if (!parent || !content.trim()) continue;
    const clipper = clipperOf(parent, root, includeAllowed);
    if (!clipper) continue;
    const style = getComputedStyle(parent);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const ink = ctx.measureText(content);
    const contentArea = ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent;
    const range = document.createRange();
    range.selectNodeContents(node);
    if (!contentArea) continue;
    // Unmarked reveals are checked at rest. Marked text is checked in its rendered position.
    const saved = clipper.moving.map(element => [element, element.style.transform] as const);
    for (const [element] of saved) element.style.transform = 'none';
    const lines = [...range.getClientRects()].filter(line => line.width > 0 && line.height > 0);
    const clip = clipper.element.getBoundingClientRect();
    const text = content.trim().slice(0, 24);
    const over: Record<ClippedText['side'], number> = {top: 0, bottom: 0, left: 0, right: 0};
    for (const [element, transform] of saved) element.style.transform = transform;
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
    const sides = (['top', 'bottom', 'left', 'right'] as const).filter(side => over[side] > 0.5);
    if (!sides.length) continue;
    const motion = clipper.allowed ? {node, mask: clipper.element, position: clipPosition(node, clipper.element)} : undefined;
    for (const side of sides) found.push({text, side, px: Math.round(over[side] * 10) / 10, element: parent, block: parent.closest('[data-block]')?.getAttribute('data-block') ?? null, motion});
  }
  return found;
}
