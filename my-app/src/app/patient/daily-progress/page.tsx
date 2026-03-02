'use client'

import { useStore } from '@/lib/store'
import { usePostureAnalysis } from '@/hooks/usePostureAnalysis'
import { useDatabase } from '@/hooks/useDatabase'
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion'
import { useState, useEffect, useRef } from 'react'
import { useUser } from '@clerk/nextjs'
import {
  Target, Calendar, Clock, Activity, BarChart3, CheckCircle, Timer, Zap,
  PlayCircle, PauseCircle, RotateCcw, Camera, Video, Wifi, WifiOff,
  Volume2, VolumeX, User, BookOpen, Star, TrendingUp, Brain, Heart, Award,
  Sparkles, ChevronRight, Flame
} from 'lucide-react'
import AIChatbot from '@/components/AIChatbot'

// ─── Types ─────────────────────────────────────────────────────────────────
interface DailyGoal {
  type: 'exercises' | 'time' | 'accuracy'
  target: number
  current: number
  unit: string
}

interface ExerciseAssignment {
  id: string
  therapistId: string
  patientId: string
  exerciseId: string
  assignedDate: string
  dueDate?: string
  targetReps?: number
  targetSets?: number
  targetDuration?: number
  notes?: string
  status: 'assigned' | 'in_progress' | 'completed' | 'skipped'
  exercise?: {
    id: string
    name: string
    description: string
    instructions: string[]
    targetBodyParts: string[]
    difficulty: 'beginner' | 'intermediate' | 'advanced'
    duration: number
    imageUrl?: string
  }
  createdAt: string
  updatedAt: string
}

// ─── Animated Counter ──────────────────────────────────────────────────────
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
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth={stroke} />
        <motion.circle cx={size/2} cy={size/2} r={r} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - Math.min(value, 100) / 100) }}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }} />
      </svg>
      <span className="absolute text-[10px] font-black" style={{ color, fontFamily: "'Syne', sans-serif" }}>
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

// ─── Card base styles ──────────────────────────────────────────────────────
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
          <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18, color: accent }} />
        </motion.div>
        <div>
          <h2 className="font-black text-slate-800 leading-none"
            style={{ fontFamily: "'Syne', sans-serif", fontSize: 18, letterSpacing: '-0.02em' }}>
            {label}
          </h2>
        </div>
      </div>
      {children}
    </div>
  )
}

// ─── Stat Mini Card ────────────────────────────────────────────────────────
function StatMiniCard({ label, value, Icon, pct, accent, delay }: any) {
  return (
    <TiltCard>
      <motion.div className={`${glass} p-5 h-full`} style={glassStyle} {...fadeUp(delay)}>
        {/* Top accent bar */}
        <motion.div className="absolute top-0 inset-x-0 h-1 rounded-t-3xl"
          style={{ background: accent, transformOrigin: 'left' }}
          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
          transition={{ duration: 0.65, delay: delay + 0.1 }} />
        <div className="absolute -right-5 -bottom-5 w-24 h-24 rounded-full opacity-10"
          style={{ background: `radial-gradient(circle, ${accent}, transparent)` }} />
        <div className="flex items-start justify-between mb-4 mt-2">
          <div className="flex items-center justify-center w-10 h-10 rounded-2xl"
            style={{ background: `${accent}15`, border: `1.5px solid ${accent}25` }}>
            <Icon style={{ width: 17, height: 17, color: accent }} />
          </div>
          <RingProgress value={Math.round(pct)} color={accent} size={48} stroke={3.5} />
        </div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{label}</p>
        <p className="font-black text-slate-800 text-2xl leading-none"
          style={{ fontFamily: "'Syne', sans-serif", letterSpacing: '-0.03em' }}>
          {value}
        </p>
      </motion.div>
    </TiltCard>
  )
}

