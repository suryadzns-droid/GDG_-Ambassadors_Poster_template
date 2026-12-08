import type { PosterAssets } from './assetsLoader';
import type { AmbassadorEntry, ImageFraming, PosterState, TabPosterData, TemplateMode } from './types';

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1350;

export interface LoadedUserImages {
  ambassadors: (HTMLImageElement | null)[];
  collegeLogo: HTMLImageElement | null;
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, value: string) {
  const extended = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in extended) {
    extended.letterSpacing = value;
  }
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 30, g: 190, b: 73 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const tintedFrameCache = new Map<string, HTMLCanvasElement>();

function getTintedFrameCanvas(
  baseFrame: HTMLImageElement,
  themeColor: string,
  width: number,
  height: number,
): HTMLCanvasElement {
  const key = `${themeColor.toLowerCase()}-${width}x${height}`;
  const cached = tintedFrameCache.get(key);
  if (cached) return cached;

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const octx = offscreen.getContext('2d');
  if (!octx) return offscreen;

  drawImageCover(octx, baseFrame, 0, 0, width, height, {
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  });

  if (themeColor.toLowerCase() !== '#1ebe49') {
    const imgData = octx.getImageData(0, 0, width, height);
    const data = imgData.data;
    const { r: tr, g: tg, b: tb } = hexToRgb(themeColor);
    const darkR = tr * 0.7;
    const darkG = tg * 0.7;
    const darkB = tb * 0.7;

    for (let i = 0; i < data.length; i += 4) {
      const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      const boost = Math.min(1.5, Math.max(0.45, lum * 2.15));
      data[i] = Math.min(255, Math.round(darkR * boost + lum * 20));
      data[i + 1] = Math.min(255, Math.round(darkG * boost + lum * 20));
      data[i + 2] = Math.min(255, Math.round(darkB * boost + lum * 20));
    }
    octx.putImageData(imgData, 0, 0);
  }

  tintedFrameCache.set(key, offscreen);
  return offscreen;
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  framing: ImageFraming,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const baseScale = Math.max(dw / iw, dh / ih);
  const scale = baseScale * Math.max(0.5, framing.zoom);
  const sw = iw * scale;
  const sh = ih * scale;

  const maxShiftX = Math.max(0, (sw - dw) / 2);
  const maxShiftY = Math.max(0, (sh - dh) / 2);

  const shiftX = (framing.offsetX / 100) * Math.max(maxShiftX, dw * 0.18 * (framing.zoom - 1));
  const shiftY = (framing.offsetY / 100) * Math.max(maxShiftY, dh * 0.18 * (framing.zoom - 1));

  const drawX = dx + (dw - sw) / 2 + shiftX;
  const drawY = dy + (dh - sh) / 2 + shiftY;

  ctx.drawImage(img, drawX, drawY, sw, sh);
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.min(dw / iw, dh / ih);
  const sw = iw * scale;
  const sh = ih * scale;
  ctx.drawImage(img, dx + (dw - sw) / 2, dy + (dh - sh) / 2, sw, sh);
}

function drawPhotoPlaceholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#e2e8f0');
  grad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  ctx.save();
  ctx.fillStyle = '#94a3b8';
  const cx = x + w / 2;
  const cy = y + h * 0.42;
  const headR = Math.min(w, h) * 0.16;
  ctx.beginPath();
  ctx.arc(cx, cy, headR, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(cx, cy + headR * 2.25, headR * 1.9, headR * 1.35, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.font = '600 18px "Google Sans", sans-serif';
  ctx.fillStyle = '#475569';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, y + h * 0.84);
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        lines.push(rest);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

function drawBottomGlow(ctx: CanvasRenderingContext2D, glowColor: string) {
  ctx.save();
  ctx.translate(POSTER_WIDTH / 2, POSTER_HEIGHT + 30);
  ctx.scale(1, 0.24);
  const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, 740);
  grad.addColorStop(0, rgba(glowColor, 0.72));
  grad.addColorStop(0.5, rgba(glowColor, 0.34));
  grad.addColorStop(1, rgba(glowColor, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 740, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCommonBackdropAndHeader(
  ctx: CanvasRenderingContext2D,
  assets: PosterAssets,
  mode: TemplateMode,
  glowColor: string,
) {
  const isSingle = mode === 'one';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.7;
  drawImageCover(ctx, assets.patternBg, -1, -54, 1081, 1621, {
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  });
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = isSingle ? 0.4 : 0.6;
  const templeTop = isSingle ? 835 : 805;
  drawImageCover(ctx, assets.templeBg, -49, templeTop, 1179, 664, {
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  });
  ctx.restore();

  drawBottomGlow(ctx, glowColor);

  ctx.drawImage(assets.gdgMadurai, 80, 71, 432, 100);
  ctx.drawImage(assets.gdgCloudMadurai, 585, 71, 415, 100);

  ctx.drawImage(assets.devfestMadurai, 296, 208, 361, 104);
  ctx.drawImage(assets.badge2026, 674, 262, 110, 50);

  const introTop = isSingle ? 348 : 345;
  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  ctx.font = '700 64px "Google Sans", sans-serif';
  setLetterSpacing(ctx, '-1.92px');
  const introText = 'Introducing';
  const introW = ctx.measureText(introText).width;

  ctx.font = '700 40px "Google Sans", sans-serif';
  setLetterSpacing(ctx, '-1.2px');
  const ourText = 'our';
  const ourW = ctx.measureText(ourText).width;

  const gap = 12;
  const totalW = introW + gap + ourW;
  const startX = (POSTER_WIDTH - totalW) / 2;
  const baselineY = introTop + 56;

  ctx.font = '700 64px "Google Sans", sans-serif';
  setLetterSpacing(ctx, '-1.92px');
  ctx.fillText(introText, startX, baselineY);

  ctx.font = '700 40px "Google Sans", sans-serif';
  setLetterSpacing(ctx, '-1.2px');
  ctx.fillText(ourText, startX + introW + gap, baselineY);
  ctx.restore();

  const bannerImg = isSingle ? assets.bannerAmbassador : assets.bannerAmbassadors;
  const bannerX = 95;
  const bannerY = introTop + 76;
  const bannerW = 889;
  const bannerH = 101;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.roundRect(bannerX, bannerY, bannerW, bannerH, [0, 99, 0, 99]);
  ctx.fillStyle = '#e94335';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(bannerX, bannerY, bannerW, bannerH, [0, 99, 0, 99]);
  ctx.clip();
  ctx.drawImage(bannerImg, bannerX, bannerY, bannerW, bannerH);
  ctx.restore();
}

function drawProminentQuote(
  ctx: CanvasRenderingContext2D,
  line1: string,
  line2: string,
  x: number,
  y: number,
  fontSize: number,
  lineGap: number,
  align: 'center' | 'left',
) {
  ctx.save();
  ctx.font = `500 ${fontSize}px "Google Sans", sans-serif`;
  setLetterSpacing(ctx, '-0.3px');
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  // Soft white legibility halo behind text so it stands out sharply over the temple backdrop
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(4, fontSize * 0.16);
  ctx.shadowColor = 'rgba(255, 255, 255, 0.95)';
  ctx.shadowBlur = 14;
  ctx.strokeText(line1, x, y);
  ctx.strokeText(line2, x, y + lineGap);

  // Crisp dark foreground fill
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#111827';
  ctx.fillText(line1, x, y);
  ctx.fillText(line2, x, y + lineGap);
  ctx.restore();
}

function drawCollegePill(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  collegeName: string,
  collegeLogo: HTMLImageElement | null,
  logoFit: 'cover' | 'contain',
  themeColor: string,
  compact = false,
) {
  const height = compact ? 54 : 68;
  const logoSize = compact ? 34 : 44;
  const gap = compact ? 12 : 16;
  const padX = compact ? 24 : 34;
  const maxPillW = compact ? 420 : 940;
  const minPillW = compact ? 260 : 540;

  ctx.save();
  let fontSize = compact ? 22 : 32;
  const displayName = collegeName.trim() || 'College Name';

  ctx.font = `600 ${fontSize}px "Google Sans", sans-serif`;
  setLetterSpacing(ctx, compact ? '-0.5px' : '-0.96px');
  const maxTextW = maxPillW - padX * 2 - logoSize - gap;
  while (ctx.measureText(displayName).width > maxTextW && fontSize > 16) {
    fontSize -= 1;
    ctx.font = `600 ${fontSize}px "Google Sans", sans-serif`;
  }

  const textW = Math.min(maxTextW, ctx.measureText(displayName).width);
  const contentW = logoSize + gap + textW;
  const pillW = Math.min(maxPillW, Math.max(minPillW, contentW + padX * 2));
  const pillX = centerX - pillW / 2;

  ctx.save();
  ctx.shadowColor = rgba(themeColor, 0.25);
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = themeColor;
  ctx.beginPath();
  ctx.roundRect(pillX, topY, pillW, height, 12);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(pillX + 1, topY + 1, pillW - 2, height - 2, 11);
  ctx.stroke();

  const contentStartX = centerX - contentW / 2;
  const logoX = contentStartX;
  const logoY = topY + (height - logoSize) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.arc(logoX + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();

  if (collegeLogo) {
    if (logoFit === 'cover') {
      drawImageCover(ctx, collegeLogo, logoX, logoY, logoSize, logoSize, {
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
      });
    } else {
      const innerPad = 3;
      drawImageContain(
        ctx,
        collegeLogo,
        logoX + innerPad,
        logoY + innerPad,
        logoSize - innerPad * 2,
        logoSize - innerPad * 2,
      );
    }
  } else {
    ctx.fillStyle = themeColor;
    ctx.font = `700 ${Math.round(logoSize * 0.34)}px "Google Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LOGO', logoX + logoSize / 2, logoY + logoSize / 2 + 1);
  }
  ctx.restore();

  ctx.fillStyle = collegeName.trim() ? '#ffffff' : 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayName, logoX + logoSize + gap, topY + height / 2 + 1, maxTextW);

  ctx.restore();
}

function drawEventPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bgColor: string,
  icon: HTMLImageElement,
  label: string,
  value: string,
) {
  ctx.save();
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();

  const iconSize = 24;
  const padX = 22;
  const gap = 10;
  ctx.drawImage(icon, x + padX, y + (h - iconSize) / 2, iconSize, iconSize);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px "Google Sans", sans-serif';
  setLetterSpacing(ctx, '-0.3px');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const text = `${label} ${value}`.trim();
  ctx.fillText(text, x + padX + iconSize + gap, y + h / 2 + 1);
  ctx.restore();
}

function measureEventPillWidth(ctx: CanvasRenderingContext2D, label: string, value: string): number {
  ctx.save();
  ctx.font = '700 20px "Google Sans", sans-serif';
  setLetterSpacing(ctx, '-0.3px');
  const textW = ctx.measureText(`${label} ${value}`.trim()).width;
  ctx.restore();
  return Math.ceil(22 + 24 + 10 + textW + 22);
}

interface GlowingCardOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  pad: number;
  outerRadius: number;
  innerRadius: number;
  themeColor: string;
  framing: ImageFraming;
  placeholderLabel: string;
}

function drawGlowingPortraitCard(
  ctx: CanvasRenderingContext2D,
  assets: PosterAssets,
  photo: HTMLImageElement | null,
  opts: GlowingCardOptions,
) {
  const { x, y, w, h, pad, outerRadius, innerRadius, themeColor, framing, placeholderLabel } =
    opts;

  ctx.save();
  ctx.shadowColor = rgba(themeColor, 0.3);
  ctx.shadowBlur = 26;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, outerRadius);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, outerRadius);
  ctx.clip();
  const frameCanvas = getTintedFrameCanvas(assets.cardFrameGreen, themeColor, w, h);
  ctx.drawImage(frameCanvas, x, y, w, h);
  ctx.restore();

  const px = x + pad;
  const py = y + pad;
  const pw = w - pad * 2;
  const ph = h - pad * 2;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, innerRadius);
  ctx.clip();
  if (photo) {
    drawImageCover(ctx, photo, px, py, pw, ph, framing);
  } else {
    drawPhotoPlaceholder(ctx, px, py, pw, ph, placeholderLabel);
  }
  ctx.restore();
}

function drawGridAmbassadorCard(
  ctx: CanvasRenderingContext2D,
  assets: PosterAssets,
  ambassador: AmbassadorEntry,
  photo: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  themeColor: string,
  placeholderLabel: string,
) {
  drawGlowingPortraitCard(ctx, assets, photo, {
    x,
    y,
    w,
    h,
    pad: 12,
    outerRadius: 18,
    innerRadius: 6,
    themeColor,
    framing: ambassador.framing,
    placeholderLabel,
  });

  const centerX = x + w / 2;
  let textY = y + h + 14;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  const hasName = ambassador.name.trim().length > 0;
  const name = hasName ? ambassador.name.trim() : 'Ambassador Name';
  let nameSize = 24;
  ctx.font = `700 ${nameSize}px "Google Sans", sans-serif`;
  setLetterSpacing(ctx, '-0.72px');
  while (ctx.measureText(name).width > w + 24 && nameSize > 18) {
    nameSize -= 1;
    ctx.font = `700 ${nameSize}px "Google Sans", sans-serif`;
  }
  ctx.fillStyle = hasName ? '#000000' : '#64748b';
  ctx.fillText(name, centerX, textY);

  textY += nameSize + 5;

  const role = ambassador.role.trim();
  const displayRole = role || (!hasName ? 'Department / Role' : '');
  if (displayRole) {
    ctx.font = '600 20px "Google Sans", sans-serif';
    setLetterSpacing(ctx, '-0.6px');
    ctx.fillStyle = role ? '#52525b' : '#94a3b8';
    const roleLines = wrapText(ctx, displayRole, w + 8, 2);
    for (const line of roleLines) {
      ctx.fillText(line, centerX, textY);
      textY += 24;
    }
  }
  ctx.restore();
}

function renderMultiAmbassadors(
  ctx: CanvasRenderingContext2D,
  state: PosterState,
  tabData: TabPosterData,
  assets: PosterAssets,
  images: LoadedUserImages,
  count: 2 | 3,
) {
  drawCommonBackdropAndHeader(ctx, assets, state.mode, tabData.themeColor);

  const cardW = 272;
  const cardH = 345;
  const cardGap = count === 2 ? 54 : 52;
  const groupW = cardW * count + cardGap * (count - 1);
  const startX = (POSTER_WIDTH - groupW) / 2;
  const cardY = 557;

  for (let i = 0; i < count; i++) {
    const cx = startX + i * (cardW + cardGap);
    drawGridAmbassadorCard(
      ctx,
      assets,
      tabData.ambassadors[i],
      images.ambassadors[i] ?? null,
      cx,
      cardY,
      cardW,
      cardH,
      tabData.themeColor,
      `Photo ${i + 1}`,
    );
  }

  // Yellow arrow on top-left corner of first card
  ctx.save();
  ctx.translate(startX + 10, cardY + 6);
  ctx.rotate((-39.94 * Math.PI) / 180);
  ctx.drawImage(assets.accentArrow, -40, -25, 80, 50);
  ctx.restore();

  // Blue plus on bottom-right corner of last card
  const lastCardX = startX + (count - 1) * (cardW + cardGap);
  ctx.save();
  ctx.translate(lastCardX + cardW - 14, cardY + cardH - 18);
  ctx.rotate((12 * Math.PI) / 180);
  ctx.drawImage(assets.accentPlus, -38, -36, 76, 72);
  ctx.restore();

  // College Pill
  drawCollegePill(
    ctx,
    POSTER_WIDTH / 2,
    987,
    tabData.collegeName,
    images.collegeLogo,
    tabData.logoFit,
    tabData.themeColor,
    false,
  );

  // Prominent Quote
  drawProminentQuote(ctx, state.quoteLine1, state.quoteLine2, POSTER_WIDTH / 2, 1076, 32, 40, 'center');

  // Bottom Horizontal Event Info Bar
  const pillH = 68;
  const pillY = 1192;
  const pillGap = 12;
  const pills = [
    { icon: assets.iconCalendar, label: 'DATE:', value: state.dateText },
    { icon: assets.iconClock, label: 'TIME:', value: state.timeText },
    { icon: assets.iconLocation, label: 'VENUE:', value: state.venueText },
  ];
  const widths = pills.map((p) => measureEventPillWidth(ctx, p.label, p.value));
  const totalBarW = widths.reduce((a, b) => a + b, 0) + pillGap * 2;
  let curX = (POSTER_WIDTH - totalBarW) / 2;

  pills.forEach((p, idx) => {
    drawEventPill(ctx, curX, pillY, widths[idx], pillH, '#0d244a', p.icon, p.label, p.value);
    curX += widths[idx] + pillGap;
  });
}

function renderOneAmbassador(
  ctx: CanvasRenderingContext2D,
  state: PosterState,
  tabData: TabPosterData,
  assets: PosterAssets,
  images: LoadedUserImages,
) {
  drawCommonBackdropAndHeader(ctx, assets, 'one', tabData.themeColor);

  const ambassador = tabData.ambassadors[0];
  const photo = images.ambassadors[0] ?? null;

  const cardX = 95;
  const cardY = 610;
  const cardW = 497;
  const cardH = 571;

  drawGlowingPortraitCard(ctx, assets, photo, {
    x: cardX,
    y: cardY,
    w: cardW,
    h: cardH,
    pad: 13,
    outerRadius: 20,
    innerRadius: 8,
    themeColor: tabData.themeColor,
    framing: ambassador.framing,
    placeholderLabel: 'Ambassador Photo',
  });

  const rightX = 622;
  const maxColW = 398;

  // Pre-measure right column blocks so the whole text + pill stack aligns vertically centered with the portrait card
  ctx.save();
  ctx.font = '700 40px "Google Sans", sans-serif';
  setLetterSpacing(ctx, '-1.2px');
  const hasName = ambassador.name.trim().length > 0;
  const ambName = hasName ? ambassador.name.trim() : 'Ambassador Name';
  const nameLines = wrapText(ctx, ambName, maxColW, 3);

  const ambRole = ambassador.role.trim();
  const displayRole = ambRole || (!hasName ? 'Designation / Bio' : '');
  ctx.font = '600 20px "Google Sans", sans-serif';
  setLetterSpacing(ctx, '-0.6px');
  const roleLines = displayRole ? wrapText(ctx, displayRole, maxColW - 10, 4) : [];
  ctx.restore();

  const nameLineH = 44;
  const roleLineH = 26;
  const pillH = 66;
  const pillGap = 12;
  const pillsBlockH = pillH * 3 + pillGap * 2;
  const quoteBlockH = 54;

  const totalRightH =
    nameLines.length * nameLineH +
    (roleLines.length > 0 ? 12 + roleLines.length * roleLineH : 0) +
    (tabData.showCollegeInOneMode ? 18 + 54 + 22 : 24) +
    quoteBlockH +
    28 +
    pillsBlockH;

  let curY = Math.max(585, Math.round(cardY + (cardH - totalRightH) / 2));

  // Name
  ctx.save();
  ctx.fillStyle = hasName ? '#000000' : '#64748b';
  ctx.font = '700 40px "Google Sans", sans-serif';
  setLetterSpacing(ctx, '-1.2px');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (const line of nameLines) {
    ctx.fillText(line, rightX, curY);
    curY += nameLineH;
  }
  ctx.restore();

  // Role / Bio
  if (roleLines.length > 0) {
    curY += 12;
    ctx.save();
    ctx.fillStyle = ambRole ? '#52525b' : '#94a3b8';
    ctx.font = '600 20px "Google Sans", sans-serif';
    setLetterSpacing(ctx, '-0.6px');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (const line of roleLines) {
      ctx.fillText(line, rightX, curY);
      curY += roleLineH;
    }
    ctx.restore();
  }

  // Optional College Pill
  if (tabData.showCollegeInOneMode) {
    curY += 18;
    drawCollegePill(
      ctx,
      rightX + 195,
      curY,
      tabData.collegeName,
      images.collegeLogo,
      tabData.logoFit,
      tabData.themeColor,
      true,
    );
    curY += 54 + 22;
  } else {
    curY += 24;
  }

  // Prominent Quote
  drawProminentQuote(ctx, state.quoteLine1, state.quoteLine2, rightX, curY, 24, 30, 'left');

  curY += quoteBlockH + 28;

  const pills = [
    { icon: assets.iconCalendar, label: 'DATE:', value: state.dateText },
    { icon: assets.iconClock, label: 'TIME:', value: state.timeText },
    { icon: assets.iconLocation, label: 'VENUE:', value: state.venueText },
  ];

  pills.forEach((p, idx) => {
    const pw = Math.min(maxColW, measureEventPillWidth(ctx, p.label, p.value));
    drawEventPill(
      ctx,
      rightX,
      curY + idx * (pillH + pillGap),
      pw,
      pillH,
      '#000000',
      p.icon,
      p.label,
      p.value,
    );
  });
}

export function renderPoster(
  canvas: HTMLCanvasElement,
  state: PosterState,
  assets: PosterAssets,
  images: LoadedUserImages,
) {
  if (canvas.width !== POSTER_WIDTH) canvas.width = POSTER_WIDTH;
  if (canvas.height !== POSTER_HEIGHT) canvas.height = POSTER_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const tabData = state.tabs[state.mode];

  if (state.mode === 'one') {
    renderOneAmbassador(ctx, state, tabData, assets, images);
  } else if (state.mode === 'three') {
    renderMultiAmbassadors(ctx, state, tabData, assets, images, 3);
  } else {
    renderMultiAmbassadors(ctx, state, tabData, assets, images, 2);
  }
}

export function buildExportFilename(state: PosterState): string {
  const tabData = state.tabs[state.mode];
  const base =
    state.mode === 'one'
      ? tabData.ambassadors[0]?.name || 'ambassador'
      : tabData.collegeName || 'ambassadors';
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `devfest-madurai-2026-${slug || 'poster'}.png`;
}
