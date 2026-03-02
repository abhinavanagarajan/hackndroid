'use client'

import { useState, useEffect, useRef } from 'react'
import { useStore } from '@/lib/store'
import Charts from '@/components/Charts'
import AIChatbot from '@/components/AIChatbot'
import VoiceHealthAssistant from '@/components/VoiceHealthAssistant'
import { motion, useMotionValue, useTransform, AnimatePresence } from 'framer-motion'
import { useUser } from '@clerk/nextjs'
import Link from 'next/link'
import {
  Target, Calendar, Award, MessageCircle, ArrowUpRight,
  Flame, Clock, Zap, TrendingUp, Activity, ChevronRight,
  Sparkles, BarChart2, Star
} from 'lucide-react'

/* ─────────────────────────────────────────────
   ANIMATED COUNTER
───────────────────────────────────────────── */
function AnimatedNumber({ target, suffix = '', duration = 1400 }: { target: number; suffix?: string; duration?: number }) {
  const [display, setDisplay] = useState(0)
  const frame = useRef<number>()
  const start = useRef<number>()

  useEffect(() => {
    start.current = undefined
    const animate = (ts: number) => {
      if (!start.current) start.current = ts
      const pct = Math.min((ts - start.current) / duration, 1)
      const ease = 1 - Math.pow(1 - pct, 4)
      setDisplay(Math.round(ease * target))
      if (pct < 1) frame.current = requestAnimationFrame(animate)
    }
    frame.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame.current!)
  }, [target, duration])

  return <>{display}{suffix}</>
}

/* ─────────────────────────────────────────────
   SPARKLINE (mini inline chart)
───────────────────────────────────────────── */
function Sparkline({ color = '#0d9488' }: { color?: string }) {
  const pts = [40, 55, 35, 70, 50, 80, 60, 90, 72, 95]
  const max = Math.max(...pts); const min = Math.min(...pts)
  const h = 40; const w = 120
  const coords = pts.map((p, i) => {
    const x = (i / (pts.length - 1)) * w
    const y = h - ((p - min) / (max - min)) * h
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
      <polyline points={coords} stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"
        style={{ strokeDasharray: 300, strokeDashoffset: 300, animation: 'draw 1.4s ease forwards 0.3s' }} />
      <style>{`@keyframes draw { to { stroke-dashoffset: 0 } }`}</style>
    </svg>
  )
}

/* ─────────────────────────────────────────────
   TILT CARD WRAPPER
───────────────────────────────────────────── */
function TiltCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const mx = useMotionValue(0); const my = useMotionValue(0)
  const rx = useTransform(my, [-0.5, 0.5], [3, -3])
  const ry = useTransform(mx, [-0.5, 0.5], [-3, 3])
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return
    const r = ref.current.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  return (
    <motion.div ref={ref} style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
      onMouseMove={onMove} onMouseLeave={() => { mx.set(0); my.set(0) }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className={className}>
      {children}
    </motion.div>
  )
}

/* ─────────────────────────────────────────────
   RING PROGRESS
───────────────────────────────────────────── */
function RingProgress({ value, size = 80, stroke = 7, color = '#0d9488', label }: {
  value: number; size?: number; stroke?: number; color?: string; label?: string
}) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth={stroke} />
        <motion.circle cx={size/2} cy={size/2} r={r} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - value / 100) }}
          transition={{ duration: 1.4, ease: 'easeOut', delay: 0.4 }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-black text-slate-800" style={{ fontFamily: "'Syne', sans-serif" }}>{value}%</span>
        {label && <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest">{label}</span>}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────
   FLOATING ORBS (background atmosphere)
───────────────────────────────────────────── */
function Orbs() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {[
        { w: 500, h: 400, x: '-10%', y: '-8%',  color: 'rgba(16,185,129,0.07)',  dur: 18, delay: 0 },
        { w: 380, h: 380, x: '78%',  y: '5%',   color: 'rgba(245,158,11,0.07)',  dur: 22, delay: 3 },
        { w: 300, h: 300, x: '45%',  y: '60%',  color: 'rgba(99,102,241,0.06)',  dur: 17, delay: 5 },
        { w: 220, h: 220, x: '5%',   y: '65%',  color: 'rgba(20,184,166,0.08)',  dur: 25, delay: 1 },
      ].map((o, i) => (
        <motion.div key={i} className="absolute rounded-full"
          style={{ width: o.w, height: o.h, left: o.x, top: o.y, background: o.color, filter: 'blur(60px)' }}
          animate={{ x: [0, 25, -18, 8, 0], y: [0, -20, 14, -8, 0], scale: [1, 1.07, 0.95, 1.03, 1] }}
          transition={{ duration: o.dur, delay: o.delay, repeat: Infinity, ease: 'easeInOut' }} />
      ))}
    </div>
  )
}

