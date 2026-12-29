"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { AuthUser } from "@/lib/auth-context";

/* ------------------------------------------------------------------ Constants */

const STORAGE_KEY = "expenza_splash_shown";
const EASE_CLAY = [0.22, 1, 0.36, 1] as const;
const EASE_SPIN = [0.65, 0, 0.35, 1] as const;

const INDIGO_BG = "var(--clay-splash-gradient)";
const LAVENDER_BG = "var(--clay-bg)";
const CLAY_BALL_SHADOW = "var(--shadow-clay-ball)";

/* Four clay balls matching the mockup corners, entering diagonally one by one. */
const BALLS = [
  {
    color: "var(--clay-peach)",
    size: "clamp(132px, 19vmin, 168px)",
    pos: { left: "clamp(-58px, -4vw, -36px)", top: "clamp(48px, 8vh, 84px)" },
    from: { x: -90, y: -90 },
    delay: 0.05,
  },
  {
    color: "var(--clay-mint)",
    size: "clamp(96px, 13.5vmin, 122px)",
    pos: { right: "clamp(-34px, -2vw, -18px)", top: "clamp(120px, 17vh, 175px)" },
    from: { x: 90, y: -90 },
    delay: 0.2,
  },
  {
    color: "var(--clay-sun)",
    size: "clamp(74px, 10.5vmin, 94px)",
    pos: { left: "clamp(28px, 10vw, 110px)", bottom: "clamp(120px, 16vh, 175px)" },
    from: { x: -90, y: 90 },
    delay: 0.35,
  },
  {
    color: "var(--clay-pink)",
    size: "clamp(150px, 22vmin, 192px)",
    pos: { right: "clamp(-58px, -4vw, -36px)", bottom: "clamp(44px, 6.5vh, 76px)" },
    from: { x: 90, y: 90 },
    delay: 0.5,
  },
] as const;

const DISC_SIZE = "clamp(156px, 22vmin, 192px)";

/* ------------------------------------------------------------------ ClayBall */

interface ClayBallProps {
  color: string;
  size: string;
  pos: React.CSSProperties;
  from: { x: number; y: number };
  delay: number;
  floating: boolean;
  exiting: boolean;
}

function ClayBall({ color, size, pos, from, delay, floating, exiting }: ClayBallProps) {
  return (
    <motion.div
      className="pointer-events-none absolute rounded-full shrink-0"
      style={{
        width: size,
        height: size,
        ...pos,
        backgroundColor: color,
        boxShadow: CLAY_BALL_SHADOW,
      }}
      initial={{ x: from.x, y: from.y, scale: 0.35, opacity: 0 }}
      animate={{
        x: exiting ? from.x * 0.5 : 0,
        y: exiting ? from.y * 0.5 : floating ? [0, -7, 0] : 0,
        scale: exiting ? 0.65 : 1,
        opacity: exiting ? 0 : 1,
      }}
      transition={{
        x: { delay: exiting ? 0 : delay, duration: exiting ? 0.4 : 0.72, ease: EASE_CLAY },
        y: floating && !exiting
          ? { duration: 3.6, repeat: Infinity, repeatType: "reverse", ease: "easeInOut", delay: 0.4 + delay }
          : { delay: exiting ? 0 : delay, duration: exiting ? 0.4 : 0.72, ease: EASE_CLAY },
        scale: { delay: exiting ? 0 : delay, duration: exiting ? 0.4 : 0.72, ease: EASE_CLAY },
        opacity: { delay: exiting ? 0 : delay, duration: exiting ? 0.35 : 0.55, ease: EASE_CLAY },
      }}
    />
  );
}

/* ------------------------------------------------------------------ Pinwheel blade */