// ─── Goal Card ─────────────────────────────────────────────────────────────
function GoalCard({ goal, index }: { goal: DailyGoal; index: number }) {
  const pct = Math.min((goal.current / goal.target) * 100, 100)
  const done = goal.current >= goal.target
  const icons = { exercises: Target, time: Clock, accuracy: Zap }
  const Icon = icons[goal.type]
  const palettes = [
    { accent: '#059669', bg: '#ecfdf5', border: '#6ee7b7' },
    { accent: '#0891b2', bg: '#ecfeff', border: '#67e8f9' },
    { accent: '#d97706', bg: '#fffbeb', border: '#fcd34d' },
  ]
  const { accent, bg, border } = palettes[index % 3]

  return (
    <TiltCard>
      <motion.div className={`${glass} p-6 h-full`} style={glassStyle} {...fadeUp(0.1 + index * 0.08)}>
        <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full opacity-15"
          style={{ background: `radial-gradient(circle, ${accent}, transparent)` }} />

        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-2xl"
              style={{ background: bg, border: `1.5px solid ${border}` }}>
              <Icon style={{ width: 17, height: 17, color: accent }} />
            </div>
            <p className="font-bold text-slate-700 capitalize text-sm">{goal.type}</p>
          </div>
          <motion.span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full"
            style={{ background: done ? '#d1fae5' : bg, color: done ? '#065f46' : accent, border: `1px solid ${done ? '#6ee7b7' : border}` }}
            animate={done ? { scale: [1, 1.05, 1] } : {}} transition={{ duration: 2, repeat: Infinity }}>
            {done ? '✓ Done' : 'In Progress'}
          </motion.span>
        </div>

        <div className="flex items-end justify-between mb-4">
          <span className="font-black text-slate-800" style={{ fontFamily: "'Syne', sans-serif", fontSize: 42, letterSpacing: '-0.04em', lineHeight: 1 }}>
            <AnimatedNumber target={goal.current} />
          </span>
          <span className="text-slate-400 text-sm pb-1.5">/ {goal.target} {goal.unit}</span>
        </div>

        <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.06)' }}>
          <motion.div className="h-full rounded-full"
            style={{ background: done ? `linear-gradient(90deg, #10b981, #34d399)` : `linear-gradient(90deg, ${accent}, ${accent}aa)` }}
            initial={{ width: 0 }} animate={{ width: `${pct}%` }}
            transition={{ duration: 1, delay: 0.3 + index * 0.1, ease: [0.22, 1, 0.36, 1] }} />
        </div>
      </motion.div>
    </TiltCard>
  )
}

