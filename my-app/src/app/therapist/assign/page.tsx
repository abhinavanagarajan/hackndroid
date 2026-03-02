'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion'
import {
  ClipboardList, User, Dumbbell, Target, Clock,
  CheckCircle, Plus, Calendar, ChevronDown, Sparkles, CheckCircle2
} from 'lucide-react'

// ─── Animated Number ───────────────────────────────────────────────────────
function AnimatedNumber({ target, suffix = '', duration = 1000 }: { target: number; suffix?: string; duration?: number }) {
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

// ─── Floating Orbs ─────────────────────────────────────────────────────────
function FloatingOrbs() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {[
        { w: 500, h: 420, x: '-10%', y: '-10%', color: 'rgba(16,185,129,0.08)',  dur: 18, delay: 0 },
        { w: 380, h: 380, x: '74%',  y: '5%',   color: 'rgba(245,158,11,0.07)',  dur: 22, delay: 3 },
        { w: 300, h: 300, x: '48%',  y: '54%',  color: 'rgba(99,102,241,0.06)',  dur: 17, delay: 5 },
        { w: 220, h: 220, x: '5%',   y: '60%',  color: 'rgba(20,184,166,0.08)',  dur: 25, delay: 1 },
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
function SectionHeader({ icon: Icon, label, accent = '#059669' }: { icon: any; label: string; accent?: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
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
  )
}

// ─── Styled Select ─────────────────────────────────────────────────────────
function StyledSelect({ label, icon: Icon, value, onChange, options, placeholder, accent = '#059669' }: any) {
  const [focused, setFocused] = useState(false)
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2.5">{label}</p>
      <div className="relative">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
          <Icon style={{ width: 15, height: 15, color: focused ? accent : '#94a3b8', transition: 'color 0.2s' }} />
        </div>
        <select value={value} onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          className="w-full appearance-none rounded-2xl text-sm font-medium cursor-pointer"
          style={{
            paddingLeft: 42, paddingRight: 40, paddingTop: 13, paddingBottom: 13,
            background: focused ? `${accent}08` : 'rgba(255,255,255,0.85)',
            border: `1.5px solid ${focused ? accent : 'rgba(226,232,240,0.9)'}`,
            color: value ? '#0f172a' : '#94a3b8',
            outline: 'none',
            boxShadow: focused ? `0 0 0 3px ${accent}18` : 'none',
            fontFamily: "'DM Sans', sans-serif",
            transition: 'all 0.2s',
          }}>
          <option value="">{placeholder}</option>
          {options.map((o: any) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ width: 14, height: 14, color: '#94a3b8' }} />
      </div>
    </div>
  )
}

// ─── Stepper Input ─────────────────────────────────────────────────────────
function StepperInput({ label, value, onChange, min, max, unit, accent = '#059669' }: any) {
  const [focused, setFocused] = useState(false)
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2.5">{label}</p>
      <div className="flex items-center overflow-hidden rounded-2xl"
        style={{
          background: focused ? `${accent}06` : 'rgba(255,255,255,0.85)',
          border: `1.5px solid ${focused ? accent : 'rgba(226,232,240,0.9)'}`,
          boxShadow: focused ? `0 0 0 3px ${accent}18` : 'none',
          transition: 'all 0.2s',
        }}>
        <motion.button whileTap={{ scale: 0.88 }} onClick={() => onChange(Math.max(min, value - 1))}
          className="flex items-center justify-center w-12 border-0 bg-transparent cursor-pointer text-slate-400 hover:text-slate-600"
          style={{ height: 46, fontSize: 22, fontWeight: 300, flexShrink: 0 }}>
          −
        </motion.button>
        <div className="flex-1 flex items-center justify-center gap-1.5">
          <input type="number" min={min} max={max} value={value}
            onChange={e => onChange(Math.min(max, Math.max(min, parseInt(e.target.value) || min)))}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            className="border-0 bg-transparent text-center font-black text-slate-800"
            style={{ width: 52, fontSize: 22, letterSpacing: '-0.03em', fontFamily: "'Syne', sans-serif", outline: 'none', MozAppearance: 'textfield' }} />
          {unit && <span className="text-xs font-bold text-slate-400">{unit}</span>}
        </div>
        <motion.button whileTap={{ scale: 0.88 }} onClick={() => onChange(Math.min(max, value + 1))}
          className="flex items-center justify-center w-12 border-0 bg-transparent cursor-pointer font-light"
          style={{ height: 46, fontSize: 22, color: accent, flexShrink: 0 }}>
          +
        </motion.button>
      </div>
    </div>
  )
}

// ─── Recent Row ────────────────────────────────────────────────────────────
function RecentRow({ row, index, highlight = false }: { row: any; index: number; highlight?: boolean }) {
  const avatarGradients = [
    'linear-gradient(135deg,#059669,#10b981)',
    'linear-gradient(135deg,#0891b2,#06b6d4)',
    'linear-gradient(135deg,#d97706,#f59e0b)',
  ]
  return (
    <motion.tr
      initial={{ opacity: 0, x: highlight ? -20 : -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ delay: highlight ? 0 : 0.35 + index * 0.07, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="group"
      style={{ background: highlight ? 'rgba(5,150,105,0.04)' : 'transparent', transition: 'background 0.2s' }}>
      <td style={{ padding: '14px 16px' }}>
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-xl flex-shrink-0"
            style={{ background: highlight ? 'linear-gradient(135deg,#059669,#10b981)' : avatarGradients[index % 3] }}>
            <span className="text-[11px] font-black text-white">
              {row.patient.split(' ').map((n: string) => n[0]).join('')}
            </span>
          </div>
          <span className="text-sm font-bold text-slate-700">{row.patient}</span>
        </div>
      </td>
      <td style={{ padding: '14px 16px' }}>
        <span className="text-sm font-medium text-slate-600">{row.exercise}</span>
      </td>
      <td style={{ padding: '14px 16px' }}>
        <span className="font-black text-slate-800" style={{ fontFamily: "'Syne', sans-serif", fontSize: 15 }}>
          {row.sets} × {row.reps}
        </span>
      </td>
      <td style={{ padding: '14px 16px' }}>
        <div className="flex items-center gap-1.5">
          <Clock style={{ width: 11, height: 11, color: '#94a3b8' }} />
          <span className="text-sm text-slate-500">{row.duration}</span>
        </div>
      </td>
      <td style={{ padding: '14px 16px' }}>
        <div className="flex items-center gap-1.5">
          <Calendar style={{ width: 11, height: 11, color: '#94a3b8' }} />
          <span className="text-sm text-slate-500">{row.date}</span>
        </div>
      </td>
      <td style={{ padding: '14px 16px' }}>
        <motion.span
          className="text-[10px] font-bold uppercase tracking-wide px-3 py-1 rounded-full"
          style={{
            background: highlight ? '#d1fae5' : 'rgba(5,150,105,0.1)',
            color: '#047857',
            border: `1px solid ${highlight ? '#6ee7b7' : 'rgba(5,150,105,0.2)'}`,
          }}
          animate={highlight ? { scale: [1, 1.06, 1] } : {}}
          transition={{ duration: 2, repeat: Infinity }}>
          {highlight ? '✓ Just Assigned' : 'Assigned'}
        </motion.span>
      </td>
    </motion.tr>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────
export default function TherapistAssign() {
  const [selectedPatient, setSelectedPatient] = useState('')
  const [selectedExercise, setSelectedExercise] = useState('')
  const [sets, setSets] = useState(3)
  const [reps, setReps] = useState(10)
  const [duration, setDuration] = useState(30)
  const [submitted, setSubmitted] = useState(false)
  const [assignCount, setAssignCount] = useState(0)

  const patients = [
    { id: '1', name: 'Monish Kumar' },
    { id: '2', name: 'Smitha Rao' },
    { id: '3', name: 'Andrew Lee' },
  ]
  const exercises = [
    { id: '1', name: 'Arm Curls' },
    { id: '2', name: 'Shoulder Press' },
    { id: '3', name: 'Leg Raises' },
    { id: '4', name: 'Knee Bends' },
  ]
  const recentRows = [
    { patient: 'Monish Kumar',  exercise: 'Arm Curls',     sets: 3, reps: 10, duration: '30s', date: '2024-05-05' },
    { patient: 'Smitha Rao',   exercise: 'Shoulder Press', sets: 3, reps: 12, duration: '45s', date: '2024-05-04' },
    { patient: 'Andrew Lee',   exercise: 'Leg Raises',     sets: 4, reps: 15, duration: '60s', date: '2024-05-03' },
  ]

  const canAssign = selectedPatient && selectedExercise
  const patientName  = patients.find(p => p.id === selectedPatient)?.name
  const exerciseName = exercises.find(e => e.id === selectedExercise)?.name

  const handleAssign = () => {
    if (!canAssign) return
    setSubmitted(true)
    setAssignCount(c => c + 1)
    setTimeout(() => setSubmitted(false), 3000)
  }

  return (
    <div className="min-h-screen relative" style={{
      fontFamily: "'DM Sans', sans-serif",
      background: 'linear-gradient(150deg, #f0fdf6 0%, #fafdf7 35%, #fefce8 70%, #fff7ed 100%)',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600;700&display=swap');
        @keyframes shimmer-x { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; }
        input[type=number] { -moz-appearance: textfield; }
      `}</style>

      <FloatingOrbs />

      {/* Grid texture */}
      <div className="fixed inset-0 pointer-events-none z-0"
        style={{ backgroundImage: 'linear-gradient(rgba(16,185,129,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(16,185,129,0.04) 1px,transparent 1px)', backgroundSize: '52px 52px' }} />

      {/* Shimmer bar */}
      <div className="fixed top-0 inset-x-0 h-[2px] z-20"
        style={{ background: 'linear-gradient(90deg,transparent,#10b981,#f59e0b,#10b981,transparent)', backgroundSize: '200% 100%', animation: 'shimmer-x 3s linear infinite' }} />

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-14 pb-28">

        {/* ── PAGE HEADER ── */}
        <motion.header className="mb-12"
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
              Therapist Portal
            </span>
          </motion.div>

          <motion.h1
            variants={{ hidden: { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } } }}
            className="font-black text-slate-800 leading-none mb-4"
            style={{ fontFamily: "'Syne',sans-serif", fontSize: 'clamp(42px,7vw,64px)', letterSpacing: '-0.04em' }}>
            Assign{' '}
            <span style={{ background: 'linear-gradient(135deg,#059669,#f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Exercises
            </span>
          </motion.h1>

          <motion.p
            variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
            className="text-slate-400 text-base leading-relaxed max-w-sm">
            Select a patient and configure their exercise parameters to build a personalised rehabilitation plan.
          </motion.p>
        </motion.header>

        {/* ═══════════════════════════════
            ASSIGNMENT FORM
        ═══════════════════════════════ */}
        <motion.div className={`${glass} p-7 mb-4`} style={glassStyle} {...fadeUp(0.18)}>
          {/* Shimmer top strip */}
          <div className="absolute top-0 inset-x-0 h-[2px]"
            style={{ background: 'linear-gradient(90deg,transparent,#10b981,#f59e0b,transparent)', backgroundSize: '200% 100%', animation: 'shimmer-x 3s linear infinite' }} />

          <SectionHeader icon={ClipboardList} label="New Assignment" accent="#059669" />

          {/* Patient + Exercise selects */}
          <div className="grid grid-cols-2 gap-4 mb-5">
            <StyledSelect label="Patient"  icon={User}     value={selectedPatient}  onChange={setSelectedPatient}  options={patients}  placeholder="Choose a patient"  accent="#059669" />
            <StyledSelect label="Exercise" icon={Dumbbell} value={selectedExercise} onChange={setSelectedExercise} options={exercises} placeholder="Choose an exercise" accent="#0891b2" />
          </div>

          {/* Preview pill */}
          <AnimatePresence>
            {selectedPatient && selectedExercise && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }} animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -8, height: 0 }} transition={{ duration: 0.3 }}
                className="mb-5">
                <div className="flex items-center gap-3 px-4 py-3 rounded-2xl"
                  style={{ background: 'rgba(5,150,105,0.08)', border: '1.5px solid rgba(5,150,105,0.2)' }}>
                  <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1.6, repeat: Infinity }}>
                    <CheckCircle2 style={{ width: 15, height: 15, color: '#059669', flexShrink: 0 }} />
                  </motion.div>
                  <p className="text-[12px] text-emerald-800">
                    Assigning <strong className="font-black">{exerciseName}</strong> to{' '}
                    <strong className="font-black">{patientName}</strong>
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Steppers */}
          <div className="grid grid-cols-3 gap-4 mb-7">
            <StepperInput label="Sets"     value={sets}     onChange={setSets}     min={1}  max={10}  accent="#059669" />
            <StepperInput label="Reps"     value={reps}     onChange={setReps}     min={1}  max={50}  accent="#0891b2" />
            <StepperInput label="Duration" value={duration} onChange={setDuration} min={10} max={300} unit="s" accent="#d97706" />
          </div>

          {/* Parameter summary chips */}
          <div className="flex items-center gap-3 mb-7 flex-wrap">
            {[
              { label: 'Sets', val: sets,    unit: '',  color: '#059669', bg: '#ecfdf5', border: '#6ee7b7' },
              { label: 'Reps', val: reps,    unit: '',  color: '#0891b2', bg: '#ecfeff', border: '#67e8f9' },
              { label: 'Time', val: duration, unit: 's', color: '#d97706', bg: '#fffbeb', border: '#fcd34d' },
            ].map(chip => (
              <div key={chip.label} className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold"
                style={{ background: chip.bg, border: `1.5px solid ${chip.border}`, color: chip.color }}>
                <span>{chip.label}</span>
                <span className="font-black" style={{ fontFamily: "'Syne',sans-serif", fontSize: 15 }}>
                  {chip.val}{chip.unit}
                </span>
              </div>
            ))}
          </div>

          {/* Submit */}
          <motion.button onClick={handleAssign} disabled={!canAssign}
            whileHover={canAssign ? { scale: 1.02, y: -2 } : {}} whileTap={canAssign ? { scale: 0.97 } : {}}
            className="w-full flex items-center justify-center gap-3 rounded-2xl font-black text-sm border-0"
            style={{
              padding: '15px 24px',
              background: canAssign ? 'linear-gradient(135deg,#059669,#0891b2)' : 'rgba(148,163,184,0.2)',
              color: canAssign ? '#fff' : '#94a3b8',
              cursor: canAssign ? 'pointer' : 'not-allowed',
              boxShadow: canAssign ? '0 10px 28px -6px rgba(5,150,105,0.45)' : 'none',
              fontFamily: "'Syne',sans-serif",
              letterSpacing: '-0.01em',
              transition: 'all 0.3s',
            }}>
            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.span key="done" className="flex items-center gap-2"
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                  <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 0.5 }}>
                    <CheckCircle style={{ width: 18, height: 18 }} />
                  </motion.span>
                  Exercise Assigned!
                </motion.span>
              ) : (
                <motion.span key="idle" className="flex items-center gap-2"
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                  <Plus style={{ width: 18, height: 18 }} />
                  Assign Exercise
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </motion.div>

        {/* ═══════════════════════════════
            SUMMARY STAT CHIPS — 3 col
        ═══════════════════════════════ */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          {[
            { label: 'Total Assigned',  value: recentRows.length + assignCount, icon: ClipboardList, accent: '#0891b2', bg: '#ecfeff', border: '#67e8f9' },
            { label: 'Patients Active', value: 3,                               icon: User,          accent: '#059669', bg: '#ecfdf5', border: '#6ee7b7' },
            { label: 'Exercises Today', value: 1 + assignCount,                 icon: Dumbbell,      accent: '#7c3aed', bg: '#faf5ff', border: '#e9d5ff' },
          ].map(({ label, value, icon: Icon, accent, bg, border }, i) => (
            <TiltCard key={label}>
              <motion.div className={`${glass} p-5 flex items-center gap-4`} style={glassStyle} {...fadeUp(0.28 + i * 0.07)}>
                <motion.div className="absolute top-0 inset-x-0 h-1 rounded-t-3xl"
                  style={{ background: accent, transformOrigin: 'left' }}
                  initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                  transition={{ duration: 0.65, delay: 0.3 + i * 0.07 }} />
                <div className="absolute -right-5 -bottom-5 w-20 h-20 rounded-full opacity-10"
                  style={{ background: `radial-gradient(circle, ${accent}, transparent)` }} />
                <div className="flex items-center justify-center w-11 h-11 rounded-2xl flex-shrink-0"
                  style={{ background: bg, border: `1.5px solid ${border}` }}>
                  <Icon style={{ width: 18, height: 18, color: accent }} />
                </div>
                <div>
                  <p className="font-black text-slate-800 leading-none"
                    style={{ fontFamily: "'Syne',sans-serif", fontSize: 32, letterSpacing: '-0.04em' }}>
                    <AnimatedNumber target={value} />
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{label}</p>
                </div>
              </motion.div>
            </TiltCard>
          ))}
        </div>

        {/* ═══════════════════════════════
            RECENT ASSIGNMENTS TABLE
        ═══════════════════════════════ */}
        <motion.div className={`${glass} p-7`} style={glassStyle} {...fadeUp(0.36)}>
          {/* Blue-purple shimmer strip for visual variety */}
          <div className="absolute top-0 inset-x-0 h-[2px]"
            style={{ background: 'linear-gradient(90deg,transparent,#7c3aed,#0891b2,transparent)', backgroundSize: '200% 100%', animation: 'shimmer-x 3s linear infinite' }} />

          <SectionHeader icon={ClipboardList} label="Recent Assignments" accent="#7c3aed" />

          <div className="overflow-x-auto rounded-2xl" style={{ border: '1.5px solid rgba(226,232,240,0.6)' }}>
            <table className="w-full" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid rgba(226,232,240,0.7)', background: 'rgba(241,245,249,0.6)' }}>
                  {['Patient', 'Exercise', 'Sets × Reps', 'Duration', 'Date', 'Status'].map(h => (
                    <th key={h} className="text-left text-[10px] font-bold uppercase tracking-widest text-slate-400"
                      style={{ padding: '12px 16px' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentRows.map((row, i) => (
                  <RecentRow key={i} row={row} index={i} />
                ))}

                <AnimatePresence>
                  {submitted && (
                    <RecentRow
                      key="new"
                      row={{ patient: patientName!, exercise: exerciseName!, sets, reps, duration: `${duration}s`, date: new Date().toISOString().split('T')[0] }}
                      index={recentRows.length}
                      highlight />
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {/* Empty state */}
          {recentRows.length === 0 && !submitted && (
            <div className="text-center py-12">
              <div className="flex items-center justify-center w-12 h-12 rounded-2xl mx-auto mb-3"
                style={{ background: 'rgba(148,163,184,0.1)', border: '1.5px solid rgba(148,163,184,0.2)' }}>
                <ClipboardList style={{ width: 20, height: 20, color: '#94a3b8' }} />
              </div>
              <p className="font-black text-slate-600 text-base mb-1" style={{ fontFamily: "'Syne',sans-serif" }}>No Assignments Yet</p>
              <p className="text-slate-400 text-sm">Assign an exercise above to get started.</p>
            </div>
          )}
        </motion.div>

      </div>
    </div>
  )
}