"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import ImageOrPlaceholder from "@/components/services/ImageOrPlaceholder";
import { featuredVideoPoster } from "@/data/images";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const mp4Source = "/videos/ayurveda-home-preview.mp4";
const webmSource = "/videos/ayurveda-home-preview.webm";

function subscribeToReducedMotion(callback: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(reducedMotionQuery).matches;
}

export default function FeaturedVideo() {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [hasFrame, setHasFrame] = useState(false);
  const [source, setSource] = useState(mp4Source);
  const reduceMotion = useSyncExternalStore(subscribeToReducedMotion, getReducedMotionSnapshot, () => false);

  const tryPlay = useCallback(() => {
    if (window.matchMedia(reducedMotionQuery).matches) return;
    const player = video.current;
    if (!player) return;
    player.muted = true;
    void player.play().catch(() => {});
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const player = video.current;
    const target = frame.current;
    if (!player || !target) return;

    player.muted = true;
    const playWhenVisible = () => {
      if (document.visibilityState === "visible") tryPlay();
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) tryPlay();
    });

    player.addEventListener("loadeddata", tryPlay);
    document.addEventListener("visibilitychange", playWhenVisible);
    observer.observe(target);
    tryPlay();

    return () => {
      player.removeEventListener("loadeddata", tryPlay);
      document.removeEventListener("visibilitychange", playWhenVisible);
      observer.disconnect();
    };
  }, [reduceMotion, source, tryPlay]);

  return (
    <div
      ref={frame}
      className="relative mx-auto aspect-[4/5] w-full overflow-hidden rounded-lg bg-primary  lg:max-w-[calc((100svh-9rem)*0.8)]"
    >
      <div className="absolute inset-0">
        <ImageOrPlaceholder
          src={featuredVideoPoster}
          alt=""
          sizes="(min-width: 1024px) min(calc(42vw - 4rem), calc((100svh - 9rem) * 0.8)), 100vw"
          className="h-full w-full"
        />
      </div>
      {reduceMotion ? null : (
        <video
          ref={video}
          src={source}
          poster="/images/hero-massage.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setHasFrame(true)}
          onPause={() => setHasFrame(false)}
          onError={() => {
            setHasFrame(false);
            if (source === mp4Source) setSource(webmSource);
          }}
          className={`absolute inset-0 h-full w-full object-cover motion-reduce:hidden ${hasFrame ? "" : "opacity-0"}`}
        />
      )}
    </div>
  );
}
