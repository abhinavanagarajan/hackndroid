'use client'

import { useDatabase } from '@/hooks/useDatabase'
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion'
import Link from 'next/link'
import { useUser } from '@clerk/nextjs'
import { useState, useEffect, useRef } from 'react'
import {
  Users, Activity, AlertCircle, TrendingUp, Calendar,
  Target, Plus, Eye, BarChart3, User, Layers3, RefreshCw,
  X, ChevronDown, Sparkles, CheckCircle2, Clock, ChevronRight
} from 'lucide-react'
import WeeklyProgressChart from '@/components/WeeklyProgressChart'
import PatientComparisonChart from '@/components/PatientComparisonChart'

// ─── Types ─────────────────────────────────────────────────────────────────
interface Patient {
  id: string; userId: string; firstName: string; lastName: string
  email: string; dateOfBirth: string; injuryType: string; injuryDate: string
  therapistId?: string; createdAt: string; updatedAt: string
}
interface PatientAnalytics {
  totalExercises: number; totalTime: number; averageAccuracy: number
  exerciseFrequency: Record<string, number>
  weeklyProgress: Array<{ week: string; exercises: number; accuracy: number; time: number }>
}
interface PatientWithAnalytics extends Patient {
  analytics?: PatientAnalytics; assignments?: any[]; recentProgress?: any[]
}

// ─── Demo data ─────────────────────────────────────────────────────────────
const generateDemoPatients = (therapistId: string): PatientWithAnalytics[] => {
  const demoNames = [
    { first: 'Monish',   last: 'Kumar',  injury: 'ACL Tear'     },
    { first: 'Smitha',   last: 'Rao',    injury: 'Rotator Cuff' },
    { first: 'Andrew',   last: 'Lee',    injury: 'Ankle Sprain' },
    { first: 'Prasanth', last: 'Reddy',  injury: 'Tennis Elbow' },
  ]
  return demoNames.map((p, idx) => {
    const weeklyProgress = Array.from({ length: 8 }).map((_, wi) => ({
      week: `Week ${wi + 1}`,
      exercises: Math.floor(Math.random() * 8) + 6 + idx,
      accuracy:  65 + Math.random() * 25 + idx * 3,
      time:      (Math.floor(Math.random() * 300) + 180 + idx * 30) * 60,
    }))
    const recentProgress = Array.from({ length: 5 }).map((_, pi) => ({
      id: `progress-${idx}-${pi}`,
      date: new Date(Date.now() - pi * 24 * 60 * 60 * 1000).toISOString(),
      accuracy: 70 + Math.random() * 25,
      duration: (15 + Math.random() * 20) * 60,
      exerciseName: ['Leg Raises', 'Shoulder Rotations', 'Balance Training', 'Strength Building'][idx],
      patientId: `demo-${idx}`,
    }))
    const analytics: PatientAnalytics = {
      totalExercises: weeklyProgress.reduce((s, w) => s + w.exercises, 0),
      totalTime: weeklyProgress.reduce((s, w) => s + w.time, 0),
      averageAccuracy: weeklyProgress.reduce((s, w) => s + w.accuracy, 0) / weeklyProgress.length,
      exerciseFrequency: { 'leg-raises': 10, 'shoulder-rotations': 8, 'balance-training': 12, 'strength-building': 14 },
      weeklyProgress,
    }
    return {
      id: `demo-${idx}`, userId: `demo-user-${idx}`,
      firstName: p.first, lastName: p.last,
      email: `${p.first.toLowerCase()}.${p.last.toLowerCase()}@example.com`,
      dateOfBirth: `199${idx % 5}-0${(idx % 9) + 1}-${10 + idx}`,
      injuryType: p.injury,
      injuryDate: new Date(Date.now() - (30 + idx * 15) * 86400000).toISOString(),
      therapistId, createdAt: new Date(Date.now() - (60 + idx * 7) * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
      analytics, recentProgress: recentProgress.reverse(),
    }
  })
}

// ─── Animated Number ───────────────────────────────────────────────────────
function AnimatedNumber({ target, suffix = '', duration = 1200 }: { target: number; suffix?: string; duration?: number }) {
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

// ─── Ring Progress ─────────────────────────────────────────────────────────
function RingProgress({ value, size = 52, stroke = 4, color = '#059669' }: {
  value: number; size?: number; stroke?: number; color?: string
}) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  return (
    <div className="relative flex items-center justify-center flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - Math.min(value, 100) / 100) }}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }} />
      </svg>
      <span className="absolute text-[9px] font-black" style={{ color, fontFamily: "'Syne', sans-serif" }}>
        {Math.min(value, 100)}%
      </span>
    </div>
  )
}

// ─── Floating Orbs ─────────────────────────────────────────────────────────
function FloatingOrbs() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {[
        { w: 520, h: 420, x: '-10%', y: '-10%', color: 'rgba(16,185,129,0.08)',  dur: 18, delay: 0 },
        { w: 400, h: 400, x: '75%',  y: '4%',   color: 'rgba(245,158,11,0.07)',  dur: 22, delay: 3 },
        { w: 320, h: 320, x: '48%',  y: '55%',  color: 'rgba(99,102,241,0.06)',  dur: 17, delay: 5 },
        { w: 240, h: 240, x: '5%',   y: '62%',  color: 'rgba(20,184,166,0.08)',  dur: 25, delay: 1 },
        { w: 200, h: 200, x: '85%',  y: '70%',  color: 'rgba(251,146,60,0.07)',  dur: 20, delay: 4 },
      ].map((o, i) => (
        <motion.div key={i} className="absolute rounded-full"
          style={{ width: o.w, height: o.h, left: o.x, top: o.y, background: o.color, filter: 'blur(64px)' }}
          animate={{ x: [0, 25, -18, 8, 0], y: [0, -20, 14, -8, 0], scale: [1, 1.07, 0.95, 1.03, 1] }}
          transition={{ duration: o.dur, delay: o.delay, repeat: Infinity, ease: 'easeInOut' }} />
      ))}
    </div>
  )
}

