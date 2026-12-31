'use client';

import { useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ProviderType } from '@/lib/types';
import { ProviderLogo } from './ProviderLogos';

interface Onboarding3DSceneProps {
  step: number;
  selectedProvider?: ProviderType | null;
  isSelectedConnected?: boolean;
  connectedCount?: number;
  compact?: boolean;
}

const SPRING_CONFIG = { stiffness: 110, damping: 22, mass: 0.6 };
const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const PROVIDER_CARD_META: Record<ProviderType, { name: string; prefix: string; badge: string }> = {
  gemini: { name: 'Google Gemini', prefix: 'AIza••••••••', badge: 'FREE' },
  groq: { name: 'Groq', prefix: 'gsk_••••••••', badge: 'FREE · FAST' },
  openrouter: { name: 'OpenRouter', prefix: 'sk-or-v1-••••', badge: 'FREE TIER' },
  ollama: { name: 'Ollama', prefix: 'localhost:11434', badge: 'LOCAL' },
  openai: { name: 'OpenAI', prefix: 'sk-••••••••', badge: 'PAID' },
  anthropic: { name: 'Anthropic', prefix: 'sk-ant-••••', badge: 'PAID' },
};

export function Onboarding3DScene({
  step,
  selectedProvider = null,
  isSelectedConnected = false,
  compact = false,
}: Onboarding3DSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), SPRING_CONFIG);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [7, -7]), SPRING_CONFIG);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full flex items-center justify-center select-none ${
        compact ? 'h-44' : 'h-52'
      }`}
      style={{ perspective: '1000px' }}
    >
      <motion.div
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className="relative w-full h-full flex items-center justify-center"
      >
        {step === 0 && <SetupWelcomeScene />}
        {step === 1 && <FailoverPipelineScene />}
        {step === 2 && (
          <ProviderKeycardScene
            selectedProvider={selectedProvider}
            isConnected={isSelectedConnected}
          />
        )}
      </motion.div>
    </div>
  );
}

/** Step 1: 3D Browser workspace connecting to local/BYOK AI engines */
function SetupWelcomeScene() {
  const engines: ProviderType[] = ['groq', 'gemini', 'openrouter', 'ollama'];

  return (
    <div style={{ transformStyle: 'preserve-3d', transform: 'rotateX(4deg)' }}>
      <motion.div
        animate={{ y: [-4, 4, -4] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-72 h-44 rounded-xl border border-foreground/15 bg-neutral-900 shadow-[0_20px_40px_rgba(0,0,0,0.65)] p-4 flex flex-col justify-between"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Browser top chrome */}
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white/25" />
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <span className="h-2 w-2 rounded-full bg-white/10" />
          </div>
          <span className="font-mono text-[10px] text-white/55">
            browser · local keys
          </span>
        </div>

        {/* Floating 3D AI Engine Dock */}
        <div
          className="flex items-center justify-center gap-3 py-1"
          style={{ transform: 'translateZ(30px)' }}
        >
          {engines.map((id, idx) => (
            <motion.div
              key={id}
              animate={{
                y: [idx % 2 === 0 ? -3 : 3, idx % 2 === 0 ? 3 : -3, idx % 2 === 0 ? -3 : 3],
              }}
              transition={{ duration: 3.4 + idx * 0.3, repeat: Infinity, ease: 'easeInOut' }}
              className="h-10 w-10 rounded-lg border border-white/20 bg-neutral-800 flex items-center justify-center text-white shadow-[0_10px_20px_rgba(0,0,0,0.55)]"
            >
              <ProviderLogo provider={id} className="h-4 w-4" />
            </motion.div>
          ))}
        </div>

        {/* Bottom BRD -> UX bridge */}
        <div
          className="rounded-lg border border-white/10 bg-neutral-800/70 px-3 py-2 flex items-center justify-between"
          style={{ transform: 'translateZ(16px)' }}
        >
          <span className="font-mono text-[10px] text-white/70">BRD.pdf</span>
          <div className="flex-1 mx-3 h-px bg-white/15 relative overflow-hidden">
            <motion.div
              animate={{ x: ['-100%', '220%'] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-y-0 w-10 bg-white/80"
            />
          </div>
          <span className="font-mono text-[10px] text-white">UX Specs</span>
        </div>
      </motion.div>
    </div>
  );
}

/** Step 2: 3D Multi-Provider Failover Pipeline with smooth SVG animateMotion curve */
function FailoverPipelineScene() {
  return (
    <div style={{ transformStyle: 'preserve-3d', transform: 'rotateX(4deg)' }}>
      <motion.div
        animate={{ y: [-4, 4, -4] }}
        transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-80 h-40 flex items-center justify-between gap-2"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Left: UX Lens Request Card */}
        <div
          className="w-24 rounded-xl border border-foreground/20 bg-neutral-900 p-3 shadow-[0_16px_32px_rgba(0,0,0,0.65)]"
          style={{ transform: 'translateZ(24px)' }}
        >
          <div className="font-mono text-[10px] text-white/50">Request</div>
          <div className="text-xs font-medium text-white mt-1">UX Lens</div>
          <div className="mt-2 h-1 w-12 rounded-full bg-white/35" />
        </div>

        {/* Center: Continuous SVG Bezier pulse */}
        <svg viewBox="0 0 64 96" className="w-14 h-24 shrink-0 overflow-visible" style={{ transform: 'translateZ(12px)' }}>
          <path d="M 0 48 C 28 48, 28 18, 64 18" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M 0 48 C 28 48, 28 78, 64 78" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
          <circle r="3" fill="#ffffff">
            <animateMotion dur="1.8s" repeatCount="indefinite" path="M 0 48 C 28 48, 28 78, 64 78" />
          </circle>
        </svg>

        {/* Right: Primary (429) & Backup (Active) Stacked 3D Cards */}
        <div className="flex flex-col gap-3 w-28" style={{ transformStyle: 'preserve-3d' }}>
          <motion.div
            animate={{ opacity: [0.85, 0.4, 0.85] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            className="rounded-xl border border-white/15 bg-neutral-900 p-3"
            style={{ transform: 'translateZ(10px)' }}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-white/50">01</span>
              <span className="font-mono text-[10px] text-white/55">429</span>
            </div>
            <div className="text-xs font-medium text-white/75 mt-1">Primary</div>
          </motion.div>

          <div
            className="rounded-xl border border-white/40 bg-neutral-800 p-3 shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
            style={{ transform: 'translateZ(30px)' }}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-white/70">02</span>
              <span className="font-mono text-[10px] text-white font-medium">Active</span>
            </div>
            <div className="text-xs font-medium text-white mt-1">Backup</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/** Step 3: 3D Provider Keycard featuring the real monochrome SVG logo */
function ProviderKeycardScene({
  selectedProvider,
  isConnected,
}: {
  selectedProvider: ProviderType | null;
  isConnected: boolean;
}) {
  const meta = selectedProvider ? PROVIDER_CARD_META[selectedProvider] : null;

  return (
    <div style={{ transformStyle: 'preserve-3d', transform: 'rotateX(4deg)' }}>
      <AnimatePresence mode="wait">
        {!selectedProvider || !meta ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2, ease: SMOOTH_EASE }}
            className="relative w-52 h-32 rounded-2xl border border-dashed border-white/20 bg-neutral-900/70 p-4 flex flex-col justify-between"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <div className="flex items-center gap-1.5" style={{ transform: 'translateZ(18px)' }}>
              {(['gemini', 'groq', 'openrouter', 'ollama'] as ProviderType[]).map((id) => (
                <div
                  key={id}
                  className="h-7 w-7 rounded-md border border-white/15 bg-neutral-800 flex items-center justify-center text-white/75"
                >
                  <ProviderLogo provider={id} className="h-3.5 w-3.5" />
                </div>
              ))}
            </div>
            <div style={{ transform: 'translateZ(14px)' }}>
              <div className="text-xs font-medium text-white/80">Select a provider</div>
              <div className="font-mono text-[10px] text-white/45 mt-0.5">4 free options ready</div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={selectedProvider}
            initial={{ opacity: 0, rotateY: -10, scale: 0.96 }}
            animate={{ opacity: 1, rotateY: 0, scale: 1 }}
            exit={{ opacity: 0, rotateY: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: SMOOTH_EASE }}
            className="relative w-52 h-32 rounded-2xl border border-white/20 bg-neutral-900 p-4 flex flex-col justify-between shadow-[0_20px_40px_rgba(0,0,0,0.7)]"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <div className="flex items-center justify-between" style={{ transform: 'translateZ(24px)' }}>
              <div className="h-9 w-9 rounded-lg border border-white/20 bg-neutral-800 flex items-center justify-center text-white">
                <ProviderLogo provider={selectedProvider} className="h-5 w-5" />
              </div>
              <span
                className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${
                  isConnected
                    ? 'bg-white text-neutral-950 border-white font-medium'
                    : 'bg-neutral-800 text-white/65 border-white/15'
                }`}
              >
                {isConnected ? 'LINKED' : meta.badge}
              </span>
            </div>

            <div style={{ transform: 'translateZ(18px)' }}>
              <div className="text-sm font-medium text-white">{meta.name}</div>
              <div className="font-mono text-[11px] text-white/50 mt-0.5">{meta.prefix}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
