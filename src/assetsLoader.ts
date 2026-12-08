export interface PosterAssets {
  templeBg: HTMLImageElement;
  patternBg: HTMLImageElement;
  gdgMadurai: HTMLImageElement;
  gdgCloudMadurai: HTMLImageElement;
  devfestMadurai: HTMLImageElement;
  badge2026: HTMLImageElement;
  cardFrameGreen: HTMLImageElement;
  accentPlus: HTMLImageElement;
  accentArrow: HTMLImageElement;
  iconCalendar: HTMLImageElement;
  iconClock: HTMLImageElement;
  iconLocation: HTMLImageElement;
  bannerAmbassadors: HTMLImageElement;
  bannerAmbassador: HTMLImageElement;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load asset: ${src}`));
    img.src = src;
  });
}

let cachedAssetsPromise: Promise<PosterAssets> | null = null;

export function loadPosterAssets(): Promise<PosterAssets> {
  if (cachedAssetsPromise) return cachedAssetsPromise;

  cachedAssetsPromise = Promise.all([
    loadImage('/assets/temple-bg.png'),
    loadImage('/assets/pattern-bg.png'),
    loadImage('/assets/gdg-madurai.png'),
    loadImage('/assets/gdg-cloud-madurai.png'),
    loadImage('/assets/devfest-madurai.png'),
    loadImage('/assets/badge-2026.png'),
    loadImage('/assets/card-frame-green.png'),
    loadImage('/assets/accent-plus.png'),
    loadImage('/assets/accent-arrow.png'),
    loadImage('/assets/icon-calendar.png'),
    loadImage('/assets/icon-clock.png'),
    loadImage('/assets/icon-location.png'),
    loadImage('/assets/banner-ambassadors.png'),
    loadImage('/assets/banner-ambassador.png'),
    document.fonts.ready,
  ]).then(
    ([
      templeBg,
      patternBg,
      gdgMadurai,
      gdgCloudMadurai,
      devfestMadurai,
      badge2026,
      cardFrameGreen,
      accentPlus,
      accentArrow,
      iconCalendar,
      iconClock,
      iconLocation,
      bannerAmbassadors,
      bannerAmbassador,
    ]) => ({
      templeBg,
      patternBg,
      gdgMadurai,
      gdgCloudMadurai,
      devfestMadurai,
      badge2026,
      cardFrameGreen,
      accentPlus,
      accentArrow,
      iconCalendar,
      iconClock,
      iconLocation,
      bannerAmbassadors,
      bannerAmbassador,
    }),
  );

  return cachedAssetsPromise;
}

export function loadUserImage(url: string): Promise<HTMLImageElement> {
  return loadImage(url);
}