// ─── Assignment Card ───────────────────────────────────────────────────────
function AssignmentCard({ assignment, selected, onClick, index }: any) {
  const statusMap: Record<string, { bg: string; fg: string; border: string; label: string }> = {
    completed:   { bg: '#d1fae5', fg: '#065f46', border: '#6ee7b7', label: 'Completed' },
    in_progress: { bg: '#eff6ff', fg: '#1e40af', border: '#bfdbfe', label: 'In Progress' },
    assigned:    { bg: '#fffbeb', fg: '#713f12', border: '#fcd34d', label: 'Assigned' },
    skipped:     { bg: '#f1f5f9', fg: '#64748b', border: '#cbd5e1', label: 'Skipped' },
  }
  const s = statusMap[assignment.status] || statusMap.assigned
  const diffColor = { beginner: '#059669', intermediate: '#d97706', advanced: '#ef4444' }

  return (
    <TiltCard>
      <motion.div
        className={`${glass} p-6 cursor-pointer h-full`}
        style={{
          ...glassStyle,
          background: selected ? 'rgba(236,253,245,0.88)' : glassStyle.background,
          boxShadow: selected
            ? `0 0 0 2px #059669, 0 12px 36px rgba(5,150,105,0.14)`
            : glassStyle.boxShadow,
        }}
        {...fadeUp(0.1 + index * 0.09)}
        onClick={onClick}
        whileHover={{ y: -4 }} transition={{ duration: 0.2 }}
      >
        {/* Accent bar animates on select/hover */}
        <motion.div className="absolute top-0 inset-x-0 h-1 rounded-t-3xl"
          style={{ background: 'linear-gradient(90deg, #059669, #10b981)', transformOrigin: 'left' }}
          initial={{ scaleX: 0 }} animate={{ scaleX: selected ? 1 : 0 }}
          transition={{ duration: 0.4 }} />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-11 h-11 rounded-2xl flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #ecfdf5, #d1fae5)', border: '1.5px solid #6ee7b7' }}>
              <Activity style={{ width: 18, height: 18, color: '#059669' }} />
            </div>
            <div>
              <p className="font-black text-slate-800 text-sm leading-tight"
                style={{ fontFamily: "'Syne', sans-serif" }}>
                {assignment.exercise?.name}
              </p>
              <p className="text-[10px] font-bold mt-0.5 capitalize"
                style={{ color: (diffColor as any)[assignment.exercise?.difficulty] || '#94a3b8' }}>
                {assignment.exercise?.difficulty}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wide px-3 py-1 rounded-full flex-shrink-0"
            style={{ background: s.bg, color: s.fg, border: `1px solid ${s.border}` }}>
            {s.label}
          </span>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed mb-4 line-clamp-2">{assignment.exercise?.description}</p>

        <div className="space-y-2 mb-4">
          {assignment.targetDuration && (
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Duration</span>
              <span className="text-[11px] font-bold text-slate-600">{assignment.targetDuration} min</span>
            </div>
          )}
          {assignment.targetReps && (
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Reps</span>
              <span className="text-[11px] font-bold text-slate-600">{assignment.targetReps}</span>
            </div>
          )}
          {assignment.dueDate && (
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Due</span>
              <span className="text-[11px] font-bold text-slate-600">{new Date(assignment.dueDate).toLocaleDateString()}</span>
            </div>
          )}
        </div>

        {assignment.notes && (
          <div className="rounded-xl px-3 py-2.5 mb-4" style={{ background: 'rgba(241,245,249,0.8)', border: '1px solid rgba(226,232,240,0.7)' }}>
            <p className="text-[11px] text-slate-500 leading-relaxed"><strong className="text-slate-600">Note: </strong>{assignment.notes}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {assignment.exercise?.targetBodyParts.map((part: string, i: number) => (
            <span key={i} className="text-[10px] font-bold px-2.5 py-0.5 rounded-full"
              style={{ background: 'rgba(5,150,105,0.1)', color: '#047857', border: '1px solid rgba(5,150,105,0.2)' }}>
              {part}
            </span>
          ))}
        </div>
      </motion.div>
    </TiltCard>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────
export default function PatientDailyProgress() {
  const { progress } = useStore()
  const { user } = useUser()
  const [selectedTimeframe, setSelectedTimeframe] = useState<'week' | 'month' | 'all'>('week')
  const [todayExerciseTime, setTodayExerciseTime] = useState(0)
  const [isTimerActive, setIsTimerActive] = useState(false)
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [currentPatient, setCurrentPatient] = useState<any>(null)
  const [assignedExercises, setAssignedExercises] = useState<ExerciseAssignment[]>([])
  const [selectedAssignment, setSelectedAssignment] = useState<ExerciseAssignment | null>(null)
  const [dailyProgress, setDailyProgress] = useState<any>(null)

  const { loading: dbLoading, error: dbError, getPatient, getPatientAssignments, getPatientProgress, saveProgress, updateAssignmentStatus, clearError: clearDbError } = useDatabase()
  const { isConnected, sessionId, currentExercise, availableExercises, errors, isAnalyzing, success, score, is_correct, exercise_name, feedback_messages, annotated_frame, individual_scores, videoRef, canvasRef, connect, disconnect, startCamera, stopCamera, startAnalysis, stopAnalysis, changeExercise, clearError } = usePostureAnalysis()

  const userName = user?.firstName || 'Patient'

  useEffect(() => {
    const init = async () => {
      if (!user?.id) return
      try {
        const patient = await getPatient()
        if (patient) {
          setCurrentPatient(patient)
          const assignments = await getPatientAssignments(patient.id)
          setAssignedExercises(assignments)
          const pd = await getPatientProgress(patient.id, 30)
          if (pd) setDailyProgress(pd)
        }
      } catch (e) { console.error(e) }
    }
    init()
  }, [user?.id])

  useEffect(() => {
    let id: NodeJS.Timeout
    if (isTimerActive) id = setInterval(() => setTodayExerciseTime(p => p + 1), 1000)
    return () => clearInterval(id)
  }, [isTimerActive])

  useEffect(() => { connect(); return () => disconnect() }, [])

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
    if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }

  const completedToday = assignedExercises.filter(a => a.status === 'completed' && new Date(a.updatedAt).toDateString() === new Date().toDateString()).length
  const totalAssigned = assignedExercises.filter(a => a.status !== 'skipped').length

  const dailyGoals: DailyGoal[] = [
    { type: 'exercises', target: Math.max(totalAssigned, 3), current: completedToday + (success ? 1 : 0), unit: 'exercises' },
    { type: 'time',      target: 30, current: Math.floor(todayExerciseTime / 60), unit: 'minutes' },
    { type: 'accuracy',  target: 85, current: Math.round((score || dailyProgress?.analytics?.averageAccuracy || 0) * (dailyProgress?.analytics?.averageAccuracy ? 1 : 100)), unit: '%' },
  ]

  const handleStartExercise = async () => {
    try {
      if (!isConnected) await connect()
      await startCamera(); startAnalysis(); setIsTimerActive(true)
      if (selectedAssignment?.status === 'assigned') {
        await updateAssignmentStatus(selectedAssignment.id, 'in_progress')
        setAssignedExercises(prev => prev.map(a => a.id === selectedAssignment.id ? { ...a, status: 'in_progress' as const } : a))
      }
    } catch (e) { console.error(e) }
  }

  const handleStopExercise = () => { stopAnalysis(); stopCamera(); setIsTimerActive(false) }

  const handleCompleteExercise = async () => {
    if (!currentPatient) return
    try {
      const pd = await saveProgress({ patientId: currentPatient.id, exerciseAssignmentId: selectedAssignment?.id, exerciseName: exercise_name || selectedAssignment?.exercise?.name || 'Manual', duration: todayExerciseTime, accuracy: Math.round((score || 0) * 100), score: score || 0, feedback: feedback_messages || [], videoAnalysisData: { individual_scores: individual_scores || {}, pose_landmarks: [], exercise_specific_feedback: feedback_messages || [] } })
      if (pd && selectedAssignment) {
        await updateAssignmentStatus(selectedAssignment.id, 'completed')
        setAssignedExercises(prev => prev.map(a => a.id === selectedAssignment.id ? { ...a, status: 'completed' as const } : a))
        handleStopExercise(); setTodayExerciseTime(0); setSelectedAssignment(null)
      }
    } catch (e) { console.error(e) }
  }

  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Morning'
    if (h < 17) return 'Afternoon'
    return 'Evening'
  })()

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen relative" style={{
      fontFamily: "'DM Sans', sans-serif",
      background: 'linear-gradient(150deg, #f0fdf6 0%, #fafdf7 35%, #fefce8 70%, #fff7ed 100%)',
    }}>
      {/* Google Font */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600;700&display=swap');
        @keyframes shimmer-x { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        .line-clamp-2 { display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden; }
      `}</style>

      <FloatingOrbs />

      {/* Grid texture */}
      <div className="fixed inset-0 pointer-events-none z-0"
        style={{ backgroundImage: 'linear-gradient(rgba(16,185,129,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(16,185,129,0.04) 1px,transparent 1px)', backgroundSize: '52px 52px' }} />

      {/* Shimmer top bar */}
      <div className="fixed top-0 inset-x-0 h-[2px] z-20"
        style={{ background: 'linear-gradient(90deg,transparent,#10b981,#f59e0b,#10b981,transparent)', backgroundSize: '200% 100%', animation: 'shimmer-x 3s linear infinite' }} />

      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 py-14 pb-28">

        {/* ── PAGE HEADER ── */}
        <motion.header className="mb-14 text-center"
          initial="hidden" animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.09 } } }}>

          <motion.div
            variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-5"
            style={{ background: 'linear-gradient(135deg,rgba(16,185,129,0.12),rgba(245,158,11,0.10))', border: '1px solid rgba(16,185,129,0.22)', backdropFilter: 'blur(10px)' }}>
            <motion.span animate={{ rotate: [0, 360] }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}>
              <Calendar style={{ width: 13, height: 13, color: '#059669' }} />
            </motion.span>
            <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: '#059669' }}>
              Daily Progress — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </span>
          </motion.div>

          <motion.h1
            variants={{ hidden: { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } }}
            className="text-5xl md:text-6xl lg:text-7xl font-black text-slate-800 leading-none mb-4"
            style={{ fontFamily: "'Syne',sans-serif", letterSpacing: '-0.04em' }}>
            Good {greeting},{' '}
            <span style={{ background: 'linear-gradient(135deg,#059669,#f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {userName}
            </span>
          </motion.h1>

          <motion.p
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
            className="text-slate-400 text-base max-w-md mx-auto leading-relaxed">
            Track your daily recovery with real-time computer vision analysis and personalised feedback.
          </motion.p>
        </motion.header>

        {/* ═══════════════════════════════
            TODAY'S GOALS — 3 col
        ═══════════════════════════════ */}
        <motion.section className="mb-6" {...fadeUp(0.1)}>
          <SectionHeader icon={Target} label="Today's Goals" accent="#059669" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dailyGoals.map((goal, i) => <GoalCard key={goal.type} goal={goal} index={i} />)}
          </div>
        </motion.section>

        {/* ═══════════════════════════════
            LIVE STATS — 4 col
        ═══════════════════════════════ */}
        <motion.section className="mb-6" {...fadeUp(0.18)}>
          <SectionHeader icon={Activity} label="Live Analysis Statistics" accent="#0891b2" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatMiniCard label="Current Score"   value={`${Math.round((score || 0) * 100)}%`}       Icon={Target}      pct={Math.round((score || 0) * 100)} accent="#059669" delay={0.2} />
            <StatMiniCard label="Form Status"     value={is_correct ? 'Correct ✓' : 'Improving…'}   Icon={CheckCircle} pct={is_correct ? 100 : 52}          accent={is_correct ? '#059669' : '#f59e0b'} delay={0.26} />
            <StatMiniCard label="Connection"      value={isConnected ? 'Live' : 'Offline'}           Icon={isConnected ? Wifi : WifiOff} pct={isConnected ? 100 : 0} accent={isConnected ? '#0891b2' : '#ef4444'} delay={0.32} />
            <StatMiniCard label="Session Time"    value={formatTime(todayExerciseTime)}              Icon={Clock}       pct={Math.min((todayExerciseTime / 1800) * 100, 100)} accent="#7c3aed" delay={0.38} />
          </div>
        </motion.section>

        {/* ═══════════════════════════════
            ASSIGNED EXERCISES
        ═══════════════════════════════ */}
        <motion.section className="mb-6" {...fadeUp(0.26)}>
          <SectionHeader icon={BookOpen} label="Assigned Exercises" accent="#d97706">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold"
              style={{ background: 'rgba(217,119,6,0.1)', color: '#d97706', border: '1px solid rgba(217,119,6,0.2)' }}>
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              {assignedExercises.length} total
            </div>
          </SectionHeader>

          {assignedExercises.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assignedExercises.map((a, i) => (
                <AssignmentCard key={a.id} assignment={a} selected={selectedAssignment?.id === a.id}
                  onClick={() => setSelectedAssignment(a)} index={i} />
              ))}
            </div>
          ) : (
            <motion.div className={`${glass} p-14 text-center`} style={glassStyle} {...fadeUp(0.3)}>
              <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 rounded-2xl"
                style={{ background: 'rgba(148,163,184,0.1)', border: '1.5px solid rgba(148,163,184,0.2)' }}>
                <User style={{ width: 24, height: 24, color: '#94a3b8' }} />
              </div>
              <h3 className="font-black text-slate-700 text-lg mb-2" style={{ fontFamily: "'Syne',sans-serif" }}>No Exercises Assigned Yet</h3>
              <p className="text-slate-400 text-sm max-w-xs mx-auto">Your therapist hasn't assigned any exercises yet. Contact them to get started.</p>
            </motion.div>
          )}
        </motion.section>

        {/* ═══════════════════════════════
            CAMERA / CV SECTION
        ═══════════════════════════════ */}
        <motion.section className="mb-6" {...fadeUp(0.32)}>
          <div className={`${glass} p-7`} style={glassStyle}>
            {/* Shine strip */}
            <div className="absolute top-0 inset-x-0 h-[2px]"
              style={{ background: 'linear-gradient(90deg,transparent,#10b981,#f59e0b,transparent)', backgroundSize: '200% 100%', animation: 'shimmer-x 3s linear infinite' }} />

            <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
              <div className="flex items-center gap-3">
                <motion.div className="flex items-center justify-center w-10 h-10 rounded-2xl"
                  style={{ background: 'rgba(5,150,105,0.12)', border: '1.5px solid rgba(5,150,105,0.25)' }}
                  animate={{ boxShadow: ['0 4px 14px rgba(5,150,105,0.2)', '0 4px 24px rgba(5,150,105,0.45)', '0 4px 14px rgba(5,150,105,0.2)'] }}
                  transition={{ duration: 2.5, repeat: Infinity }}>
                  <Camera style={{ width: 18, height: 18, color: '#059669' }} />
                </motion.div>
                <div>
                  <h2 className="font-black text-slate-800" style={{ fontFamily: "'Syne',sans-serif", fontSize: 18, letterSpacing: '-0.02em' }}>Real-Time Exercise Analysis</h2>
                  <p className="text-xs text-slate-400">Computer vision posture tracking</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Audio */}
                <motion.button onClick={() => setAudioEnabled(!audioEnabled)}
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border-0 cursor-pointer"
                  style={{ background: audioEnabled ? 'rgba(5,150,105,0.1)' : 'rgba(100,116,139,0.08)', color: audioEnabled ? '#059669' : '#64748b' }}>
                  {audioEnabled ? <Volume2 style={{ width: 13, height: 13 }} /> : <VolumeX style={{ width: 13, height: 13 }} />}
                  {audioEnabled ? 'Audio On' : 'Audio Off'}
                </motion.button>
                {/* Start/Stop */}
                <motion.button onClick={isAnalyzing ? handleStopExercise : handleStartExercise}
                  whileHover={{ scale: 1.04, y: -1 }} whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold border-0 cursor-pointer text-white"
                  style={{ background: isAnalyzing ? 'linear-gradient(135deg,#ef4444,#f97316)' : 'linear-gradient(135deg,#059669,#0891b2)', boxShadow: isAnalyzing ? '0 6px 18px -4px rgba(239,68,68,0.4)' : '0 6px 18px -4px rgba(5,150,105,0.4)' }}>
                  {isAnalyzing ? <PauseCircle style={{ width: 14, height: 14 }} /> : <PlayCircle style={{ width: 14, height: 14 }} />}
                  {isAnalyzing ? 'Stop Analysis' : 'Start Analysis'}
                </motion.button>
                {isAnalyzing && selectedAssignment && (
                  <motion.button onClick={handleCompleteExercise}
                    whileHover={{ scale: 1.04, y: -1 }} whileTap={{ scale: 0.96 }}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold border-0 cursor-pointer text-white"
                    style={{ background: 'linear-gradient(135deg,#7c3aed,#6366f1)', boxShadow: '0 6px 18px -4px rgba(124,58,237,0.4)' }}>
                    <CheckCircle style={{ width: 14, height: 14 }} />
                    Complete
                  </motion.button>
                )}
              </div>
            </div>

            {/* Video + Info grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
              {/* Video */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Live Camera Feed</p>
                <div className="relative rounded-2xl overflow-hidden" style={{ background: '#0f172a', aspectRatio: '16/9' }}>
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <canvas ref={canvasRef} className="hidden" />
                  {annotated_frame && (
                    <div className="absolute inset-0">
                      <img src={`data:image/jpeg;base64,${annotated_frame}`} alt="Annotated pose" className="w-full h-full object-cover" />
                    </div>
                  )}
                  {!isAnalyzing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3"
                      style={{ background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(4px)' }}>
                      <Video style={{ width: 36, height: 36, color: 'rgba(255,255,255,0.3)' }} />
                      <p className="text-xs text-white/50 font-medium">Click "Start Analysis" to begin</p>
                    </div>
                  )}
                  {/* Connection pill */}
                  <div className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 rounded-full"
                    style={{ background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(8px)' }}>
                    <motion.div className="w-2 h-2 rounded-full"
                      style={{ background: isConnected ? '#10b981' : '#ef4444' }}
                      animate={isConnected ? { scale: [1, 1.4, 1] } : {}}
                      transition={{ repeat: Infinity, duration: 1.4 }} />
                    <span className="text-[10px] font-bold" style={{ color: isConnected ? '#6ee7b7' : '#fca5a5' }}>
                      {isConnected ? 'Connected' : 'Offline'}
                    </span>
                  </div>
                  {/* Score overlay */}
                  {isAnalyzing && (
                    <motion.div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-xl"
                      style={{ background: 'rgba(5,150,105,0.85)', backdropFilter: 'blur(8px)' }}
                      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                      <span className="text-xs font-black text-white">Score: {Math.round((score || 0) * 100)}%</span>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Exercise info */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Exercise Information</p>
                <div className="rounded-2xl h-full flex flex-col gap-4 overflow-y-auto p-5"
                  style={{ background: 'rgba(241,245,249,0.7)', border: '1.5px solid rgba(226,232,240,0.7)', maxHeight: 280 }}>

                  {selectedAssignment ? (
                    <>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: '#059669' }}>Assigned Exercise</p>
                        <p className="font-black text-slate-800 text-xl mb-1" style={{ fontFamily: "'Syne',sans-serif", letterSpacing: '-0.02em' }}>
                          {selectedAssignment.exercise?.name}
                        </p>
                        <p className="text-xs text-slate-500 leading-relaxed">{selectedAssignment.exercise?.description}</p>
                      </div>
                      {selectedAssignment.exercise?.instructions && (
                        <div className="space-y-2">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Instructions</p>
                          {selectedAssignment.exercise.instructions.map((inst, i) => (
                            <div key={i} className="flex items-start gap-2">
                              <span className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black text-white"
                                style={{ background: 'linear-gradient(135deg,#059669,#10b981)', marginTop: 1 }}>{i + 1}</span>
                              <p className="text-xs text-slate-500 leading-relaxed">{inst}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Current Exercise</p>
                      <p className="font-black text-slate-800 text-xl" style={{ fontFamily: "'Syne',sans-serif" }}>
                        {exercise_name || currentExercise || 'None Selected'}
                      </p>
                      <p className="text-xs text-slate-400 mt-2">Select an assigned exercise above to get started.</p>
                    </div>
                  )}

                  {/* Score bar */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Real-time Score</p>
                      <span className="font-black text-slate-800 text-sm" style={{ fontFamily: "'Syne',sans-serif" }}>
                        {Math.round((score || 0) * 100)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.07)' }}>
                      <motion.div className="h-full rounded-full"
                        style={{ background: 'linear-gradient(90deg,#059669,#10b981)' }}
                        animate={{ width: `${Math.round((score || 0) * 100)}%` }}
                        transition={{ duration: 0.5 }} />
                    </div>
                  </div>

                  {/* Feedback */}
                  <AnimatePresence>
                    {feedback_messages && feedback_messages.length > 0 && (
                      <motion.div className="rounded-xl p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        style={{ background: 'rgba(236,253,245,0.8)', border: '1px solid rgba(110,231,183,0.4)' }}>
                        {feedback_messages.map((msg, i) => (
                          <p key={i} className="text-[11px] leading-relaxed text-emerald-700" style={{ marginBottom: i < feedback_messages.length - 1 ? 3 : 0 }}>{msg}</p>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Joint scores */}
            {individual_scores && Object.keys(individual_scores).length > 0 && (
              <div className="mb-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Individual Joint Scores</p>
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(120px,1fr))' }}>
                  {Object.entries(individual_scores).map(([joint, val]) => (
                    <motion.div key={joint} className="rounded-2xl p-3 text-center"
                      style={{ background: 'rgba(241,245,249,0.8)', border: '1.5px solid rgba(226,232,240,0.7)' }}
                      whileHover={{ y: -2 }}>
                      <p className="text-[10px] text-slate-400 capitalize mb-1">{joint}</p>
                      <p className="font-black text-slate-800 text-xl" style={{ fontFamily: "'Syne',sans-serif" }}>
                        {Math.round((val as number) * 100)}%
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Available exercises */}
            {availableExercises && availableExercises.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Available Exercises</p>
                <div className="flex flex-wrap gap-2">
                  {availableExercises.map((ex, i) => (
                    <motion.button key={i} onClick={() => changeExercise(ex)}
                      whileHover={{ scale: 1.04, y: -1 }} whileTap={{ scale: 0.96 }}
                      className="px-4 py-2 rounded-xl text-xs font-bold border-0 cursor-pointer"
                      style={{ background: ex === currentExercise ? 'linear-gradient(135deg,#059669,#0891b2)' : 'rgba(241,245,249,0.9)', color: ex === currentExercise ? '#fff' : '#475569', boxShadow: ex === currentExercise ? '0 6px 16px -4px rgba(5,150,105,0.4)' : 'none' }}>
                      {ex}
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {/* CV Error */}
            <AnimatePresence>
              {errors && (
                <motion.div className="mt-4 rounded-2xl px-4 py-3 flex items-center justify-between"
                  style={{ background: 'rgba(254,226,226,0.8)', border: '1.5px solid rgba(252,165,165,0.5)' }}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <p className="text-xs text-red-600 font-medium">{errors}</p>
                  <button onClick={clearError} className="text-red-400 hover:text-red-600 font-bold text-sm ml-4 border-0 bg-transparent cursor-pointer">✕</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        {/* ═══════════════════════════════
            TIMER
        ═══════════════════════════════ */}
        <motion.section className="mb-6" {...fadeUp(0.4)}>
          <div className={`${glass} p-7`} style={glassStyle}>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <SectionHeader icon={Timer} label="Exercise Timer" accent="#7c3aed" />
              <div className="flex items-center gap-3">
                <motion.button onClick={() => setIsTimerActive(!isTimerActive)}
                  whileHover={{ scale: 1.04, y: -1 }} whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold border-0 cursor-pointer text-white"
                  style={{ background: isTimerActive ? 'linear-gradient(135deg,#ef4444,#f97316)' : 'linear-gradient(135deg,#7c3aed,#6366f1)', boxShadow: isTimerActive ? '0 6px 18px -4px rgba(239,68,68,0.4)' : '0 6px 18px -4px rgba(124,58,237,0.4)' }}>
                  {isTimerActive ? <PauseCircle style={{ width: 14, height: 14 }} /> : <PlayCircle style={{ width: 14, height: 14 }} />}
                  {isTimerActive ? 'Pause' : 'Start'}
                </motion.button>
                <motion.button onClick={() => setTodayExerciseTime(0)}
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border-0 cursor-pointer"
                  style={{ background: 'rgba(241,245,249,0.9)', color: '#64748b', border: '1.5px solid rgba(226,232,240,0.7)' }}>
                  <RotateCcw style={{ width: 13, height: 13 }} /> Reset
                </motion.button>
              </div>
            </div>

            <div className="text-center py-8">
              <motion.p className="font-black text-slate-800 leading-none mb-3"
                style={{ fontFamily: "'Syne',sans-serif", fontSize: 'clamp(60px,10vw,96px)', letterSpacing: '-0.05em' }}
                animate={isTimerActive ? { scale: [1, 1.008, 1] } : {}}
                transition={{ repeat: Infinity, duration: 1, ease: 'easeInOut' }}>
                {formatTime(todayExerciseTime)}
              </motion.p>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Today's Exercise Time</p>

              {/* Progress towards 30 min */}
              <div className="max-w-xs mx-auto mt-6">
                <div className="flex justify-between text-xs text-slate-400 mb-2">
                  <span>0 min</span>
                  <span>Goal: 30 min</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.07)' }}>
                  <motion.div className="h-full rounded-full"
                    style={{ background: 'linear-gradient(90deg,#7c3aed,#0891b2)' }}
                    animate={{ width: `${Math.min((todayExerciseTime / 1800) * 100, 100)}%` }}
                    transition={{ duration: 0.6 }} />
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* ═══════════════════════════════
            WEEKLY ANALYTICS
        ═══════════════════════════════ */}
        <motion.section className="mb-6" {...fadeUp(0.46)}>
          <div className={`${glass} p-7`} style={glassStyle}>
            <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
              <SectionHeader icon={BarChart3} label="Weekly Analytics" accent="#0891b2" />
              <div className="flex items-center gap-2">
                {(['week', 'month', 'all'] as const).map((t) => (
                  <motion.button key={t} onClick={() => setSelectedTimeframe(t)}
                    whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    className="px-4 py-2 rounded-xl text-[11px] font-bold border-0 cursor-pointer capitalize"
                    style={{
                      background: selectedTimeframe === t ? 'linear-gradient(135deg,#059669,#0891b2)' : 'rgba(241,245,249,0.9)',
                      color: selectedTimeframe === t ? '#fff' : '#64748b',
                      boxShadow: selectedTimeframe === t ? '0 6px 16px -4px rgba(5,150,105,0.35)' : 'none',
                    }}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </motion.button>
                ))}
              </div>
            </div>

            {dailyProgress?.analytics ? (
              <>
                {/* 4 summary stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
                  {[
                    { Icon: TrendingUp, label: 'Total Exercises', value: dailyProgress.analytics.totalExercises,                              accent: '#0891b2', bg: '#ecfeff', border: '#67e8f9' },
                    { Icon: Clock,      label: 'Total Time',      value: `${Math.round(dailyProgress.analytics.totalTime / 60)}m`,             accent: '#059669', bg: '#ecfdf5', border: '#6ee7b7' },
                    { Icon: Star,       label: 'Avg Accuracy',    value: `${Math.round(dailyProgress.analytics.averageAccuracy)}%`,             accent: '#d97706', bg: '#fffbeb', border: '#fcd34d' },
                    { Icon: Target,     label: 'Exercise Types',  value: Object.keys(dailyProgress.analytics.exerciseFrequency).length,         accent: '#7c3aed', bg: '#faf5ff', border: '#e9d5ff' },
                  ].map(({ Icon, label, value, accent, bg, border }, i) => (
                    <TiltCard key={label}>
                      <motion.div className={`${glass} p-5 text-center`} style={glassStyle} {...fadeUp(0.5 + i * 0.07)}>
                        <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full opacity-15"
                          style={{ background: `radial-gradient(circle, ${accent}, transparent)` }} />
                        <div className="flex items-center justify-center w-10 h-10 rounded-2xl mx-auto mb-3"
                          style={{ background: bg, border: `1.5px solid ${border}` }}>
                          <Icon style={{ width: 18, height: 18, color: accent }} />
                        </div>
                        <p className="font-black text-slate-800 text-2xl" style={{ fontFamily: "'Syne',sans-serif", letterSpacing: '-0.03em' }}>
                          <AnimatedNumber target={typeof value === 'number' ? value : parseInt(value)} suffix={typeof value === 'string' && value.endsWith('m') ? 'm' : typeof value === 'string' && value.endsWith('%') ? '%' : ''} />
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">{label}</p>
                      </motion.div>
                    </TiltCard>
                  ))}
                </div>

                {/* Weekly grid */}
                <div className="grid gap-3 mb-7" style={{ gridTemplateColumns: 'repeat(7,1fr)' }}>
                  {dailyProgress.analytics.weeklyProgress.map((week: any, i: number) => (
                    <TiltCard key={i}>
                      <motion.div className="rounded-2xl p-3 text-center" style={{ background: 'rgba(241,245,249,0.7)', border: '1.5px solid rgba(226,232,240,0.7)' }}
                        {...fadeUp(0.55 + i * 0.05)} whileHover={{ y: -3 }}>
                        <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400 mb-2">Wk {i + 1}</p>
                        <p className="font-black text-slate-800 text-lg" style={{ fontFamily: "'Syne',sans-serif" }}>{week.exercises}</p>
                        <p className="text-[9px] text-slate-400 mb-2">sessions</p>
                        <div className="h-1.5 rounded-full overflow-hidden mb-1.5" style={{ background: 'rgba(0,0,0,0.07)' }}>
                          <motion.div className="h-full rounded-full"
                            style={{ background: 'linear-gradient(90deg,#059669,#10b981)' }}
                            initial={{ width: 0 }} animate={{ width: `${Math.round(week.accuracy)}%` }}
                            transition={{ duration: 0.8, delay: 0.6 + i * 0.05 }} />
                        </div>
                        <p className="text-[10px] font-bold text-emerald-600">{Math.round(week.accuracy)}%</p>
                      </motion.div>
                    </TiltCard>
                  ))}
                </div>

                {/* Exercise frequency */}
                {Object.keys(dailyProgress.analytics.exerciseFrequency).length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4">Exercise Frequency</p>
                    <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))' }}>
                      {Object.entries(dailyProgress.analytics.exerciseFrequency).map(([name, count]) => (
                        <TiltCard key={name}>
                          <motion.div className="rounded-2xl p-4 text-center"
                            style={{ background: 'rgba(241,245,249,0.8)', border: '1.5px solid rgba(226,232,240,0.7)' }}
                            whileHover={{ y: -3 }}>
                            <p className="text-xs font-bold text-slate-600 mb-2">{name}</p>
                            <p className="font-black text-3xl" style={{ fontFamily: "'Syne',sans-serif", color: '#059669', letterSpacing: '-0.03em' }}>
                              <AnimatedNumber target={count as number} />
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1">sessions</p>
                          </motion.div>
                        </TiltCard>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-14">
                <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 rounded-2xl"
                  style={{ background: 'rgba(148,163,184,0.1)', border: '1.5px solid rgba(148,163,184,0.2)' }}>
                  <BarChart3 style={{ width: 22, height: 22, color: '#94a3b8' }} />
                </div>
                <h3 className="font-black text-slate-700 text-lg mb-2" style={{ fontFamily: "'Syne',sans-serif" }}>No Data Yet</h3>
                <p className="text-slate-400 text-sm">Complete some exercises to see analytics here.</p>
              </div>
            )}
          </div>
        </motion.section>

        {/* ── DB Error ── */}
        <AnimatePresence>
          {dbError && (
            <motion.div className="rounded-2xl px-5 py-3.5 flex items-center justify-between mb-6"
              style={{ background: 'rgba(254,226,226,0.85)', border: '1.5px solid rgba(252,165,165,0.5)' }}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p className="text-sm text-red-600 font-medium">{dbError}</p>
              <button onClick={clearDbError} className="text-red-400 hover:text-red-600 font-bold text-base ml-4 border-0 bg-transparent cursor-pointer">✕</button>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      <AIChatbot patientId={currentPatient?.id} position="fixed" theme="light" />
    </div>
  )
}