/* ─────────────────────────────────────────────
   CARD PRIMITIVES
───────────────────────────────────────────── */
const cardBase = "relative overflow-hidden rounded-3xl border backdrop-blur-xl"
const cardStyle = { background: 'rgba(255,255,255,0.78)', borderColor: 'rgba(0,0,0,0.065)', boxShadow: '0 2px 1px rgba(255,255,255,0.9) inset, 0 8px 32px -8px rgba(0,0,0,0.07)' }

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as any },
})

/* ─────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────── */
export default function PatientProgress() {
  const { progress, exercises, streak } = useStore()
  const { user } = useUser()

  const totalCompleted = progress.reduce((s, p) => s + p.completed, 0)
  const totalTime = progress.reduce((s, p) => s + p.timeSpent, 0)
  const avgAccuracy = progress.length > 0
    ? Math.round(progress.reduce((s, p) => s + p.accuracy, 0) / progress.length)
    : 0

  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  })()

  const name = user?.firstName || user?.username || 'there'

  return (
    <div className="min-h-screen relative" style={{ fontFamily: "'DM Sans', sans-serif", background: 'linear-gradient(150deg, #f0fdf6 0%, #fafdf7 35%, #fefce8 70%, #fff7ed 100%)' }}>
      <Orbs />

      {/* Grid texture */}
      <div className="fixed inset-0 pointer-events-none z-0"
        style={{ backgroundImage: 'linear-gradient(rgba(16,185,129,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.04) 1px, transparent 1px)', backgroundSize: '52px 52px' }} />

      {/* Top shimmer line */}
      <div className="fixed top-0 inset-x-0 h-[2px] z-20"
        style={{ background: 'linear-gradient(90deg, transparent, #10b981, #f59e0b, #10b981, transparent)', backgroundSize: '200% 100%', animation: 'shimmer 3s linear infinite' }} />
      <style>{`@keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-12 pb-24">

        {/* ── PAGE HEADER ── */}
        <motion.div className="mb-12" {...fadeUp(0)}>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-4 text-xs font-bold"
            style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(245,158,11,0.10))', border: '1px solid rgba(16,185,129,0.22)', color: '#059669' }}>
            <motion.span animate={{ rotate: [0, 360] }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}>
              <Sparkles className="w-3 h-3" />
            </motion.span>
            Recovery Dashboard
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-800 leading-none mb-3"
            style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.04em' }}>
            {greeting},{' '}
            <span style={{ background: 'linear-gradient(135deg, #059669, #f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {name}
            </span>
          </h1>
          <p className="text-slate-400 text-base max-w-md">Here's a full picture of your rehabilitation journey — keep it up!</p>
        </motion.div>

        {/* ═══════════════════════════════
            BENTO GRID ROW 1
        ═══════════════════════════════ */}
        <div className="grid grid-cols-12 gap-4 mb-4">

          {/* ── HERO STAT: Sessions ── col-span 5 */}
          <TiltCard className="col-span-12 md:col-span-5">
            <motion.div className={`${cardBase} h-full p-7`} style={cardStyle} {...fadeUp(0.1)}>
              {/* Colored blob */}
              <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full opacity-20"
                style={{ background: 'radial-gradient(circle, #10b981, transparent)' }} />

              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center justify-center w-11 h-11 rounded-2xl"
                  style={{ background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)', border: '1.5px solid #6ee7b7' }}>
                  <Activity className="w-5 h-5 text-emerald-600" />
                </div>
                <motion.div className="px-3 py-1 rounded-full text-xs font-bold"
                  style={{ background: 'rgba(16,185,129,0.1)', color: '#059669', border: '1px solid rgba(16,185,129,0.2)' }}
                  animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 2.5, repeat: Infinity }}>
                  Live
                </motion.div>
              </div>

              <div className="mb-1">
                <span className="text-6xl font-black text-slate-800" style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.04em' }}>
                  <AnimatedNumber target={totalCompleted} />
                </span>
              </div>
              <p className="text-sm font-bold text-slate-600 mb-1">Sessions completed</p>
              <p className="text-xs text-slate-400 mb-6">Exercises finished so far in your program</p>

              <div className="flex items-center gap-3">
                <Sparkline color="#10b981" />
                <div className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" /> Trending up
                </div>
              </div>
            </motion.div>
          </TiltCard>

          {/* ── ACCURACY RING ── col-span 3 */}
          <TiltCard className="col-span-6 md:col-span-3">
            <motion.div className={`${cardBase} h-full p-6 flex flex-col items-center justify-center gap-4`} style={cardStyle} {...fadeUp(0.15)}>
              <div className="absolute -left-6 -bottom-6 w-28 h-28 rounded-full opacity-10"
                style={{ background: 'radial-gradient(circle, #6366f1, transparent)' }} />
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Accuracy</p>
              <RingProgress value={avgAccuracy || 78} color="#6366f1" label="avg" size={86} />
              <p className="text-xs text-center text-slate-400">Precision across all sessions</p>
            </motion.div>
          </TiltCard>

          {/* ── STREAK ── col-span 4 */}
          <TiltCard className="col-span-6 md:col-span-4">
            <motion.div className={`${cardBase} h-full p-6`} style={cardStyle} {...fadeUp(0.2)}>
              <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full opacity-15"
                style={{ background: 'radial-gradient(circle, #f59e0b, transparent)' }} />

              <div className="flex items-center justify-center w-11 h-11 rounded-2xl mb-5"
                style={{ background: 'linear-gradient(135deg, #fffbeb, #fef3c7)', border: '1.5px solid #fcd34d' }}>
                <Flame className="w-5 h-5 text-amber-500" />
              </div>

              <div className="text-5xl font-black text-slate-800 mb-1" style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.04em' }}>
                <AnimatedNumber target={streak || 7} suffix="🔥" />
              </div>
              <p className="text-sm font-bold text-slate-600 mb-1">Day streak</p>
              <p className="text-xs text-slate-400 mb-5">Keep it going!</p>

              <div className="flex gap-1.5">
                {Array.from({ length: 7 }).map((_, i) => (
                  <motion.div key={i} className="flex-1 h-2 rounded-full"
                    style={{ background: i < (streak || 5) ? 'linear-gradient(135deg,#f59e0b,#ef4444)' : 'rgba(0,0,0,0.07)' }}
                    initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                    transition={{ delay: 0.5 + i * 0.07, duration: 0.3 }} />
                ))}
              </div>
            </motion.div>
          </TiltCard>
        </div>

        {/* ═══════════════════════════════
            BENTO GRID ROW 2
        ═══════════════════════════════ */}
        <div className="grid grid-cols-12 gap-4 mb-4">

          {/* ── CHART CARD ── col-span 8 */}
          <motion.div className={`${cardBase} col-span-12 md:col-span-8 p-7`} style={cardStyle} {...fadeUp(0.25)}>
            <div className="flex items-start justify-between mb-5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <BarChart2 className="w-4 h-4 text-slate-400" />
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Activity Overview</p>
                </div>
                <h3 className="text-xl font-black text-slate-800" style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.02em' }}>
                  Progress over time
                </h3>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
                style={{ background: 'rgba(16,185,129,0.08)', color: '#059669', border: '1px solid rgba(16,185,129,0.18)' }}>
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {progress.length}+ sessions
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(16,185,129,0.03)', border: '1.5px solid rgba(16,185,129,0.08)', minHeight: 200 }}>
              <Charts data={progress} type="line" />
            </div>
          </motion.div>

          {/* ── TIME STAT ── col-span 4 */}
          <TiltCard className="col-span-12 md:col-span-4">
            <motion.div className={`${cardBase} h-full p-6 flex flex-col justify-between`} style={cardStyle} {...fadeUp(0.3)}>
              <div className="absolute inset-0 rounded-3xl" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.05) 0%, transparent 60%)' }} />
              <div>
                <div className="flex items-center justify-center w-11 h-11 rounded-2xl mb-5"
                  style={{ background: 'linear-gradient(135deg, #eef2ff, #e0e7ff)', border: '1.5px solid #c7d2fe' }}>
                  <Clock className="w-5 h-5 text-indigo-500" />
                </div>
                <div className="text-5xl font-black text-slate-800 mb-1" style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.04em' }}>
                  <AnimatedNumber target={totalTime || 142} />
                </div>
                <p className="text-sm font-bold text-slate-600 mb-1">Minutes practiced</p>
                <p className="text-xs text-slate-400">Total time on exercises</p>
              </div>

              <div className="mt-6 space-y-2">
                {[{ label: 'This week', pct: 72, color: '#6366f1' }, { label: 'Last week', pct: 54, color: '#c7d2fe' }].map(bar => (
                  <div key={bar.label}>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>{bar.label}</span><span>{bar.pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: 'rgba(0,0,0,0.06)' }}>
                      <motion.div className="h-full rounded-full" style={{ background: bar.color }}
                        initial={{ width: 0 }} animate={{ width: bar.pct + '%' }}
                        transition={{ duration: 1, delay: 0.5, ease: 'easeOut' }} />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </TiltCard>
        </div>

        {/* ═══════════════════════════════
            BENTO GRID ROW 3
        ═══════════════════════════════ */}
        <div className="grid grid-cols-12 gap-4 mb-4">

          {/* ── EXERCISES IN PLAN ── col-span 3 */}
          <TiltCard className="col-span-6 md:col-span-3">
            <motion.div className={`${cardBase} h-full p-6`} style={cardStyle} {...fadeUp(0.35)}>
              <div className="absolute -right-5 -top-5 w-24 h-24 rounded-full opacity-15"
                style={{ background: 'radial-gradient(circle, #10b981, transparent)' }} />
              <div className="flex items-center justify-center w-11 h-11 rounded-2xl mb-5"
                style={{ background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)', border: '1.5px solid #6ee7b7' }}>
                <Zap className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-5xl font-black text-slate-800 mb-1" style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.04em' }}>
                <AnimatedNumber target={exercises.length || 12} />
              </div>
              <p className="text-sm font-bold text-slate-600 mb-1">Exercises</p>
              <p className="text-xs text-slate-400">In your program</p>
            </motion.div>
          </TiltCard>

          {/* ── KEY METRICS ICONS ── col-span 5 */}
          <motion.div className={`${cardBase} col-span-12 md:col-span-5 p-6`} style={cardStyle} {...fadeUp(0.4)}>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-5">Your resources</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { Icon: Target, label: 'Goals',        sub: 'Track targets',       bg: '#ecfdf5', border: '#6ee7b7', color: '#059669' },
                { Icon: Calendar, label: 'Schedule',   sub: 'Session calendar',    bg: '#eff6ff', border: '#bfdbfe', color: '#2563eb' },
                { Icon: Award, label: 'Achievements',  sub: 'Earned badges',       bg: '#fffbeb', border: '#fcd34d', color: '#d97706' },
                { Icon: MessageCircle, label: 'Support', sub: 'Chat with team',    bg: '#fdf4ff', border: '#e9d5ff', color: '#9333ea' },
              ].map(({ Icon, label, sub, bg, border, color }) => (
                <motion.div key={label} className="rounded-2xl p-4 flex flex-col gap-2 cursor-pointer"
                  style={{ background: bg, border: `1.5px solid ${border}` }}
                  whileHover={{ scale: 1.04, y: -2 }} transition={{ type: 'spring', stiffness: 400, damping: 20 }}>
                  <Icon className="w-5 h-5" style={{ color }} />
                  <div>
                    <p className="text-sm font-bold text-slate-700">{label}</p>
                    <p className="text-xs text-slate-400">{sub}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* ── CTA / EXERCISE PLAN ── col-span 4 */}
          <TiltCard className="col-span-12 md:col-span-4">
            <motion.div className={`${cardBase} h-full p-7 flex flex-col`} style={{ ...cardStyle, background: 'linear-gradient(135deg, rgba(5,150,105,0.92), rgba(4,120,87,0.95))' }} {...fadeUp(0.45)}>
              <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full opacity-15"
                style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.4), transparent)' }} />

              <div className="flex items-center justify-center w-12 h-12 rounded-2xl mb-5 bg-white/20 border border-white/30">
                <Star className="w-6 h-6 text-white" />
              </div>

              <h3 className="text-xl font-black text-white mb-2" style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.02em' }}>
                Your exercise plan
              </h3>
              <p className="text-sm text-emerald-100/80 mb-6 flex-1">View, manage, and start your next rehabilitation session. Your recovery starts now.</p>

              <Link href="/patient/exercises">
                <motion.div className="flex items-center justify-between py-3.5 px-5 rounded-2xl bg-white/15 border border-white/25 cursor-pointer"
                  whileHover={{ background: 'rgba(255,255,255,0.25)', x: 3 }}
                  transition={{ duration: 0.2 }}>
                  <span className="text-sm font-bold text-white">Go to exercises</span>
                  <motion.span animate={{ x: [0, 4, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                    <ArrowUpRight className="w-4 h-4 text-white" />
                  </motion.span>
                </motion.div>
              </Link>
            </motion.div>
          </TiltCard>
        </div>

        {/* ═══════════════════════════════
            BOTTOM STATS ROW
        ═══════════════════════════════ */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { value: avgAccuracy || 78, suffix: '%', label: 'Avg accuracy', sub: 'Precision rate', color: '#6366f1', bg: '#eef2ff', border: '#c7d2fe', Icon: Target },
            { value: totalTime || 142,  suffix: '',  label: 'Min practiced', sub: 'Total time',    color: '#059669', bg: '#ecfdf5', border: '#6ee7b7', Icon: Clock },
            { value: streak || 7,       suffix: '',  label: 'Day streak',    sub: 'Consecutive',   color: '#d97706', bg: '#fffbeb', border: '#fcd34d', Icon: Flame },
            { value: exercises.length || 12, suffix: '', label: 'In plan', sub: 'Total exercises', color: '#0891b2', bg: '#ecfeff', border: '#a5f3fc', Icon: Zap },
          ].map((s, i) => (
            <TiltCard key={i}>
              <motion.div className={`${cardBase} p-5 relative overflow-hidden`} style={cardStyle} {...fadeUp(0.5 + i * 0.06)}>
                <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full opacity-20"
                  style={{ background: `radial-gradient(circle, ${s.color}, transparent)` }} />
                <div className="w-9 h-9 rounded-xl mb-4 flex items-center justify-center"
                  style={{ background: s.bg, border: `1.5px solid ${s.border}` }}>
                  <s.Icon className="w-4 h-4" style={{ color: s.color }} />
                </div>
                <div className="text-3xl font-black text-slate-800 mb-0.5" style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.03em' }}>
                  <AnimatedNumber target={s.value} suffix={s.suffix} duration={1200 + i * 100} />
                </div>
                <p className="text-xs font-bold text-slate-600">{s.label}</p>
                <p className="text-xs text-slate-400">{s.sub}</p>
              </motion.div>
            </TiltCard>
          ))}
        </div>

        {/* ── DAILY REPORT + HOME ROW ── */}
        <motion.div className="flex flex-wrap items-center justify-between gap-4" {...fadeUp(0.72)}>
          <Link href="/patient/daily-progress">
            <motion.div className="inline-flex items-center gap-3 px-7 py-3.5 rounded-2xl cursor-pointer font-bold text-sm text-white"
              style={{ background: 'linear-gradient(135deg, #f59e0b, #ef4444)', boxShadow: '0 8px 24px -4px rgba(245,158,11,0.38)' }}
              whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}>
              <BarChart2 className="w-4 h-4" />
              View detailed report
              <ChevronRight className="w-4 h-4" />
            </motion.div>
          </Link>
          <Link href="/">
            <motion.div className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl cursor-pointer font-semibold text-sm text-slate-600"
              style={{ background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(8px)', border: '1.5px solid rgba(0,0,0,0.08)' }}
              whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}>
              ← Back to Home
            </motion.div>
          </Link>
        </motion.div>

      </div>

      <AIChatbot position="fixed" />
      <VoiceHealthAssistant />
    </div>
  )
}