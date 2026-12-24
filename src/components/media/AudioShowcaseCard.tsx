import { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MediaAsset } from '../../data/mediaManifest';
import {
  isAnyModalOpen,
  registerProximityCard,
  subscribeModalOpen,
} from '../../utils/proximityEngine';

export interface AudioShowcaseCardProps {
  asset: MediaAsset;
  compact?: boolean;
  suspended?: boolean;
  className?: string;
}

interface MediaAudioGraph {
  ctx: AudioContext;
  source: MediaElementAudioSourceNode;
  analyser: AnalyserNode;
}

/**
 * Module-scoped WeakMap guarantees each HTMLMediaElement is connected to a
 * MediaElementAudioSourceNode strictly ONCE — preventing StrictMode remount
 * InvalidStateError exceptions while allowing seamless audio graph reuse.
 */
const MEDIA_AUDIO_GRAPHS = new WeakMap<HTMLMediaElement, MediaAudioGraph>();

function getOrCreateAudioGraph(
  mediaEl: HTMLMediaElement,
): MediaAudioGraph | null {
  const existing = MEDIA_AUDIO_GRAPHS.get(mediaEl);
  if (existing) {
    return existing;
  }

  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioContextCtor) {
    return null;
  }

  try {
    const ctx = new AudioContextCtor();
    const source = ctx.createMediaElementSource(mediaEl);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.8;
    analyser.minDecibels = -85;
    analyser.maxDecibels = -12;

    source.connect(analyser);
    analyser.connect(ctx.destination);

    const graph: MediaAudioGraph = { ctx, source, analyser };
    MEDIA_AUDIO_GRAPHS.set(mediaEl, graph);
    return graph;
  } catch {
    return null;
  }
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const rounded = Math.floor(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AudioShowcaseCard({
  asset,
  compact = false,
  suspended = false,
  className = '',
}: AudioShowcaseCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const dbReadoutRef = useRef<HTMLSpanElement | null>(null);
  const isPlayingRef = useRef(false);
  const suspendedRef = useRef(suspended);
  const syncLoopRef = useRef<(() => void) | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [modalOpen, setModalOpen] = useState(() => isAnyModalOpen());
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(asset.durationSec ?? 0);
  const [volume, setVolume] = useState(0.88);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const effectivelySuspended = suspended || modalOpen;

  useEffect(() => {
    setModalOpen(isAnyModalOpen());
    return subscribeModalOpen(setModalOpen);
  }, []);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    suspendedRef.current = effectivelySuspended;
    syncLoopRef.current?.();
  }, [isPlaying, effectivelySuspended]);

  useEffect(() => {
    return registerProximityCard(cardRef.current);
  }, []);

  // Sync volume & mute state directly to the video element
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume;
    video.muted = isMuted;
  }, [volume, isMuted]);

  // Track fullscreen transitions cleanly
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Pause video automatically when scrolled offscreen + cleanly release AudioContext & decoder on true unmount
  useEffect(() => {
    const card = cardRef.current;
    const video = videoRef.current;

    const releaseMediaOnUnmount = () => {
      if (video && !video.paused) {
        video.pause();
      }
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
      // StrictMode-safe: only close AudioContext and flush video decoder when the <video>
      // element is truly detached from the DOM (never during React 19 StrictMode simulated cleanup)
      if (video) {
        queueMicrotask(() => {
          if (!video.isConnected) {
            const activeCtx = audioCtxRef.current;
            if (activeCtx && activeCtx.state !== 'closed') {
              activeCtx.close().catch(() => {});
            }
            audioCtxRef.current = null;
            analyserRef.current = null;
            MEDIA_AUDIO_GRAPHS.delete(video);
            video.preload = 'none';
            video.removeAttribute('src');
            video.load();
          }
        });
      }
    };

    if (!card || !video || typeof IntersectionObserver === 'undefined') {
      return releaseMediaOnUnmount;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (!visible && !video.paused && !document.fullscreenElement) {
          video.pause();
          setIsPlaying(false);
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(card);
    return () => {
      observer.disconnect();
      releaseMediaOnUnmount();
    };
  }, []);

  // Compact high-DPI real-time emerald vertical audio bar waveform canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = canvasWrapRef.current;
    if (!canvas || !wrap) return;

    const ctx2d = canvas.getContext('2d', { alpha: false });
    if (!ctx2d) return;

    const reducedMotionQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    );

    let width = 320;
    let height = 96;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    resizeCanvas();

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(wrap);

    const barCount = compact ? 36 : 40;
    const smoothBars = new Float32Array(barCount);
    let freqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(
      new ArrayBuffer(256),
    );
    let timeBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(
      new ArrayBuffer(512),
    );

    let rafId = 0;
    let lastDbUpdate = 0;
    let lastDbText = dbReadoutRef.current?.textContent ?? '';
    let isVisible = true;

    const shouldAnimate = () => {
      const playing = isPlayingRef.current;
      if (playing) return true;
      if (suspendedRef.current) return false;
      if (reducedMotionQuery.matches) return false;
      return isVisible;
    };

    const drawFrame = (nowMs: number) => {
      rafId = 0;
      const playing = isPlayingRef.current;
      const analyser = analyserRef.current;
      const reducedMotion = reducedMotionQuery.matches;

      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.globalAlpha = 1;

      // Pure OLED black opaque waveform canvas backdrop (no redundant clearRect)
      ctx2d.fillStyle = '#000000';
      ctx2d.fillRect(0, 0, width, height);

      const centerY = height / 2;

      // Subtle center reference hairline
      ctx2d.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx2d.lineWidth = 1;
      ctx2d.beginPath();
      ctx2d.moveTo(0, Math.round(centerY) + 0.5);
      ctx2d.lineTo(width, Math.round(centerY) + 0.5);
      ctx2d.stroke();

      let rmsEnergy = 0;

      if (playing && analyser) {
        if (freqBuffer.length !== analyser.frequencyBinCount) {
          freqBuffer = new Uint8Array(
            new ArrayBuffer(analyser.frequencyBinCount),
          );
        }
        if (timeBuffer.length !== analyser.fftSize) {
          timeBuffer = new Uint8Array(new ArrayBuffer(analyser.fftSize));
        }
        analyser.getByteFrequencyData(freqBuffer);
        analyser.getByteTimeDomainData(timeBuffer);

        let sumSq = 0;
        for (let i = 0; i < timeBuffer.length; i += 1) {
          const norm = (timeBuffer[i] - 128) / 128;
          sumSq += norm * norm;
        }
        rmsEnergy = Math.sqrt(sumSq / timeBuffer.length);
      }

      const padX = 12;
      const usableWidth = Math.max(40, width - padX * 2);
      const slot = usableWidth / barCount;
      const barWidth = Math.max(2, Math.min(4.5, slot - 3));
      const maxBarHeight = Math.max(16, height - 20);

      // Emerald (#22C55E) vertical waveform bars: set fillStyle once and modulate globalAlpha (0 string allocs/frame)
      ctx2d.fillStyle = '#22C55E';

      for (let i = 0; i < barCount; i += 1) {
        let target = 0.08;

        if (playing && analyser) {
          const fracStart = Math.pow(i / barCount, 1.45);
          const fracEnd = Math.pow((i + 1) / barCount, 1.45);
          const maxBin = Math.min(freqBuffer.length - 1, 140);
          const binStart = Math.max(1, Math.floor(fracStart * maxBin));
          const binEnd = Math.max(binStart + 1, Math.floor(fracEnd * maxBin));

          let peak = 0;
          for (let k = binStart; k < binEnd && k < freqBuffer.length; k += 1) {
            if (freqBuffer[k] > peak) peak = freqBuffer[k];
          }
          target = Math.max(0.08, peak / 255);
        } else {
          const envelope = Math.sin(((i + 0.5) / barCount) * Math.PI);
          const idleRipple = reducedMotion
            ? 0.14
            : 0.11 +
              0.08 * Math.sin(nowMs * 0.002 + i * 0.42) +
              0.04 * Math.cos(nowMs * 0.0014 - i * 0.25);
          target = Math.max(0.06, idleRipple * (0.45 + 0.55 * envelope));
        }

        smoothBars[i] += (target - smoothBars[i]) * (playing ? 0.34 : 0.14);

        const barH = Math.max(3, smoothBars[i] * maxBarHeight);
        const x = padX + i * slot + (slot - barWidth) / 2;
        const y = centerY - barH / 2;

        ctx2d.globalAlpha = playing
          ? 0.45 + smoothBars[i] * 0.55
          : 0.28 + smoothBars[i] * 0.25;
        ctx2d.beginPath();
        ctx2d.roundRect(x, y, barWidth, barH, 1.5);
        ctx2d.fill();
      }

      ctx2d.globalAlpha = 1;

      if (dbReadoutRef.current && nowMs - lastDbUpdate > 120) {
        lastDbUpdate = nowMs;
        let nextDbText = 'STANDBY';
        if (playing && rmsEnergy > 0.0005) {
          const dbfs = Math.max(-60, Math.min(0, 20 * Math.log10(rmsEnergy)));
          nextDbText = `${dbfs.toFixed(1)} dBFS`;
        } else if (playing) {
          nextDbText = '-60.0 dBFS';
        }
        // Only mutate DOM textContent when the string actually changes (prevents idle 6-8/s layout thrash)
        if (nextDbText !== lastDbText) {
          lastDbText = nextDbText;
          dbReadoutRef.current.textContent = nextDbText;
        }
      }

      if (shouldAnimate()) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const syncLoop = () => {
      if (shouldAnimate()) {
        if (!rafId) {
          rafId = window.requestAnimationFrame(drawFrame);
        }
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    syncLoopRef.current = syncLoop;

    const visibilityObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
              syncLoop();
            },
            { rootMargin: '80px' },
          )
        : null;

    if (visibilityObserver && cardRef.current) {
      visibilityObserver.observe(cardRef.current);
    }

    // Always paint at least one initial frame (even under reducedMotion or suspended)
    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      syncLoopRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      visibilityObserver?.disconnect();
      resizeObserver.disconnect();
    };
  }, [compact]);

  const handleTogglePlay = async () => {
    const video = videoRef.current;
    if (!video) return;

    if (!video.paused) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    const graph = getOrCreateAudioGraph(video);
    if (graph) {
      audioCtxRef.current = graph.ctx;
      analyserRef.current = graph.analyser;
      if (graph.ctx.state === 'suspended') {
        try {
          await graph.ctx.resume();
        } catch {
          // Continue playback if AudioContext resume is restricted
        }
      }
    }

    try {
      await video.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const handleSeek = (nextTime: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  const handleVolumeChange = (nextVolume: number) => {
    setVolume(nextVolume);
    if (nextVolume > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const handleToggleFullscreen = async () => {
    const video = videoRef.current;
    const container = cardRef.current;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (video && typeof video.requestFullscreen === 'function') {
        await video.requestFullscreen();
      } else if (
        container &&
        typeof container.requestFullscreen === 'function'
      ) {
        await container.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial gracefully
    }
  };

  const progressPercent =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  if (compact) {
    return (
      <section
        ref={cardRef}
        aria-label={asset.title}
        className={`hw-proximity-card overflow-hidden rounded-2xl border border-white/[0.09] bg-[#09090B] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${className}`}
      >
        <div className="flex flex-col lg:h-[144px] lg:flex-row lg:items-stretch">
          {/* Left: Compact cinema preview */}
          <div className="relative shrink-0 bg-black lg:h-full lg:w-[236px]">
            <div className="relative aspect-video w-full overflow-hidden bg-black lg:aspect-auto lg:h-full">
              <video
                ref={videoRef}
                src={asset.src}
                poster={asset.poster}
                playsInline
                preload="metadata"
                onClick={handleTogglePlay}
                onLoadedMetadata={(event) => {
                  const dur = event.currentTarget.duration;
                  if (Number.isFinite(dur) && dur > 0) setDuration(dur);
                }}
                onTimeUpdate={(event) =>
                  setCurrentTime(event.currentTarget.currentTime)
                }
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                className="absolute inset-0 h-full w-full cursor-pointer object-cover"
              />

              {!isPlaying ? (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label="Play live radio reception showcase with audio"
                  className="group absolute inset-0 flex items-center justify-center bg-black/45 transition-colors duration-200 hover:bg-black/25"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.16] bg-black/80 text-[#FAFAFA] backdrop-blur-md transition-transform duration-200 group-hover:scale-105">
                    <Play
                      className="ml-0.5 h-4 w-4 fill-current text-[#22C55E]"
                      strokeWidth={1.75}
                    />
                  </span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={
                  isFullscreen ? 'Exit fullscreen' : 'Fullscreen playback'
                }
                className="absolute right-2 top-2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/[0.14] bg-black/80 text-[#A1A1AA] backdrop-blur-sm transition-colors hover:border-white/25 hover:text-[#FAFAFA]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          {/* Center: Compact Emerald Waveform Bar */}
          <div className="flex min-w-0 flex-1 flex-col border-y border-white/[0.08] bg-black lg:border-x lg:border-y-0">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3.5 py-1.5 font-mono text-xs text-zinc-500 tabular-nums">
              <span className="inline-flex items-center gap-2 text-[#A1A1AA]">
                <span
                  className="h-2 w-2 rounded-full bg-[#22C55E]"
                  aria-hidden="true"
                />
                <span>LIVE RECEPTION AUDIO</span>
              </span>
              <span ref={dbReadoutRef} className="text-[#A1A1AA]">
                STANDBY
              </span>
            </div>

            <div ref={canvasWrapRef} className="relative h-24 w-full flex-1">
              <canvas
                ref={canvasRef}
                aria-label="Real-time audio waveform visualizer"
                className="block h-full w-full"
              />
            </div>
          </div>

          {/* Right: Scrub & Crisp Transport Controls */}
          <div className="flex shrink-0 flex-col justify-between gap-2.5 bg-[#09090B] px-4 py-3 lg:w-[320px]">
            <div className="flex items-center justify-between font-mono text-xs text-zinc-500 tabular-nums">
              <span className="text-[#FAFAFA]">{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>

            <div className="relative flex h-5 items-center">
              <div className="h-1 w-full overflow-hidden rounded-sm bg-white/[0.1]">
                <div
                  className="h-full rounded-sm bg-[#22C55E] transition-[width] duration-75"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.05}
                value={Math.min(currentTime, duration || 100)}
                onChange={(event) => handleSeek(Number(event.target.value))}
                aria-label="Seek playback position"
                className="bench-slider absolute inset-0 h-full w-full"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="hw-switch-audio inline-flex cursor-pointer items-center gap-2 px-3.5 py-1.5 font-mono text-xs font-medium uppercase tracking-[0.1em]"
              >
                {isPlaying ? (
                  <>
                    <Pause
                      className="h-3.5 w-3.5 fill-current text-[#4ADE80]"
                      strokeWidth={2}
                    />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play
                      className="h-3.5 w-3.5 fill-current text-[#4ADE80]"
                      strokeWidth={2}
                    />
                    <span>Play</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                  className="hw-switch inline-flex h-8 w-8 cursor-pointer items-center justify-center text-[#E4E4E7]"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                </button>

                <div className="relative flex w-16 items-center">
                  <div className="h-1 w-full overflow-hidden rounded-sm bg-white/[0.12]">
                    <div
                      className="h-full rounded-sm bg-[#FAFAFA]"
                      style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : volume}
                    onChange={(event) =>
                      handleVolumeChange(Number(event.target.value))
                    }
                    aria-label="Audio output volume"
                    className="bench-slider absolute inset-0 h-full w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={cardRef}
      aria-label={asset.title}
      className={`hw-proximity-card overflow-hidden rounded-2xl border border-white/[0.09] bg-[#09090B] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${className}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left (66.7% width): Commanding Cinema 16:9 Dark-Room Video Player */}
        <div className="relative bg-black lg:col-span-8">
          <div className="relative aspect-video w-full overflow-hidden bg-black">
            <video
              ref={videoRef}
              src={asset.src}
              poster={asset.poster}
              playsInline
              preload="metadata"
              onClick={handleTogglePlay}
              onLoadedMetadata={(event) => {
                const dur = event.currentTarget.duration;
                if (Number.isFinite(dur) && dur > 0) {
                  setDuration(dur);
                }
              }}
              onTimeUpdate={(event) => {
                setCurrentTime(event.currentTarget.currentTime);
              }}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              className="h-full w-full cursor-pointer object-cover"
            />

            {/* Subtle play button overlay when paused */}
            {!isPlaying ? (
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label="Play live AM reception showcase with audio"
                className="group absolute inset-0 flex items-center justify-center bg-black/35 transition-colors duration-300 hover:bg-black/20"
              >
                <span className="inline-flex items-center gap-2.5 rounded-lg border border-white/[0.16] bg-black/80 px-4 py-2.5 text-sm font-medium text-[#FAFAFA] backdrop-blur-md transition-transform duration-200 group-hover:scale-[1.03]">
                  <Play
                    className="h-4 w-4 fill-current text-[#22C55E]"
                    strokeWidth={2}
                  />
                  <span>Play Reception Audio</span>
                </span>
              </button>
            ) : null}

            {/* Crisp rounded-lg fullscreen button in top-right */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={
                isFullscreen ? 'Exit fullscreen' : 'Expand video to fullscreen'
              }
              className="absolute right-3.5 top-3.5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/[0.14] bg-black/75 text-[#E4E4E7] backdrop-blur-md transition-colors hover:border-white/25 hover:bg-[#16161A] hover:text-[#FAFAFA]"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Right (33.3% width): Monochrome Audio Telemetry & Controls Column */}
        <div className="flex flex-col justify-between gap-6 border-t border-white/[0.08] bg-[#09090B] p-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:p-7">
          {/* Top: Emerald dot + Mono Label + Display Heading + 1-line note */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.06em] text-zinc-400">
                <span
                  className="h-2 w-2 rounded-full bg-[#22C55E]"
                  style={{
                    boxShadow: isPlaying
                      ? '0 0 8px rgba(34, 197, 94, 0.85)'
                      : undefined,
                  }}
                  aria-hidden="true"
                />
                <span>LIVE RECEPTION AUDIO</span>
              </div>

              <span
                ref={dbReadoutRef}
                className="font-mono text-xs text-zinc-500 tabular-nums"
              >
                STANDBY
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-xl font-semibold leading-tight tracking-[-0.025em] text-[#FAFAFA] lg:text-2xl">
                Live AM Reception · 4-LED Meter
              </h3>
              <p className="text-base leading-relaxed text-[#A1A1AA]">
                Unified 9 V receiver driving an 8 Ω speaker while D6–D9 track
                medium-wave carrier strength in real time.
              </p>
            </div>
          </div>

          {/* Middle: Compact real-time Web Audio API emerald vertical bar waveform */}
          <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-black">
            <div ref={canvasWrapRef} className="relative h-24 w-full">
              <canvas
                ref={canvasRef}
                aria-label="Real-time Web Audio waveform bars"
                className="block h-full w-full"
              />
            </div>
          </div>

          {/* Bottom: Scrub timeline + Solid crisp white Play/Pause + Volume */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="relative flex h-5 items-center">
                <div className="h-1 w-full overflow-hidden rounded-sm bg-white/[0.12]">
                  <div
                    className="h-full rounded-sm bg-[#22C55E] transition-[width] duration-75"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.05}
                  value={Math.min(currentTime, duration || 100)}
                  onChange={(event) => handleSeek(Number(event.target.value))}
                  aria-label="Seek playback position"
                  className="bench-slider absolute inset-0 h-full w-full"
                />
              </div>

              <div className="flex items-center justify-between font-mono text-xs text-zinc-500 tabular-nums">
                <span className="text-[#FAFAFA]">{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="hw-switch-audio inline-flex cursor-pointer items-center gap-2 px-4 py-2 font-mono text-xs font-medium uppercase tracking-[0.11em]"
              >
                {isPlaying ? (
                  <>
                    <Pause
                      className="h-3.5 w-3.5 fill-current text-[#4ADE80]"
                      strokeWidth={2}
                    />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play
                      className="h-3.5 w-3.5 fill-current text-[#4ADE80]"
                      strokeWidth={2}
                    />
                    <span>Play Audio</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                  className="hw-switch inline-flex h-9 w-9 cursor-pointer items-center justify-center text-[#E4E4E7]"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Volume2 className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>

                <div className="relative flex w-20 items-center">
                  <div className="h-1 w-full overflow-hidden rounded-sm bg-white/[0.12]">
                    <div
                      className="h-full rounded-sm bg-[#FAFAFA]"
                      style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : volume}
                    onChange={(event) =>
                      handleVolumeChange(Number(event.target.value))
                    }
                    aria-label="Audio output volume"
                    className="bench-slider absolute inset-0 h-full w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AudioShowcaseCard;