const BLADE_PATH =
  "M44.7 239.7 L45.3 243.2 L49.0 250.2 L54.0 258.8 L61.1 269.4 L66.9 276.9 L73.0 284.0 L79.4 290.7 L86.1 296.8 L92.9 302.5 L100.0 307.7 L107.2 312.3 L114.5 316.5 L122.0 320.1 L129.5 323.2 L137.1 325.7 L144.9 327.8 L152.5 329.3 L160.0 330.2 L167.4 330.7 L176.9 330.4 L184.0 329.7 L191.1 328.4 L199.8 325.9 L206.3 323.4 L214.1 319.6 L219.6 316.1 L225.1 312.0 L229.9 307.6 L235.4 301.3 L239.2 295.9 L242.6 289.8 L244.6 284.8 L244.6 281.3 L243.3 278.1 L241.3 275.9 L238.2 274.3 L234.7 274.0 L226.8 275.6 L220.8 276.3 L212.8 276.4 L207.2 276.0 L199.5 274.9 L194.1 273.6 L186.6 271.2 L179.3 268.1 L168.1 261.7 L157.5 253.6 L148.0 244.1 L139.7 233.3 L132.5 221.3 L126.7 208.3 L123.0 197.0 L119.8 182.6 L118.6 173.6 L117.9 164.4 L117.8 155.1 L118.3 145.7 L120.3 129.6 L122.3 120.1 L124.7 111.0 L124.9 108.7 L124.3 105.8 L122.8 103.3 L120.6 101.4 L117.8 100.3 L114.3 100.2 L110.6 101.8 L102.5 109.8 L95.4 117.6 L87.2 127.7 L79.8 138.2 L74.1 147.1 L67.8 158.3 L63.2 167.8 L59.1 177.3 L55.5 187.1 L52.4 197.0 L49.7 207.1 L47.6 217.2 L45.9 227.5 L44.7 239.7 Z";

interface PinwheelBladeProps {
  index: number;
  exiting: boolean;
}

function PinwheelBlade({ index, exiting }: PinwheelBladeProps) {
  const rotateDeg = (index * 360) / 6;
  return (
    <motion.div
      className="absolute inset-0"
      initial={{ opacity: 0, scale: 0.4, rotate: -30 }}
      animate={{
        opacity: exiting ? 0 : 1,
        scale: exiting ? 0.6 : 1,
        rotate: exiting ? 45 : 0,
      }}
      transition={{
        delay: exiting ? 0 : 0.78 + index * 0.045,
        duration: exiting ? 0.35 : 0.5,
        ease: EASE_CLAY,
      }}
    >
      <svg viewBox="0 0 512 512" className="h-full w-full" aria-hidden="true">
        <path
          d={BLADE_PATH}
          fill="var(--clay-primary)"
          transform={`rotate(${rotateDeg} 256 256)`}
        />
      </svg>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ Loader dots */

interface LoaderDotProps {
  index: number;
  active: boolean;
}

function LoaderDot({ index, active }: LoaderDotProps) {
  const dotColors = ["var(--clay-white)", "var(--clay-lavender)", "var(--clay-lavender)"];
  return (
    <motion.div
      className="rounded-full shrink-0"
      style={{
        width: "clamp(11px, 1.4vmin, 14px)",
        height: "clamp(11px, 1.4vmin, 14px)",
        backgroundColor: dotColors[index],
        boxShadow: CLAY_BALL_SHADOW,
      }}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{
        opacity: 1,
        scale: active ? [1, 1.3, 1] : 1,
      }}
      transition={{
        opacity: { delay: 1.1 + index * 0.08, duration: 0.35 },
        scale: active
          ? { duration: 0.9, repeat: Infinity, ease: "easeInOut", delay: index * 0.14, repeatType: "reverse" }
          : { duration: 0.3 },
      }}
    />
  );
}

/* ------------------------------------------------------------------ Brand mark (shared layoutId with Login) */

function BrandMark({ size, exiting, reduced }: { size: string; exiting: boolean; reduced?: boolean }) {
  return (
    <motion.div
      layoutId="brand-logo"
      className="relative flex items-center justify-center shrink-0"
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        backgroundColor: "var(--clay-logo-disc)",
        boxShadow: "var(--shadow-splash-mark)",
      }}
      initial={reduced ? { scale: 1, opacity: 1 } : { scale: 0.45, opacity: 0 }}
      animate={{
        scale: exiting ? 0.6 : 1,
        opacity: exiting ? 0 : 1,
        y: exiting ? -12 : 0,
      }}
      transition={{
        delay: reduced || exiting ? 0 : 0.65,
        duration: exiting ? 0.4 : 0.6,
        ease: EASE_CLAY,
      }}
    >
      <motion.div
        className="relative h-[68%] w-[68%]"
        style={{ willChange: "transform" }}
        initial={reduced ? { rotate: 0, scale: 1 } : { rotate: -360, scale: 0.6 }}
        animate={{
          rotate: exiting ? 180 : 0,
          scale: exiting ? 0.5 : 1,
        }}
        transition={{
          rotate: { delay: reduced || exiting ? 0 : 0.65, duration: exiting ? 0.4 : 0.85, ease: EASE_SPIN },
          scale: { delay: reduced || exiting ? 0 : 0.65, duration: 0.55, ease: EASE_CLAY },
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <PinwheelBlade key={i} index={i} exiting={exiting} />
        ))}
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ Wordmark & Tagline */