// ─── Tilt Card ─────────────────────────────────────────────────────────────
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

// ─── Card primitives ───────────────────────────────────────────────────────
const glass = "relative overflow-hidden rounded-3xl"
const glassStyle = {
  background: 'rgba(255,255,255,0.78)',
  border: '1.5px solid rgba(0,0,0,0.065)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  boxShadow: '0 2px 1px rgba(255,255,255,0.9) inset, 0 8px 32px -8px rgba(0,0,0,0.07)',
}

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as any },
})

// ─── Section Header ────────────────────────────────────────────────────────
function SectionHeader({ icon: Icon, label, accent = '#059669', children }: {
  icon: any; label: string; accent?: string; children?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        <motion.div className="flex items-center justify-center w-10 h-10 rounded-2xl"
          style={{ background: `${accent}18`, border: `1.5px solid ${accent}30` }}
          animate={{ boxShadow: [`0 4px 14px -4px ${accent}30`, `0 4px 22px -4px ${accent}55`, `0 4px 14px -4px ${accent}30`] }}
          transition={{ duration: 2.5, repeat: Infinity }}>
          <Icon style={{ width: 18, height: 18, color: accent }} />
        </motion.div>
        <h2 className="font-black text-slate-800 leading-none"
          style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, letterSpacing: '-0.02em' }}>
          {label}
        </h2>
      </div>
      {children}
    </div>
  )
}

// ─── Stat Card ─────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, accent, bg, border, delay, sub }: any) {
  return (
    <TiltCard>
      <motion.div className={`${glass} p-5 h-full`} style={glassStyle} {...fadeUp(delay)}>
        <motion.div className="absolute top-0 inset-x-0 h-1 rounded-t-3xl"
          style={{ background: accent, transformOrigin: 'left' }}
          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
          transition={{ duration: 0.65, delay: delay + 0.1 }} />
        <div className="absolute -right-5 -bottom-5 w-24 h-24 rounded-full opacity-10"
          style={{ background: `radial-gradient(circle, ${accent}, transparent)` }} />
        <div className="flex items-center gap-3 mt-2">
          <div className="flex items-center justify-center w-11 h-11 rounded-2xl flex-shrink-0"
            style={{ background: bg, border: `1.5px solid ${border}` }}>
            <Icon style={{ width: 19, height: 19, color: accent }} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-0.5">{label}</p>
            <p className="font-black text-slate-800 leading-none" style={{ fontFamily: "'Syne', sans-serif", fontSize: 30, letterSpacing: '-0.04em' }}>
              <AnimatedNumber target={typeof value === 'number' ? value : parseInt(value) || 0}
                suffix={typeof value === 'string' && value.endsWith('%') ? '%' : ''} />
            </p>
            {sub && <p className="text-[11px] text-slate-400 mt-0.5">{sub}</p>}
          </div>
        </div>
      </motion.div>
    </TiltCard>
  )
}

