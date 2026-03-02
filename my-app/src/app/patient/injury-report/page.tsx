'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence, useMotionValue, useSpring } from 'framer-motion'
import { ArrowRight, Brain, Target, Clock, FileText, Sparkles, Heart, Award, Upload, CheckCircle, Activity, Zap } from 'lucide-react'

// ─── Styles ───────────────────────────────────────────────────────────────────
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700;9..40,800&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: #dbeafe; }

    @keyframes shimmer {
      0%   { background-position: -300% center; }
      100% { background-position:  300% center; }
    }

    .shimmer-text {
      background: linear-gradient(100deg, #111 0%, #111 28%, #ea580c 48%, #f97316 52%, #111 72%, #111 100%);
      background-size: 300% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: shimmer 5s linear infinite;
    }

    @keyframes grain {
      0%,100%{ transform:translate(0,0) }
      20%    { transform:translate(-1%,-2%) }
      40%    { transform:translate(2%, 1%) }
      60%    { transform:translate(-2%, 3%) }
      80%    { transform:translate(1%,-1%) }
    }
    .grain::before {
      content: '';
      position: fixed;
      inset: -60%;
      width: 220%;
      height: 220%;
      pointer-events: none;
      z-index: 999;
      opacity: 0.025;
      animation: grain 9s steps(8) infinite;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E");
    }
  `}</style>
)

// ─── Floating Orbs ────────────────────────────────────────────────────────────
function FloatingOrbs() {
  const orbs = [
    { w: 560, h: 560, top: '-15%', left: '-14%',  color: 'rgba(147,197,253,0.35)', dur: 15 },
    { w: 420, h: 420, top:  '58%', right: '-10%', color: 'rgba(196,181,253,0.25)', dur: 20 },
    { w: 300, h: 300, top:  '28%', left:  '62%',  color: 'rgba(167,243,208,0.20)', dur: 13 },
  ]
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {orbs.map((o, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-3xl"
          style={{ width: o.w, height: o.h, top: o.top, left: o.left, right: o.right, background: o.color }}
          animate={{ y: [-22, 22, -22], x: [-9, 9, -9] }}
          transition={{ duration: o.dur, repeat: Infinity, ease: 'easeInOut', delay: i * 2.5 }}
        />
      ))}
    </div>
  )
}

// ─── Magnetic Button ──────────────────────────────────────────────────────────
function MagneticButton({ children, onClick, className }) {
  const ref = useRef(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 180, damping: 18 })
  const sy = useSpring(y, { stiffness: 180, damping: 18 })

  return (
    <motion.button
      ref={ref}
      style={{ x: sx, y: sy }}
      onMouseMove={(e) => {
        const r = ref.current.getBoundingClientRect()
        x.set((e.clientX - r.left - r.width  / 2) * 0.28)
        y.set((e.clientY - r.top  - r.height / 2) * 0.28)
      }}
      onMouseLeave={() => { x.set(0); y.set(0) }}
      onClick={onClick}
      className={className}
      whileTap={{ scale: 0.95 }}
    >
      {children}
    </motion.button>
  )
}

// ─── Animated Counter ─────────────────────────────────────────────────────────
function Counter({ to, duration = 0.85 }) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    let cur = 0
    const step = to / (duration * 60)
    const id = setInterval(() => {
      cur += step
      if (cur >= to) { setVal(to); clearInterval(id) }
      else setVal(Math.floor(cur))
    }, 1000 / 60)
    return () => clearInterval(id)
  }, [to, duration])
  return <>{val}</>
}

// ─── Confidence Arc ───────────────────────────────────────────────────────────
function ConfidenceArc({ pct, delay = 0 }) {
  const R    = 18
  const circ = 2 * Math.PI * R
  return (
    <div className="relative w-12 h-12 flex-shrink-0">
      <svg viewBox="0 0 44 44" className="w-full h-full" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="22" cy="22" r={R} fill="none" stroke="#f0f0f0" strokeWidth="3" />
        <motion.circle
          cx="22" cy="22" r={R}
          fill="none" stroke="#ea580c" strokeWidth="3" strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - (circ * pct) / 100 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span style={{ fontSize: 9, fontWeight: 700, color: '#374151' }}>{pct}%</span>
      </div>
    </div>
  )
}

// ─── Upload Zone ──────────────────────────────────────────────────────────────
function UploadZone({ onUpload, isUploading }) {
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState(null)

  const handle = (file) => {
    if (!file || isUploading) return
    setFileName(file.name)
    onUpload(file)
  }

  return (
    <motion.label
      htmlFor="file-input"
      className="relative block cursor-pointer select-none"
      whileHover="hov"
      initial="idle"
      animate={dragging ? 'hov' : 'idle'}
    >
      <input
        id="file-input" type="file" className="sr-only"
        accept=".pdf,.png,.jpg,.jpeg"
        onChange={(e) => handle(e.target.files?.[0])}
        disabled={isUploading}
      />

      {/* Dashed border overlay */}
      <motion.div
        className="absolute inset-0 rounded-2xl"
        variants={{ idle: { borderColor: '#e5e7eb' }, hov: { borderColor: '#f97316' } }}
        style={{ border: '1.5px dashed #e5e7eb', borderRadius: 16, pointerEvents: 'none' }}
        transition={{ duration: 0.18 }}
      />

      <motion.div
        className="relative rounded-2xl flex flex-col items-center justify-center gap-4 py-14 px-8"
        variants={{ idle: { backgroundColor: '#ffffff' }, hov: { backgroundColor: '#fffaf7' } }}
        onDragOver={(e)  => { e.preventDefault(); setDragging(true)  }}
        onDragLeave={()  => setDragging(false)}
        onDrop={(e)      => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files[0]) }}
      >
        <motion.div
          className="w-14 h-14 rounded-2xl bg-orange-50 flex items-center justify-center"
          variants={{ idle: { y: 0, scale: 1 }, hov: { y: -6, scale: 1.06, backgroundColor: '#fff7ed' } }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
        >
          <Upload className="w-6 h-6 text-orange-500" />
        </motion.div>

        <div className="text-center">
          <p className="text-sm font-semibold text-gray-800 mb-1">
            {fileName ?? 'Drop your file or click to browse'}
          </p>
          <p className="text-xs text-gray-400">PDF, PNG or JPG — up to 20 MB</p>
        </div>

        <div className="flex items-center gap-2">
          {['PDF', 'PNG', 'JPG'].map((t) => (
            <span key={t} style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em' }}
              className="text-gray-400 bg-gray-100 border border-gray-200 px-2 py-0.5 rounded">
              {t}
            </span>
          ))}
        </div>
      </motion.div>
    </motion.label>
  )
}

// ─── Analysis Screen ──────────────────────────────────────────────────────────
function AnalyzingScreen() {
  const steps = [
    'Reading medical data',
    'Mapping injury patterns',
    'Selecting optimal exercises',
    'Calibrating difficulty',
  ]
  const [active, setActive] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setActive((s) => Math.min(s + 1, steps.length - 1)), 680)
    return () => clearInterval(id)
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-sm"
      style={{ padding: '56px 48px' }}
    >
      {/* Pulse rings */}
      <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute rounded-full border border-orange-100"
            initial={{ width: 80, height: 80, opacity: 0.6 }}
            animate={{ width: 80 + (i + 1) * 110, height: 80 + (i + 1) * 110, opacity: 0 }}
            transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.6, ease: 'easeOut' }}
          />
        ))}
      </div>

      {/* Content — centred column */}
      <div className="relative flex flex-col items-center text-center" style={{ gap: 28 }}>

        {/* Brain + orbit */}
        <div className="relative" style={{ width: 72, height: 72 }}>
          <motion.div
            className="w-full h-full rounded-2xl bg-gray-900 flex items-center justify-center"
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
          >
            <Brain className="w-8 h-8 text-white" />
          </motion.div>
          {/* Orbiting dot */}
          <motion.div
            style={{
              position: 'absolute', width: 10, height: 10,
              top: '50%', left: '50%',
              marginTop: -5, marginLeft: -5,
              background: '#ea580c', borderRadius: '50%',
              transformOrigin: '5px -32px',
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
          />
        </div>

        <div>
          <h3 style={{ fontFamily: 'Instrument Serif, serif', fontStyle: 'italic', fontSize: 28, letterSpacing: '-0.02em', color: '#111827', marginBottom: 8 }}>
            Analysing your report
          </h3>
          <p className="text-sm text-gray-400" style={{ maxWidth: 280, margin: '0 auto' }}>
            Our model is reviewing your diagnosis and building your recovery plan.
          </p>
        </div>

        {/* Steps */}
        <div style={{ width: '100%', maxWidth: 280, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {steps.map((step, i) => (
            <motion.div
              key={step}
              className="flex items-center"
              style={{ gap: 12, opacity: i <= active ? 1 : 0.22 }}
              animate={{ opacity: i <= active ? 1 : 0.22 }}
              transition={{ duration: 0.35 }}
            >
              <AnimatePresence mode="wait">
                {i < active ? (
                  <motion.div key="done"
                    initial={{ scale: 0 }} animate={{ scale: 1 }}
                    className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                    <CheckCircle className="w-3 h-3 text-white" />
                  </motion.div>
                ) : i === active ? (
                  <motion.div key="spin"
                    className="flex-shrink-0 w-5 h-5 rounded-full border-2 border-orange-500"
                    style={{ borderTopColor: 'transparent' }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.75, repeat: Infinity, ease: 'linear' }}
                  />
                ) : (
                  <div key="wait" className="flex-shrink-0 w-5 h-5 rounded-full border-2 border-gray-200" />
                )}
              </AnimatePresence>
              <span style={{ fontSize: 13, fontWeight: i <= active ? 500 : 400, color: i <= active ? '#1f2937' : '#9ca3af' }}>
                {step}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Progress bar */}
        <div style={{ width: '100%', maxWidth: 280, height: 3, backgroundColor: '#f3f4f6', borderRadius: 999, overflow: 'hidden' }}>
          <motion.div
            style={{ height: '100%', background: 'linear-gradient(to right,#ea580c,#f97316)', borderRadius: 999 }}
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 3.0, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>
    </motion.div>
  )
}

// ─── Exercise Card ────────────────────────────────────────────────────────────
function ExerciseCard({ exercise, index }) {
  const [hovered, setHovered] = useState(false)
  const stats = [
    { label: 'Sets',    value: exercise.sets,     unit: '',  icon: Target,   bg: '#eff6ff', fg: '#2563eb' },
    { label: 'Reps',    value: exercise.reps,     unit: '',  icon: Activity, bg: '#f5f3ff', fg: '#7c3aed' },
    { label: 'Seconds', value: exercise.duration, unit: 's', icon: Clock,    bg: '#fffbeb', fg: '#d97706' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.08 + index * 0.1, ease: [0.22, 1, 0.36, 1] }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
    >
      <motion.div
        className="bg-white border border-gray-100 rounded-2xl overflow-hidden"
        animate={{
          y: hovered ? -3 : 0,
          boxShadow: hovered
            ? '0 16px 48px rgba(0,0,0,0.08)'
            : '0 1px 3px rgba(0,0,0,0.04)',
        }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      >
        {/* Top colour strip */}
        <motion.div
          style={{ height: 3, background: 'linear-gradient(to right, #ea580c, #f97316)', transformOrigin: 'left' }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.6, delay: 0.2 + index * 0.1, ease: [0.22, 1, 0.36, 1] }}
        />

        <div style={{ padding: '24px 28px' }}>
          {/* Header row */}
          <div className="flex items-start justify-between" style={{ marginBottom: 20, gap: 12 }}>
            <div>
              <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', color: '#ea580c', textTransform: 'uppercase', marginBottom: 5 }}>
                Exercise {String(index + 1).padStart(2, '0')}
              </p>
              <h3 style={{ fontFamily: 'Instrument Serif, serif', fontSize: 20, letterSpacing: '-0.01em', color: '#111827', lineHeight: 1.2 }}>
                {exercise.name}
              </h3>
            </div>
            <ConfidenceArc pct={Math.round(exercise.confidence * 100)} delay={0.3 + index * 0.1} />
          </div>

          {/* Stats row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            {stats.map(({ label, value, unit, icon: Icon, bg, fg }, si) => (
              <motion.div
                key={label}
                style={{ background: bg, borderRadius: 12, padding: '14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + index * 0.1 + si * 0.07 }}
                whileHover={{ scale: 1.04 }}
              >
                <Icon style={{ width: 15, height: 15, color: fg }} />
                <div>
                  <p style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#9ca3af', marginBottom: 2 }}>
                    {label}
                  </p>
                  <p style={{ fontSize: 22, fontWeight: 800, color: '#111827', lineHeight: 1 }}>
                    <Counter to={value} />{unit}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Mock data (names must match store exercise titles for correct "Start Exercise" routing) ───
const MOCK = [
  { name: 'Squat',            sets: 3, reps: 15, duration: 60, confidence: 0.94 },
  { name: 'Shoulder Raise',   sets: 3, reps: 12, duration: 40, confidence: 0.88 },
  { name: 'Standing Balance', sets: 4, reps: 10, duration: 60, confidence: 0.81 },
]

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function InjuryReportPage() {
  const router = useRouter()
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [recommendations, setRecommendations] = useState([])
  const [done, setDone] = useState(false)

  const handleUpload = async (file) => {
    setIsAnalyzing(true)
    await new Promise((r) => setTimeout(r, 3200))
    setRecommendations(MOCK)
    try {
      localStorage.setItem('exerciseRecommendations', JSON.stringify(MOCK))
    } catch (_) {}
    setIsAnalyzing(false)
    setDone(true)
  }

  return (
    <div
      className="grain min-h-screen"
      style={{ fontFamily: 'DM Sans, sans-serif', position: 'relative', background: '#dbeafe' }}
    >
      <GlobalStyles />
      <FloatingOrbs />

      {/* Top accent stripe */}
      <motion.div
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, height: 2,
          background: 'linear-gradient(to right, transparent, #f97316, transparent)',
          zIndex: 50, transformOrigin: 'left',
        }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      />

      {/* Page wrapper — centred, max width, consistent horizontal padding */}
      <div style={{ position: 'relative', zIndex: 1, maxWidth: 680, margin: '0 auto', padding: '80px 32px 80px' }}>

        {/* ── HEADER ── */}
        <motion.header
          style={{ marginBottom: 52 }}
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.09 } } }}
        >
          {/* Label */}
          <motion.div
            variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}
            className="flex items-center"
            style={{ gap: 10, marginBottom: 24 }}
          >
            <motion.div
              style={{ width: 32, height: 32, borderRadius: 10, background: '#fff7ed', border: '1px solid #fed7aa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              whileHover={{ rotate: 14, scale: 1.1 }}
              transition={{ type: 'spring', stiffness: 380 }}
            >
              <Heart style={{ width: 15, height: 15, color: '#ea580c' }} />
            </motion.div>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', color: '#9ca3af', textTransform: 'uppercase' }}>
              Recovery Intelligence
            </span>
          </motion.div>

          {/* Heading */}
          <motion.h1
            variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } } }}
            style={{ fontFamily: 'Instrument Serif, serif', fontSize: 'clamp(48px, 8vw, 68px)', letterSpacing: '-0.03em', lineHeight: 1.04, color: '#111827', marginBottom: 18 }}
          >

            Injury<br />
            <span className="shimmer-text">Assessment</span>
          </motion.h1>

          {/* Subtext */}
          <motion.p
            variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
            style={{ fontSize: 16, color: '#6b7280', lineHeight: 1.65, maxWidth: 340 }}
          >
            Upload your medical report. Our AI will build a recovery plan precisely for you.
          </motion.p>
        </motion.header>

        {/* ── CONTENT ── */}
        <AnimatePresence mode="wait">

          {/* Upload state */}
          {!isAnalyzing && !done && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              {/* Upload card */}
              <div style={{ background: '#fff', border: '1px solid #f3f4f6', borderRadius: 24, padding: '32px 32px' }}>
                <div className="flex items-center" style={{ gap: 12, marginBottom: 24 }}>
                  <div style={{ width: 36, height: 36, background: '#f9fafb', border: '1px solid #f3f4f6', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FileText style={{ width: 16, height: 16, color: '#6b7280' }} />
                  </div>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>Medical Report</p>
                    <p style={{ fontSize: 12, color: '#9ca3af' }}>Diagnosis, X-ray, or physio notes</p>
                  </div>
                </div>
                <UploadZone onUpload={handleUpload} isUploading={isAnalyzing} />
              </div>

              {/* Tips grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  { icon: FileText,  text: 'Clear PDF or image of your diagnosis' },
                  { icon: Brain,     text: 'Include all doctor & physio notes' },
                  { icon: Zap,       text: 'AI creates a fully custom plan' },
                  { icon: Activity,  text: 'Update as your recovery progresses' },
                ].map(({ icon: Icon, text }, i) => (
                  <motion.div
                    key={i}
                    className="flex items-start"
                    style={{ gap: 10, background: '#f9fafb', border: '1px solid #f3f4f6', borderRadius: 16, padding: '14px 16px' }}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 + i * 0.07 }}
                    whileHover={{ backgroundColor: '#fff7f5', borderColor: '#fde8e0' }}
                  >
                    <Icon style={{ width: 14, height: 14, color: '#f97316', marginTop: 1, flexShrink: 0 }} />
                    <p style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.55 }}>{text}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Analyzing state */}
          {isAnalyzing && (
            <motion.div key="analyzing">
              <AnalyzingScreen />
            </motion.div>
          )}

          {/* Results state */}
          {done && recommendations.length > 0 && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35 }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              {/* Success banner */}
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="flex items-center"
                style={{ gap: 14, background: '#ecfdf5', border: '1px solid #d1fae5', borderRadius: 18, padding: '14px 20px' }}
              >
                <motion.div
                  initial={{ scale: 0, rotate: -80 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 380, delay: 0.12 }}
                >
                  <CheckCircle style={{ width: 22, height: 22, color: '#10b981' }} />
                </motion.div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#065f46' }}>Analysis complete</p>
                  <p style={{ fontSize: 12, color: '#059669' }}>{recommendations.length} exercises selected for your recovery</p>
                </div>
                <motion.div
                  animate={{ rotate: [0, 18, -18, 0] }}
                  transition={{ delay: 0.55, duration: 0.5 }}
                >
                  <Award style={{ width: 18, height: 18, color: '#34d399' }} />
                </motion.div>
              </motion.div>

              {/* Section label */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.18 }}
                style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', color: '#9ca3af', textTransform: 'uppercase', paddingLeft: 2 }}
              >
                Your Recovery Plan
              </motion.p>

              {/* Cards */}
              {recommendations.map((ex, i) => (
                <ExerciseCard key={i} exercise={ex} index={i} />
              ))}

              {/* CTA */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 20, gap: 10 }}
              >
                <MagneticButton
                  onClick={() => {
                  try {
                    localStorage.setItem('exerciseRecommendations', JSON.stringify(recommendations))
                  } catch (_) {}
                  router.push('/patient/exercises')
                }}
                  className="flex items-center gap-3 bg-gray-900 text-white font-bold rounded-2xl hover:bg-orange-600 transition-colors duration-300 px-9 py-3.5 text-sm"
                >
                  <Sparkles style={{ width: 15, height: 15 }} />
                  Start My Recovery Journey
                  <motion.span
                    style={{ display: 'inline-flex' }}
                    animate={{ x: [0, 4, 0] }}
                    transition={{ repeat: Infinity, duration: 1.7, ease: 'easeInOut' }}
                  >
                    <ArrowRight style={{ width: 15, height: 15 }} />
                  </motion.span>
                </MagneticButton>
                <p style={{ fontSize: 12, color: '#9ca3af' }}>Your personalized program is ready</p>
              </motion.div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  )
}