function Wordmark({ exiting, reduced }: { exiting: boolean; reduced?: boolean }) {
  return (
    <motion.h1
      layoutId="brand-word"
      className="text-center"
      style={{
        fontFamily: "var(--font-fredoka), system-ui, -apple-system, sans-serif",
        fontSize: "clamp(34px, 5vw, 44px)",
        fontWeight: 600,
        letterSpacing: "8px",
        lineHeight: 1.1,
        whiteSpace: "nowrap",
        textTransform: "uppercase",
        color: exiting ? "var(--clay-primary)" : "var(--clay-white)",
        textShadow: exiting ? "none" : "var(--shadow-splash-wordmark)",
      }}
      initial={reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
      animate={{
        opacity: exiting ? 0 : 1,
        y: exiting ? -10 : 0,
      }}
      transition={{
        delay: reduced || exiting ? 0 : 0.95,
        duration: exiting ? 0.35 : 0.5,
        ease: EASE_CLAY,
      }}
    >
      EXPENZA
    </motion.h1>
  );
}

function Tagline({ exiting, reduced }: { exiting: boolean; reduced?: boolean }) {
  return (
    <motion.p
      className="text-center"
      style={{
        fontFamily: "var(--font-nunito), system-ui, -apple-system, sans-serif",
        fontSize: "clamp(10px, 1.3vmin, 13px)",
        fontWeight: 700,
        letterSpacing: "4px",
        textTransform: "uppercase",
        color: exiting ? "var(--clay-primary)" : "var(--clay-white)",
      }}
      initial={reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
      animate={{
        opacity: exiting ? 0 : 1,
        y: exiting ? -6 : 0,
      }}
      transition={{
        delay: reduced || exiting ? 0 : 1.08,
        duration: exiting ? 0.3 : 0.45,
        ease: EASE_CLAY,
      }}
    >
      TRACK · MANAGE · GROW
    </motion.p>
  );
}

/* ------------------------------------------------------------------ SplashScreen */

interface SplashScreenProps {
  authResolved: boolean;
  user: AuthUser | null;
  onComplete: (user: AuthUser | null) => void;
}

export function ExpenzaSplashScreen({
  authResolved,
  user,
  onComplete,
}: SplashScreenProps) {
  const [phase, setPhase] = useState<"intro" | "hold" | "handover" | "done">("intro");
  const [mode, setMode] = useState<"full" | "reduced">("full");
  const [skipRequested, setSkipRequested] = useState(false);
  const startTime = useRef(0);
  const mounted = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    mounted.current = true;
    startTime.current = Date.now();
    onCompleteRef.current = onComplete;
    return () => {
      mounted.current = false;
    };
  }, [onComplete]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setMode(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduced" : "full"
    );
  }, []);

  /* Skip tap after 1000ms */
  const handleTap = useCallback(() => {
    if (skipRequested) return;
    if (Date.now() - startTime.current > 1000 && mounted.current) {
      setSkipRequested(true);
      setPhase("handover");
    }
  }, [skipRequested]);

  /* intro -> hold: after diagonal balls, logo disc, and text finish entering (~1400ms) */
  useEffect(() => {
    if (phase !== "intro") return;
    const t = setTimeout(() => {
      if (mounted.current) setPhase("hold");
    }, 1400);
    return () => clearTimeout(t);
  }, [phase]);

  /* hold -> handover: at max(3200ms, authResolved), never after 5000ms */
  useEffect(() => {
    if (phase !== "hold" || skipRequested) return;

    const startHandover = () => {
      if (mounted.current) setPhase("handover");
    };

    if (mode === "reduced") {
      const t = setTimeout(startHandover, 600);
      return () => clearTimeout(t);
    }

    if (!authResolved) {
      const maxDelay = Math.max(0, 5000 - (Date.now() - startTime.current));
      const failSafe = setTimeout(startHandover, maxDelay);
      return () => clearTimeout(failSafe);
    }

    const elapsed = Date.now() - startTime.current;
    const delay = Math.max(0, Math.min(3200 - elapsed, 5000 - elapsed));
    const t = setTimeout(startHandover, delay);
    return () => clearTimeout(t);
  }, [phase, authResolved, mode, skipRequested]);

  /* handover -> done: after hand-over animation completes (600ms), plus fail-safe */
  useEffect(() => {
    if (phase !== "handover") return;

    const t = setTimeout(() => {
      if (mounted.current) setPhase("done");
    }, 600);

    const failSafe = setTimeout(() => {
      if (mounted.current) setPhase("done");
    }, Math.max(0, 5000 - (Date.now() - startTime.current)));

    return () => {
      clearTimeout(t);
      clearTimeout(failSafe);
    };
  }, [phase]);

  /* done -> invoke onComplete, write sessionStorage flag */
  useEffect(() => {
    if (phase !== "done") return;
    try {
      sessionStorage.setItem(STORAGE_KEY, "true");
    } catch {
      // Ignore quota/private-mode failures
    }
    onCompleteRef.current(user);
  }, [phase, user]);

  /* Once-per-session: if already shown, complete immediately */
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === "true" && mounted.current) {
        setPhase("done");
      }
    } catch {
      // Play normally
    }
  }, []);

  if (phase === "done") return null;

  const isReduced = mode === "reduced";
  const exiting = phase === "handover";

  return (
    <AnimatePresence>
      <motion.div
        key="splash"
        className="fixed inset-0 z-[9999] flex select-none items-center justify-center overflow-hidden"
        style={{
          background: exiting ? LAVENDER_BG : INDIGO_BG,
          transition: "background-color 500ms ease",
        }}
        initial={{ opacity: 1 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: isReduced ? 0.2 : 0.45, ease: "easeOut" } }}
        onClick={handleTap}
        onPointerDown={handleTap}
      >
        {/* Four diagonal clay balls */}
        {!isReduced &&
          BALLS.map((ball, i) => (
            <ClayBall
              key={i}
              color={ball.color}
              size={ball.size}
              pos={ball.pos}
              from={ball.from}
              delay={ball.delay}
              floating={phase === "hold"}
              exiting={exiting}
            />
          ))}

        {/* Centered logo disc + wordmark + tagline */}
        <div className="relative z-10 flex flex-col items-center justify-center px-6 -mt-8">
          <BrandMark size={DISC_SIZE} exiting={exiting} reduced={isReduced} />
          <div className="mt-7 flex flex-col items-center gap-2.5">
            <Wordmark exiting={exiting} reduced={isReduced} />
            <Tagline exiting={exiting} reduced={isReduced} />
          </div>
        </div>

        {/* Loader dots */}
        {!isReduced && !exiting && (
          <div
            className="absolute left-1/2 -translate-x-1/2 flex gap-3"
            style={{ bottom: "clamp(48px, 7vh, 76px)" }}
          >
            <LoaderDot index={0} active={phase === "hold"} />
            <LoaderDot index={1} active={phase === "hold"} />
            <LoaderDot index={2} active={phase === "hold"} />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

export const ExpencirSplashScreen = ExpenzaSplashScreen;
