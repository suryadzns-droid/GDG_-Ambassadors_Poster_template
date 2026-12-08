import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  Palette,
  RefreshCw,
  User,
  Users,
} from 'lucide-react';
import { loadPosterAssets, loadUserImage, type PosterAssets } from './assetsLoader';
import { ImageUploader } from './components/ImageUploader';
import {
  buildExportFilename,
  type LoadedUserImages,
  POSTER_HEIGHT,
  POSTER_WIDTH,
  renderPoster,
} from './posterRenderer';
import {
  type AmbassadorEntry,
  createEmptyTabData,
  createInitialPosterState,
  DEFAULT_FRAMING,
  type PosterState,
  type TabPosterData,
  type TemplateMode,
  THEME_PRESETS,
} from './types';

function useLoadedImage(url: string | null): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<{ url: string; img: HTMLImageElement } | null>(null);

  useEffect(() => {
    if (!url) return;
    let active = true;
    loadUserImage(url).then((img) => {
      if (active) setLoaded({ url, img });
    });
    return () => {
      active = false;
    };
  }, [url]);

  return url && loaded?.url === url ? loaded.img : null;
}

export function App() {
  const [state, setState] = useState<PosterState>(() => createInitialPosterState());
  const [assets, setAssets] = useState<PosterAssets | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [footerOpen, setFooterOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const currentTab = state.tabs[state.mode];

  const amb1Img = useLoadedImage(currentTab.ambassadors[0]?.photoUrl ?? null);
  const amb2Img = useLoadedImage(currentTab.ambassadors[1]?.photoUrl ?? null);
  const amb3Img = useLoadedImage(currentTab.ambassadors[2]?.photoUrl ?? null);
  const logoImg = useLoadedImage(currentTab.collegeLogoUrl);

  const userImages: LoadedUserImages = {
    ambassadors: [amb1Img, amb2Img, amb3Img],
    collegeLogo: logoImg,
  };

  useEffect(() => {
    let active = true;
    loadPosterAssets()
      .then((loaded) => {
        if (active) setAssets(loaded);
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load template assets');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!assets || !canvasRef.current) return;
    renderPoster(canvasRef.current, state, assets, {
      ambassadors: [amb1Img, amb2Img, amb3Img],
      collegeLogo: logoImg,
    });
  }, [assets, state, amb1Img, amb2Img, amb3Img, logoImg]);

  const updateCurrentTab = (updater: (tab: TabPosterData) => TabPosterData) => {
    setState((prev) => ({
      ...prev,
      tabs: {
        ...prev.tabs,
        [prev.mode]: updater(prev.tabs[prev.mode]),
      },
    }));
  };

  const handleModeChange = (mode: TemplateMode) => {
    setState((prev) => ({ ...prev, mode }));
  };

  const updateAmbassador = (index: number, patch: Partial<AmbassadorEntry>) => {
    updateCurrentTab((tab) => {
      const nextAmbassadors = tab.ambassadors.map((amb, i) =>
        i === index ? { ...amb, ...patch } : amb,
      );
      return { ...tab, ambassadors: nextAmbassadors };
    });
  };

  const handleAmbassadorPhotoUpload = (index: number, file: File) => {
    const oldUrl = currentTab.ambassadors[index]?.photoUrl;
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    const nextUrl = URL.createObjectURL(file);
    updateAmbassador(index, {
      photoUrl: nextUrl,
      photoName: file.name,
      framing: { ...DEFAULT_FRAMING },
    });
  };

  const handleAmbassadorPhotoClear = (index: number) => {
    const oldUrl = currentTab.ambassadors[index]?.photoUrl;
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    updateAmbassador(index, {
      photoUrl: null,
      photoName: '',
      framing: { ...DEFAULT_FRAMING },
    });
  };

  const handleCollegeLogoUpload = (file: File) => {
    if (currentTab.collegeLogoUrl) URL.revokeObjectURL(currentTab.collegeLogoUrl);
    const nextUrl = URL.createObjectURL(file);
    updateCurrentTab((tab) => ({
      ...tab,
      collegeLogoUrl: nextUrl,
      collegeLogoName: file.name,
    }));
  };

  const handleCollegeLogoClear = () => {
    if (currentTab.collegeLogoUrl) URL.revokeObjectURL(currentTab.collegeLogoUrl);
    updateCurrentTab((tab) => ({
      ...tab,
      collegeLogoUrl: null,
      collegeLogoName: '',
    }));
  };

  const handleResetCurrentTab = () => {
    currentTab.ambassadors.forEach((a) => {
      if (a.photoUrl) URL.revokeObjectURL(a.photoUrl);
    });
    if (currentTab.collegeLogoUrl) URL.revokeObjectURL(currentTab.collegeLogoUrl);
    updateCurrentTab(() => createEmptyTabData(state.mode));
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !assets) return;
    setIsExporting(true);
    renderPoster(canvas, state, assets, userImages);
    canvas.toBlob(
      (blob) => {
        setIsExporting(false);
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = buildExportFilename(state);
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      'image/png',
      1.0,
    );
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-[#202124] flex flex-col">
      {/* Google 4-color top accent bar */}
      <div className="h-1 w-full grid grid-cols-4 shrink-0 sticky top-0 z-30">
        <div className="bg-[#4285f4]" />
        <div className="bg-[#ea4335]" />
        <div className="bg-[#fbbc04]" />
        <div className="bg-[#34a853]" />
      </div>

      {/* Top Header */}
      <header className="border-b border-[#dadce0] bg-white/95 backdrop-blur sticky top-1 z-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl bg-[#f8f9fa] border border-[#dadce0] flex items-center justify-center shrink-0 shadow-2xs"
              aria-hidden="true"
            >
              <svg viewBox="0 0 32 24" className="w-6 h-5">
                <path
                  d="M11 4L4 12l7 8"
                  fill="none"
                  stroke="#ea4335"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M4 12l7 8"
                  fill="none"
                  stroke="#4285f4"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M21 4l7 8-7 8"
                  fill="none"
                  stroke="#34a853"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M28 12l-7 8"
                  fill="none"
                  stroke="#fbbc04"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold text-[#202124] truncate">
                DevFest Madurai 2026
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleResetCurrentTab}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#dadce0] bg-white hover:bg-[#f1f3f4] text-xs sm:text-sm font-medium text-[#3c4043] transition-colors cursor-pointer"
              title="Clear photos and text in this tab to start the next poster"
            >
              <RefreshCw className="w-4 h-4 text-[#5f6368]" />
              <span className="hidden sm:inline">Clear / Next Poster</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!assets || isExporting}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-[#1a73e8] hover:bg-[#1765cc] disabled:opacity-50 text-white font-medium text-xs sm:text-sm shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Exporting...' : 'Export PNG (1080×1350)'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Controls */}
        <section className="lg:col-span-5 space-y-4">
          {/* 1. Template Mode */}
          <div className="rounded-2xl border border-[#dadce0] bg-white p-4 space-y-3 shadow-[0_1px_2px_rgba(60,64,67,0.06)]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5f6368]">
              1. Template Layout
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleModeChange('one')}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  state.mode === 'one'
                    ? 'border-[#fbbc04] bg-[#fef7e0] text-[#b06000]'
                    : 'border-[#dadce0] bg-[#f8f9fa] text-[#3c4043] hover:bg-[#f1f3f4]'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span>1 Person</span>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange('two')}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  state.mode === 'two'
                    ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1967d2]'
                    : 'border-[#dadce0] bg-[#f8f9fa] text-[#3c4043] hover:bg-[#f1f3f4]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>2 People</span>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange('three')}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  state.mode === 'three'
                    ? 'border-[#34a853] bg-[#e6f4ea] text-[#137333]'
                    : 'border-[#dadce0] bg-[#f8f9fa] text-[#3c4043] hover:bg-[#f1f3f4]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>3 People</span>
              </button>
            </div>
          </div>

          {/* 2. Theme Accent Color */}
          <div className="rounded-2xl border border-[#dadce0] bg-white p-4 space-y-3 shadow-[0_1px_2px_rgba(60,64,67,0.06)]">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5f6368] flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#1a73e8]" />
                2. Theme Color (Borders &amp; College Pill)
              </h2>
              <span className="text-xs font-mono text-[#5f6368] bg-[#f1f3f4] px-2 py-0.5 rounded-md">
                {currentTab.themeColor}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {THEME_PRESETS.map((preset) => {
                const active = currentTab.themeColor.toLowerCase() === preset.color.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateCurrentTab((tab) => ({ ...tab, themeColor: preset.color }))
                    }
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1967d2]'
                        : 'border-[#dadce0] bg-[#f8f9fa] text-[#3c4043] hover:bg-[#f1f3f4]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.color }}
                    />
                    {preset.label}
                  </button>
                );
              })}

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#dadce0] bg-[#f8f9fa] hover:bg-[#f1f3f4] text-xs font-medium text-[#3c4043] cursor-pointer">
                <input
                  type="color"
                  value={currentTab.themeColor}
                  onChange={(e) =>
                    updateCurrentTab((tab) => ({ ...tab, themeColor: e.target.value }))
                  }
                  className="w-4 h-4 rounded-full bg-transparent border-0 p-0 cursor-pointer"
                />
                Custom
              </label>
            </div>
          </div>

          {/* 3. College Details */}
          <div className="rounded-2xl border border-[#dadce0] bg-white p-4 space-y-3.5 shadow-[0_1px_2px_rgba(60,64,67,0.06)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5f6368]">
                3. College Details
              </h2>
              {state.mode === 'one' && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3c4043] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={currentTab.showCollegeInOneMode}
                    onChange={(e) =>
                      updateCurrentTab((tab) => ({
                        ...tab,
                        showCollegeInOneMode: e.target.checked,
                      }))
                    }
                    className="rounded border-[#dadce0] accent-[#1a73e8]"
                  />
                  Show college badge
                </label>
              )}
            </div>

            {(state.mode !== 'one' || currentTab.showCollegeInOneMode) && (
              <>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3c4043]">College Name</span>
                  <input
                    type="text"
                    value={currentTab.collegeName}
                    onChange={(e) =>
                      updateCurrentTab((tab) => ({ ...tab, collegeName: e.target.value }))
                    }
                    placeholder="College name"
                    className="w-full rounded-xl border border-[#dadce0] bg-white px-3 py-2 text-sm text-[#202124] placeholder:text-[#80868b] focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/15 focus:outline-none"
                  />
                </label>

                <ImageUploader
                  label="College Logo"
                  imageUrl={currentTab.collegeLogoUrl}
                  fileName={currentTab.collegeLogoName}
                  onUpload={handleCollegeLogoUpload}
                  onClear={handleCollegeLogoClear}
                  compact
                />

                {currentTab.collegeLogoUrl && (
                  <div className="flex items-center justify-between text-xs text-[#5f6368] pt-0.5">
                    <span>Logo badge fit:</span>
                    <div className="inline-flex rounded-lg border border-[#dadce0] overflow-hidden bg-[#f8f9fa]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrentTab((tab) => ({ ...tab, logoFit: 'contain' }))
                        }
                        className={`px-2.5 py-1 font-medium cursor-pointer ${
                          currentTab.logoFit === 'contain'
                            ? 'bg-[#e8f0fe] text-[#1967d2]'
                            : 'text-[#5f6368] hover:bg-[#f1f3f4]'
                        }`}
                      >
                        Fit Inside
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrentTab((tab) => ({ ...tab, logoFit: 'cover' }))
                        }
                        className={`px-2.5 py-1 font-medium cursor-pointer ${
                          currentTab.logoFit === 'cover'
                            ? 'bg-[#e8f0fe] text-[#1967d2]'
                            : 'text-[#5f6368] hover:bg-[#f1f3f4]'
                        }`}
                      >
                        Fill Circle
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {state.mode === 'one' && !currentTab.showCollegeInOneMode && (
              <p className="text-xs text-[#5f6368]">
                Single-ambassador spotlight mode matches your Figma layout without a college pill.
                Enable &ldquo;Show college badge&rdquo; above if you want to include one.
              </p>
            )}
          </div>

          {/* 4. Ambassadors */}
          {currentTab.ambassadors.map((amb, idx) => (
            <div
              key={amb.id}
              className="rounded-2xl border border-[#dadce0] bg-white p-4 space-y-3.5 shadow-[0_1px_2px_rgba(60,64,67,0.06)]"
            >
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5f6368]">
                {state.mode === 'one' ? '4. Ambassador' : `4.${idx + 1} Ambassador ${idx + 1}`}
              </h2>

              <div className="grid grid-cols-1 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3c4043]">Full Name</span>
                  <input
                    type="text"
                    value={amb.name}
                    onChange={(e) => updateAmbassador(idx, { name: e.target.value })}
                    placeholder="Ambassador name"
                    className="w-full rounded-xl border border-[#dadce0] bg-white px-3 py-2 text-sm text-[#202124] placeholder:text-[#80868b] focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/15 focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3c4043]">
                    {state.mode === 'one'
                      ? 'Designation / Bio'
                      : 'Department / Year / Designation'}
                  </span>
                  <input
                    type="text"
                    value={amb.role}
                    onChange={(e) => updateAmbassador(idx, { role: e.target.value })}
                    placeholder={
                      state.mode === 'one' ? 'Designation / Bio' : 'Department / Role'
                    }
                    className="w-full rounded-xl border border-[#dadce0] bg-white px-3 py-2 text-sm text-[#202124] placeholder:text-[#80868b] focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/15 focus:outline-none"
                  />
                </label>
              </div>

              <ImageUploader
                label="Portrait Photo"
                imageUrl={amb.photoUrl}
                fileName={amb.photoName}
                onUpload={(file) => handleAmbassadorPhotoUpload(idx, file)}
                onClear={() => handleAmbassadorPhotoClear(idx)}
                framing={amb.framing}
                onFramingChange={(framing) => updateAmbassador(idx, { framing })}
              />
            </div>
          ))}

          {/* 5. Collapsible Event Footer Details */}
          <div className="rounded-2xl border border-[#dadce0] bg-white overflow-hidden shadow-[0_1px_2px_rgba(60,64,67,0.06)]">
            <button
              type="button"
              onClick={() => setFooterOpen((o) => !o)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5f6368] hover:bg-[#f8f9fa] cursor-pointer"
            >
              <span>5. Event Footer &amp; Quote (Optional)</span>
              {footerOpen ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>

            {footerOpen && (
              <div className="p-4 pt-2 space-y-3 border-t border-[#e8eaed]">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#5f6368]">Date</span>
                    <input
                      type="text"
                      value={state.dateText}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, dateText: e.target.value }))
                      }
                      placeholder="Event date"
                      className="w-full rounded-lg border border-[#dadce0] bg-[#f8f9fa] px-2.5 py-1.5 text-xs text-[#202124] focus:border-[#1a73e8] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#5f6368]">Time</span>
                    <input
                      type="text"
                      value={state.timeText}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, timeText: e.target.value }))
                      }
                      placeholder="Event time"
                      className="w-full rounded-lg border border-[#dadce0] bg-[#f8f9fa] px-2.5 py-1.5 text-xs text-[#202124] focus:border-[#1a73e8] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#5f6368]">Venue</span>
                    <input
                      type="text"
                      value={state.venueText}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, venueText: e.target.value }))
                      }
                      placeholder="Event venue"
                      className="w-full rounded-lg border border-[#dadce0] bg-[#f8f9fa] px-2.5 py-1.5 text-xs text-[#202124] focus:border-[#1a73e8] focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#5f6368]">Quote Line 1</span>
                    <input
                      type="text"
                      value={state.quoteLine1}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, quoteLine1: e.target.value }))
                      }
                      placeholder="Quote line 1"
                      className="w-full rounded-lg border border-[#dadce0] bg-[#f8f9fa] px-2.5 py-1.5 text-xs text-[#202124] focus:border-[#1a73e8] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#5f6368]">Quote Line 2</span>
                    <input
                      type="text"
                      value={state.quoteLine2}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, quoteLine2: e.target.value }))
                      }
                      placeholder="Quote line 2"
                      className="w-full rounded-lg border border-[#dadce0] bg-[#f8f9fa] px-2.5 py-1.5 text-xs text-[#202124] focus:border-[#1a73e8] focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Panel: Live 1080x1350 Preview */}
        <section className="lg:col-span-7 lg:sticky lg:top-22 flex flex-col items-center">
          <div className="w-full max-w-[600px] rounded-2xl border border-[#dadce0] bg-white p-3 sm:p-4 space-y-3 shadow-[0_2px_8px_rgba(60,64,67,0.08)]">
            <div className="flex items-center justify-between text-xs text-[#5f6368] px-1">
              <span className="font-medium">Live Preview (4:5 Social Media)</span>
              <span className="font-mono text-[#1967d2] bg-[#e8f0fe] px-2 py-0.5 rounded-md font-medium">
                {POSTER_WIDTH} × {POSTER_HEIGHT} px
              </span>
            </div>

            {loadError ? (
              <div className="aspect-[4/5] w-full rounded-xl bg-[#fce8e6] border border-[#f6aea9] flex items-center justify-center p-6 text-center text-sm text-[#c5221f]">
                {loadError}
              </div>
            ) : (
              <div className="p-2 sm:p-3 rounded-xl bg-[#f1f3f4] border border-[#e8eaed]">
                <div className="relative w-full aspect-[4/5] rounded-xl overflow-hidden bg-white shadow-[0_4px_20px_rgba(60,64,67,0.14)] border border-[#dadce0]">
                  <canvas
                    ref={canvasRef}
                    width={POSTER_WIDTH}
                    height={POSTER_HEIGHT}
                    className="w-full h-full block"
                  />
                  {!assets && (
                    <div className="absolute inset-0 bg-white/90 flex items-center justify-center text-sm text-[#5f6368]">
                      Loading Figma template assets...
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 px-1">
              <p className="text-xs text-[#5f6368] truncate">
                File:{' '}
                <span className="text-[#202124] font-mono">{buildExportFilename(state)}</span>
              </p>
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={!assets || isExporting}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-[#1a73e8] hover:bg-[#1765cc] disabled:opacity-50 text-white font-medium text-xs transition-all cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                Download 1080×1350 PNG
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