// ─── Patient Row ───────────────────────────────────────────────────────────
function PatientRow({ patient, index, onView, selected }: any) {
  const acc = patient.analytics?.averageAccuracy ? Math.round(patient.analytics.averageAccuracy) : 0
  const lastActive = patient.recentProgress?.length
    ? new Date(patient.recentProgress[0].date).toLocaleDateString()
    : 'No activity'

  const avatarColors = [
    'linear-gradient(135deg,#059669,#10b981)',
    'linear-gradient(135deg,#0891b2,#06b6d4)',
    'linear-gradient(135deg,#d97706,#f59e0b)',
    'linear-gradient(135deg,#7c3aed,#8b5cf6)',
  ]

  return (
    <TiltCard>
      <motion.div
        className={`${glass} p-6 cursor-pointer`}
        style={{
          ...glassStyle,
          background: selected ? 'rgba(236,253,245,0.88)' : glassStyle.background,
          boxShadow: selected
            ? `0 0 0 2px #059669, 0 12px 36px rgba(5,150,105,0.12)`
            : glassStyle.boxShadow,
        }}
        {...fadeUp(0.1 + index * 0.08)}
        onClick={() => onView(patient)}
        whileHover={{ y: -3 }} transition={{ duration: 0.2 }}
      >
        <motion.div className="absolute top-0 inset-x-0 h-1 rounded-t-3xl"
          style={{ background: 'linear-gradient(90deg,#059669,#10b981)', transformOrigin: 'left' }}
          initial={{ scaleX: 0 }} animate={{ scaleX: selected ? 1 : 0 }}
          transition={{ duration: 0.4 }} />

        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* Avatar + info */}
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl flex-shrink-0"
              style={{ background: avatarColors[index % 4] }}>
              <span className="text-sm font-black text-white">
                {patient.firstName[0]}{patient.lastName[0]}
              </span>
            </div>
            <div className="min-w-0">
              <p className="font-black text-slate-800 leading-tight mb-0.5"
                style={{ fontFamily: "'Syne', sans-serif", fontSize: 16, letterSpacing: '-0.02em' }}>
                {patient.firstName} {patient.lastName}
              </p>
              <p className="text-[11px] text-slate-400 truncate mb-1">{patient.email}</p>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full"
                  style={{ background: 'rgba(5,150,105,0.1)', color: '#047857', border: '1px solid rgba(5,150,105,0.2)' }}>
                  {patient.injuryType}
                </span>
                <span className="text-[10px] text-slate-400">{new Date(patient.injuryDate).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-6 flex-shrink-0">
            <div className="text-center">
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1">Last Active</p>
              <p className="text-xs font-bold text-slate-600">{lastActive}</p>
            </div>
            <div className="text-center">
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1">Accuracy</p>
              <p className="font-black text-slate-800 text-xl leading-none"
                style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.03em' }}>
                {acc}%
              </p>
            </div>
            <div className="text-center">
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1">Exercises</p>
              <p className="font-black text-slate-800 text-xl leading-none"
                style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.03em' }}>
                {patient.analytics?.totalExercises || 0}
              </p>
            </div>
            <RingProgress value={acc} color="#059669" size={48} stroke={3.5} />

            {/* Action buttons */}
            <div className="flex gap-2">
              <motion.button
                whileHover={{ scale: 1.06, y: -1 }} whileTap={{ scale: 0.95 }}
                onClick={(e) => { e.stopPropagation(); onView(patient) }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-0 cursor-pointer text-xs font-bold"
                style={{ background: 'rgba(5,150,105,0.1)', color: '#047857' }}>
                <Eye style={{ width: 12, height: 12 }} /> View
              </motion.button>
              <Link href={`/therapist/patients/${patient.id}`}>
                <motion.div
                  whileHover={{ scale: 1.06, y: -1 }} whileTap={{ scale: 0.95 }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl cursor-pointer text-xs font-bold"
                  style={{ background: 'rgba(241,245,249,0.9)', color: '#64748b', border: '1.5px solid rgba(226,232,240,0.7)' }}>
                  <BarChart3 style={{ width: 12, height: 12 }} /> Details
                </motion.div>
              </Link>
            </div>
          </div>
        </div>

        {/* Mini accuracy bar chart */}
        {patient.analytics?.weeklyProgress && (
          <div className="grid gap-1.5 mt-5" style={{ gridTemplateColumns: 'repeat(8,1fr)' }}>
            {patient.analytics.weeklyProgress.slice(-8).map((w: any, i: number) => (
              <div key={i} className="text-center">
                <p className="text-[8px] font-bold text-slate-300 mb-1">W{i + 1}</p>
                <div className="h-8 rounded-lg overflow-hidden flex items-end"
                  style={{ background: 'rgba(0,0,0,0.05)' }}>
                  <motion.div className="w-full rounded-lg"
                    style={{ background: `linear-gradient(to top, #059669, #34d399)` }}
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max((w.accuracy / 100) * 100, 5)}%` }}
                    transition={{ delay: 0.35 + index * 0.08 + i * 0.04, duration: 0.5, ease: [0.22, 1, 0.36, 1] }} />
                </div>
                <p className="text-[8px] text-slate-400 mt-1">{Math.round(w.accuracy)}%</p>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </TiltCard>
  )
}

// ─── Alert Row ─────────────────────────────────────────────────────────────
function AlertRow({ patient, onContact, index }: any) {
  return (
    <motion.div
      className="flex items-center justify-between rounded-2xl px-5 py-3.5"
      style={{ background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(8px)', border: '1.5px solid rgba(252,165,165,0.3)' }}
      initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.05 + index * 0.07, duration: 0.4 }}>
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-2xl flex-shrink-0"
          style={{ background: 'rgba(239,68,68,0.1)', border: '1.5px solid rgba(239,68,68,0.2)' }}>
          <User style={{ width: 16, height: 16, color: '#dc2626' }} />
        </div>
        <div>
          <p className="text-sm font-black text-red-800" style={{ fontFamily: "'Syne', sans-serif" }}>
            {patient.firstName} {patient.lastName}
          </p>
          <p className="text-[11px] text-red-500 mt-0.5">No activity in the last 2 days</p>
        </div>
      </div>
      <motion.button
        whileHover={{ scale: 1.05, y: -1 }} whileTap={{ scale: 0.96 }}
        onClick={() => onContact(patient)}
        className="flex items-center gap-1.5 px-4 py-2 rounded-xl border-0 cursor-pointer text-xs font-bold text-red-600"
        style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
        Contact <ChevronRight style={{ width: 12, height: 12 }} />
      </motion.button>
    </motion.div>
  )
}

// ─── Assign Modal ──────────────────────────────────────────────────────────
function AssignModal({ patients, exercises, form, setForm, onAssign, onClose }: any) {
  const canSubmit = form.patientId && form.exerciseId
  return (
    <motion.div
      className="fixed inset-0 flex items-center justify-center p-6 z-50"
      style={{ background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(8px)' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <motion.div
        className={`${glass} w-full max-w-2xl max-h-[88vh] overflow-y-auto`}
        style={{ ...glassStyle, background: 'rgba(255,255,255,0.95)', padding: '36px' }}
        initial={{ opacity: 0, scale: 0.95, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>

        {/* Shimmer top */}
        <div className="absolute top-0 inset-x-0 h-[2px]"
          style={{ background: 'linear-gradient(90deg,transparent,#10b981,#f59e0b,transparent)', backgroundSize: '200% 100%', animation: 'shimmer-x 3s linear infinite' }} />

        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="flex items-center justify-center w-9 h-9 rounded-2xl"
                style={{ background: 'rgba(5,150,105,0.12)', border: '1.5px solid rgba(5,150,105,0.25)' }}>
                <Plus style={{ width: 16, height: 16, color: '#059669' }} />
              </div>
              <h2 className="font-black text-slate-800 text-xl" style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.02em' }}>
                Assign Exercise
              </h2>
            </div>
            <p className="text-xs text-slate-400 ml-11">Select a patient and exercise to assign</p>
          </div>
          <motion.button whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.92 }}
            onClick={onClose}
            className="flex items-center justify-center w-9 h-9 rounded-xl border-0 cursor-pointer"
            style={{ background: 'rgba(100,116,139,0.08)', color: '#64748b' }}>
            <X style={{ width: 15, height: 15 }} />
          </motion.button>
        </div>

        <div className="space-y-7">
          {/* Patient select */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Patient</p>
            <div className="relative">
              <select value={form.patientId}
                onChange={e => setForm((p: any) => ({ ...p, patientId: e.target.value }))}
                className="w-full rounded-2xl text-sm font-medium cursor-pointer appearance-none"
                style={{ padding: '13px 40px 13px 16px', background: 'rgba(241,245,249,0.8)', border: '1.5px solid rgba(226,232,240,0.9)', color: form.patientId ? '#0f172a' : '#94a3b8', outline: 'none', fontFamily: "'DM Sans', sans-serif" }}>
                <option value="">Choose a patient…</option>
                {patients.map((p: any) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ width: 14, height: 14, color: '#94a3b8' }} />
            </div>
          </div>

          {/* Exercise grid */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Exercise</p>
            <div className="grid grid-cols-2 gap-3">
              {exercises.map((ex: any) => {
                const sel = form.exerciseId === ex.id
                const diffMap: any = {
                  beginner:     { bg: '#ecfdf5', border: '#6ee7b7', color: '#047857' },
                  intermediate: { bg: '#fffbeb', border: '#fcd34d', color: '#d97706' },
                  advanced:     { bg: '#fef2f2', border: '#fca5a5', color: '#dc2626' },
                }
                const d = diffMap[ex.difficulty] || { bg: '#f1f5f9', border: '#cbd5e1', color: '#64748b' }
                return (
                  <motion.div key={ex.id}
                    whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}
                    onClick={() => setForm((p: any) => ({ ...p, exerciseId: ex.id }))}
                    className="rounded-2xl p-4 cursor-pointer relative overflow-hidden"
                    style={{
                      border: sel ? '1.5px solid #059669' : '1.5px solid rgba(226,232,240,0.9)',
                      background: sel ? 'rgba(236,253,245,0.9)' : 'rgba(241,245,249,0.7)',
                      transition: 'all 0.2s',
                    }}>
                    {sel && (
                      <motion.div className="absolute top-0 inset-x-0 h-1 rounded-t-2xl"
                        style={{ background: 'linear-gradient(90deg,#059669,#10b981)' }}
                        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.3 }} />
                    )}
                    <div className="flex items-start justify-between mb-2">
                      <p className="font-black text-slate-800 text-sm" style={{ fontFamily: "'Syne', sans-serif" }}>{ex.name}</p>
                      {sel && <CheckCircle2 style={{ width: 16, height: 16, color: '#059669', flexShrink: 0 }} />}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed mb-3">{ex.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full"
                        style={{ background: d.bg, color: d.color, border: `1px solid ${d.border}` }}>
                        {ex.difficulty}
                      </span>
                      <div className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock style={{ width: 10, height: 10 }} />{ex.duration} min
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Notes for Patient</p>
            <textarea rows={3} placeholder="Add specific instructions or notes…"
              value={form.notes}
              onChange={e => setForm((p: any) => ({ ...p, notes: e.target.value }))}
              className="w-full rounded-2xl text-sm resize-y"
              style={{ padding: '13px 16px', background: 'rgba(241,245,249,0.8)', border: '1.5px solid rgba(226,232,240,0.9)', color: '#0f172a', lineHeight: 1.6, outline: 'none', fontFamily: "'DM Sans', sans-serif' " }} />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-1">
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border-0 cursor-pointer text-xs font-bold"
              style={{ background: 'rgba(100,116,139,0.08)', color: '#64748b' }}>
              Cancel
            </motion.button>
            <motion.button
              whileHover={canSubmit ? { scale: 1.03, y: -1 } : {}}
              whileTap={canSubmit ? { scale: 0.96 } : {}}
              onClick={onAssign}
              disabled={!canSubmit}
              className="flex items-center gap-2 px-7 py-2.5 rounded-xl border-0 text-xs font-bold text-white disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: canSubmit ? 'linear-gradient(135deg,#059669,#0891b2)' : 'rgba(148,163,184,0.3)', boxShadow: canSubmit ? '0 8px 20px -4px rgba(5,150,105,0.4)' : 'none', cursor: canSubmit ? 'pointer' : 'not-allowed', transition: 'all 0.25s' }}>
              <Plus style={{ width: 13, height: 13 }} /> Assign Exercise
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────
export default function TherapistDashboard() {
  const { user } = useUser()
  const [currentTherapist, setCurrentTherapist] = useState<any>(null)
  const [patients, setPatients] = useState<PatientWithAnalytics[]>([])
  const [selectedPatient, setSelectedPatient] = useState<PatientWithAnalytics | null>(null)
  const [comparisonMetric, setComparisonMetric] = useState<'accuracy' | 'exercises'>('accuracy')
  const [selectedComparisonPatients, setSelectedComparisonPatients] = useState<string[]>([])
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [availableExercises, setAvailableExercises] = useState<any[]>([])
  const [assignmentForm, setAssignmentForm] = useState({ patientId: '', exerciseId: '', notes: '' })

  const { loading, error, getTherapist, getPatientsByTherapist, getAllExercises, getPatientProgress, assignExercise, clearError: clearDbError } = useDatabase()
  const therapistName = user?.firstName || user?.username || 'Doctor'
  const initializedRef = useRef(false)

  useEffect(() => {
    if (initializedRef.current) return
    const init = async () => {
      if (!user?.id) return
      initializedRef.current = true
      try {
        const therapist = await getTherapist()
        if (therapist) {
          setCurrentTherapist(therapist)
          const tp = await getPatientsByTherapist(therapist.id)
          if (tp?.length) {
            const pwa = await Promise.all(tp.map(async (p: Patient) => {
              try {
                const pd = await getPatientProgress(p.id, 30)
                return { ...p, analytics: pd?.analytics, recentProgress: pd?.progressEntries?.slice(-5) || [] }
              } catch { return p }
            }))
            setPatients(pwa)
          } else { setPatients(generateDemoPatients(therapist.id)) }
        } else { setPatients(generateDemoPatients('demo-therapist-1')) }
        const exs = await getAllExercises()
        setAvailableExercises(exs?.length ? exs : [
          { id: 'demo-ex-1', name: 'Leg Raises',         description: 'Strengthen quadriceps and improve knee stability',   difficulty: 'beginner',      duration: 15 },
          { id: 'demo-ex-2', name: 'Shoulder Rotations', description: 'Improve shoulder mobility and reduce stiffness',     difficulty: 'beginner',      duration: 10 },
          { id: 'demo-ex-3', name: 'Balance Training',   description: 'Enhance proprioception and prevent re-injury',       difficulty: 'intermediate',  duration: 20 },
          { id: 'demo-ex-4', name: 'Strength Building',  description: 'Progressive resistance training for recovery',       difficulty: 'advanced',      duration: 25 },
        ])
      } catch { setPatients(generateDemoPatients('demo-therapist-1')) }
    }
    init()
  }, [user?.id])

  const totalPatients   = patients.length
  const activePatients  = patients.filter(p => {
    if (!p.recentProgress?.length) return false
    const d = Math.ceil((Date.now() - new Date(p.recentProgress[0]?.date || '').getTime()) / (1000 * 60 * 60 * 24))
    return d <= 1
  }).length
  const avgAccuracy = patients.length
    ? Math.round(patients.reduce((s, p) => s + (p.analytics?.averageAccuracy || 0), 0) / patients.length)
    : 0
  const needsAttention = patients.filter(p => {
    if (!p.recentProgress?.length) return true
    const twoDaysAgo = new Date(); twoDaysAgo.setDate(twoDaysAgo.getDate() - 2)
    return new Date(p.recentProgress[0]?.date || '') < twoDaysAgo
  })

  const handleAssign = async () => {
    if (!currentTherapist || !assignmentForm.patientId || !assignmentForm.exerciseId) { alert('Select patient and exercise.'); return }
    try {
      await assignExercise({ therapistId: currentTherapist.id, patientId: assignmentForm.patientId, exerciseId: assignmentForm.exerciseId, notes: assignmentForm.notes, dueDate: new Date(Date.now() + 7 * 86400000).toISOString() })
      setShowAssignModal(false); setAssignmentForm({ patientId: '', exerciseId: '', notes: '' })
    } catch { alert('Failed to assign. Please try again.') }
  }

  const toggleComparison = (id: string) => setSelectedComparisonPatients(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const weeklyAggregated = patients.map(p => ({ id: p.id, name: `${p.firstName} ${p.lastName}`, weeklyProgress: p.analytics?.weeklyProgress || [] }))

  return (
    <div className="min-h-screen relative" style={{
      fontFamily: "'DM Sans', sans-serif",
      background: 'linear-gradient(150deg, #f0fdf6 0%, #fafdf7 35%, #fefce8 70%, #fff7ed 100%)',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600;700&display=swap');
        @keyframes shimmer-x { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
      `}</style>

      <FloatingOrbs />

      {/* Grid texture */}
      <div className="fixed inset-0 pointer-events-none z-0"
        style={{ backgroundImage: 'linear-gradient(rgba(16,185,129,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(16,185,129,0.04) 1px,transparent 1px)', backgroundSize: '52px 52px' }} />

      {/* Shimmer bar */}
      <div className="fixed top-0 inset-x-0 h-[2px] z-20"
        style={{ background: 'linear-gradient(90deg,transparent,#10b981,#f59e0b,#10b981,transparent)', backgroundSize: '200% 100%', animation: 'shimmer-x 3s linear infinite' }} />

      <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 py-14 pb-28">

        {/* ── PAGE HEADER ── */}
        <motion.header className="mb-14 text-center"
          initial="hidden" animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.09 } } }}>

          <motion.div
            variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-5"
            style={{ background: 'linear-gradient(135deg,rgba(16,185,129,0.12),rgba(245,158,11,0.10))', border: '1px solid rgba(16,185,129,0.22)', backdropFilter: 'blur(10px)' }}>
            <motion.span animate={{ rotate: [0, 360] }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}>
              <Sparkles style={{ width: 13, height: 13, color: '#059669' }} />
            </motion.span>
            <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: '#059669' }}>
              Therapist Dashboard — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </span>
          </motion.div>

          <motion.h1
            variants={{ hidden: { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } }}
            className="text-5xl md:text-6xl lg:text-7xl font-black text-slate-800 leading-none mb-4"
            style={{ fontFamily: "'Syne',sans-serif", letterSpacing: '-0.04em' }}>
            Dr. {therapistName}'s{' '}
            <span style={{ background: 'linear-gradient(135deg,#059669,#f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Practice
            </span>
          </motion.h1>

          <motion.p
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
            className="text-slate-400 text-base max-w-md mx-auto leading-relaxed">
            Monitor patient progress, assign exercises, and track rehabilitation outcomes.
          </motion.p>
        </motion.header>

        {/* ═══════════════════════════════
            STAT CARDS — 4 col
        ═══════════════════════════════ */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard label="Total Patients"  value={totalPatients}   icon={Users}       accent="#0891b2" bg="#ecfeff" border="#67e8f9" delay={0.12} />
          <StatCard label="Active Today"    value={activePatients}  icon={Activity}    accent="#059669" bg="#ecfdf5" border="#6ee7b7" delay={0.18} />
          <StatCard label="Needs Attention" value={needsAttention.length} icon={AlertCircle} accent="#ef4444" bg="#fef2f2" border="#fca5a5" delay={0.24} />
          <StatCard label="Avg Progress"    value={`${avgAccuracy}%`} icon={TrendingUp} accent="#7c3aed" bg="#faf5ff" border="#e9d5ff" delay={0.30} />
        </div>

        {/* ═══════════════════════════════
            CHARTS ROW
        ═══════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">

          {/* Weekly chart — 2/3 */}
          <motion.div className={`${glass} lg:col-span-2 p-7`} style={glassStyle} {...fadeUp(0.28)}>
            <div className="absolute top-0 inset-x-0 h-[2px]"
              style={{ background: 'linear-gradient(90deg,transparent,#10b981,#f59e0b,transparent)', backgroundSize: '200% 100%', animation: 'shimmer-x 3s linear infinite' }} />

            <div className="flex items-start justify-between mb-6">
              <SectionHeader icon={TrendingUp} label="Weekly Overview" accent="#059669" />
              <motion.button
                whileHover={{ scale: 1.05, y: -1 }} whileTap={{ scale: 0.96 }}
                onClick={() => setComparisonMetric(m => m === 'accuracy' ? 'exercises' : 'accuracy')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-0 cursor-pointer text-xs font-bold text-white"
                style={{ background: 'linear-gradient(135deg,#059669,#0891b2)', boxShadow: '0 6px 16px -4px rgba(5,150,105,0.35)' }}>
                {comparisonMetric === 'accuracy' ? 'Accuracy %' : 'Exercises'}
              </motion.button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center rounded-2xl" style={{ height: 280, background: 'rgba(241,245,249,0.5)' }}>
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                  <RefreshCw style={{ width: 22, height: 22, color: '#94a3b8' }} />
                </motion.div>
              </div>
            ) : (
              <>
                <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(16,185,129,0.03)', border: '1.5px solid rgba(16,185,129,0.08)', minHeight: 240 }}>
                  <WeeklyProgressChart data={selectedPatient?.analytics?.weeklyProgress || patients[0]?.analytics?.weeklyProgress || []} />
                </div>
                <p className="text-[11px] text-slate-400 mt-3">
                  {selectedPatient ? `Focused on ${selectedPatient.firstName} ${selectedPatient.lastName}` : 'Click a patient below to focus on their data.'}
                </p>
              </>
            )}
          </motion.div>

          {/* Comparison chart — 1/3 */}
          <motion.div className={`${glass} p-7`} style={glassStyle} {...fadeUp(0.32)}>
            <SectionHeader icon={Layers3} label="Comparison" accent="#7c3aed" />
            {loading ? (
              <div className="flex items-center justify-center rounded-2xl" style={{ height: 240, background: 'rgba(241,245,249,0.5)' }}>
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                  <RefreshCw style={{ width: 22, height: 22, color: '#94a3b8' }} />
                </motion.div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2 mb-4 max-h-16 overflow-y-auto">
                  {patients.map(p => {
                    const active = !selectedComparisonPatients.length || selectedComparisonPatients.includes(p.id)
                    return (
                      <motion.button key={p.id} whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.95 }}
                        onClick={() => toggleComparison(p.id)}
                        className="px-3 py-1 rounded-full border-0 cursor-pointer text-[11px] font-bold"
                        style={{ background: active ? 'linear-gradient(135deg,#7c3aed,#6366f1)' : 'rgba(241,245,249,0.9)', color: active ? '#fff' : '#64748b', transition: 'all 0.2s' }}>
                        {p.firstName}
                      </motion.button>
                    )
                  })}
                </div>
                {patients.length ? (
                  <PatientComparisonChart patients={weeklyAggregated} metric={comparisonMetric} selectedPatientIds={selectedComparisonPatients} onTogglePatient={toggleComparison} />
                ) : (
                  <div className="flex items-center justify-center rounded-2xl" style={{ height: 180, border: '1.5px dashed rgba(226,232,240,0.8)' }}>
                    <p className="text-xs text-slate-400">No patients to compare yet</p>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </div>

        {/* ═══════════════════════════════
            PATIENT LIST
        ═══════════════════════════════ */}
        <motion.section className="mb-6" {...fadeUp(0.36)}>
          <div className={`${glass} p-7`} style={glassStyle}>
            <div className="absolute top-0 inset-x-0 h-[2px]"
              style={{ background: 'linear-gradient(90deg,transparent,#059669,#0891b2,transparent)', backgroundSize: '200% 100%', animation: 'shimmer-x 3s linear infinite' }} />

            <div className="flex items-start justify-between mb-6">
              <SectionHeader icon={Users} label="Patient Management" accent="#059669" />
              <motion.button
                whileHover={{ scale: 1.04, y: -1 }} whileTap={{ scale: 0.96 }}
                onClick={() => setShowAssignModal(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border-0 cursor-pointer text-xs font-bold text-white"
                style={{ background: 'linear-gradient(135deg,#059669,#0891b2)', boxShadow: '0 8px 20px -4px rgba(5,150,105,0.38)' }}>
                <Plus style={{ width: 13, height: 13 }} /> Assign Exercise
              </motion.button>
            </div>

            {loading && patients.length === 0 ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="rounded-2xl animate-pulse" style={{ height: 90, background: 'rgba(241,245,249,0.6)' }} />
                ))}
              </div>
            ) : patients.length > 0 ? (
              <div className="space-y-3">
                {patients.map((p, i) => (
                  <PatientRow key={p.id} patient={p} index={i} onView={setSelectedPatient} selected={selectedPatient?.id === p.id} />
                ))}
              </div>
            ) : (
              <div className="text-center py-14">
                <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 rounded-2xl"
                  style={{ background: 'rgba(148,163,184,0.1)', border: '1.5px solid rgba(148,163,184,0.2)' }}>
                  <User style={{ width: 22, height: 22, color: '#94a3b8' }} />
                </div>
                <h3 className="font-black text-slate-700 text-lg mb-2" style={{ fontFamily: "'Syne',sans-serif" }}>No Patients Assigned</h3>
                <p className="text-slate-400 text-sm">You don't have any patients assigned yet.</p>
              </div>
            )}
          </div>
        </motion.section>

        {/* ═══════════════════════════════
            ALERTS SECTION
        ═══════════════════════════════ */}
        <AnimatePresence>
          {needsAttention.length > 0 && (
            <motion.section className="mb-6"
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} transition={{ delay: 0.42 }}>
              <div className="rounded-3xl overflow-hidden p-7 relative"
                style={{ background: 'rgba(254,242,242,0.72)', border: '1.5px solid rgba(252,165,165,0.35)', backdropFilter: 'blur(16px)', boxShadow: '0 8px 28px -8px rgba(239,68,68,0.08)' }}>
                <div className="absolute top-0 inset-x-0 h-1 rounded-t-3xl"
                  style={{ background: 'linear-gradient(90deg,#ef4444,#f97316)' }} />
                <div className="flex items-center gap-3 mb-5">
                  <motion.div className="flex items-center justify-center w-10 h-10 rounded-2xl"
                    style={{ background: 'rgba(239,68,68,0.12)', border: '1.5px solid rgba(239,68,68,0.25)' }}
                    animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.8, repeat: Infinity }}>
                    <AlertCircle style={{ width: 18, height: 18, color: '#dc2626' }} />
                  </motion.div>
                  <div>
                    <h2 className="font-black text-red-900 text-lg" style={{ fontFamily: "'Syne',sans-serif", letterSpacing: '-0.02em' }}>
                      Needs Attention
                    </h2>
                    <p className="text-xs text-red-400">{needsAttention.length} patient{needsAttention.length !== 1 ? 's' : ''} inactive</p>
                  </div>
                  <motion.div className="ml-auto px-3 py-1 rounded-full text-xs font-bold"
                    style={{ background: 'rgba(239,68,68,0.1)', color: '#dc2626', border: '1px solid rgba(239,68,68,0.2)' }}
                    animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2, repeat: Infinity }}>
                    {needsAttention.length} alert{needsAttention.length !== 1 ? 's' : ''}
                  </motion.div>
                </div>
                <div className="space-y-2">
                  {needsAttention.map((p, i) => <AlertRow key={p.id} patient={p} onContact={setSelectedPatient} index={i} />)}
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* DB Error */}
        <AnimatePresence>
          {error && (
            <motion.div className="rounded-2xl px-5 py-3.5 flex items-center justify-between mb-6"
              style={{ background: 'rgba(254,226,226,0.85)', border: '1.5px solid rgba(252,165,165,0.5)' }}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p className="text-sm text-red-600 font-medium">{error}</p>
              <button onClick={clearDbError} className="text-red-400 hover:text-red-600 font-bold text-base ml-4 border-0 bg-transparent cursor-pointer">✕</button>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Assign Modal */}
      <AnimatePresence>
        {showAssignModal && (
          <AssignModal
            patients={patients} exercises={availableExercises}
            form={assignmentForm} setForm={setAssignmentForm}
            onAssign={handleAssign}
            onClose={() => { setShowAssignModal(false); setAssignmentForm({ patientId: '', exerciseId: '', notes: '' }) }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}