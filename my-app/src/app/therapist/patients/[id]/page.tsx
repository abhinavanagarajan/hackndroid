// app/therapist/patients/[id]/page.tsx
'use client'

import { useParams } from 'next/navigation'
import { useStore } from '@/lib/store'
import Charts from '@/components/Charts'
import { motion } from 'framer-motion'
import { useUser } from '@clerk/nextjs'
import { Calendar, Target, TrendingUp, BarChart3, User } from 'lucide-react'

// ─── Styles ───────────────────────────────────────────────────────────────────
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700;9..40,800&display=swap');

    *, *::before, *::after { box-sizing: border-box; }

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

    .patient-detail-root {
      font-family: 'DM Sans', sans-serif;
      background: #dbeafe;
      min-height: 100vh;
      position: relative;
    }

    .shimmer-text {
      background: linear-gradient(100deg, #111 0%, #111 28%, #ea580c 48%, #f97316 52%, #111 72%, #111 100%);
      background-size: 300% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: shimmer 5s linear infinite;
    }
    @keyframes shimmer {
      0%   { background-position: -300% center; }
      100% { background-position:  300% center; }
    }

    .pd-table thead tr { background: #f9fafb; }
    .pd-table th { padding: 10px 16px; text-align: left; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #9ca3af; }
    .pd-table tbody tr { border-bottom: 1px solid #f3f4f6; transition: background 0.15s; }
    .pd-table tbody tr:hover { background: #fffaf7; }
    .pd-table td { padding: 14px 16px; font-size: 13px; color: #374151; }
    .pd-table tbody tr:last-child { border-bottom: none; }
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
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: 0 }}>
      {orbs.map((o, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{ width: o.w, height: o.h, top: o.top, left: o.left, right: o.right, background: o.color, filter: 'blur(64px)' }}
          animate={{ y: [-22, 22, -22], x: [-9, 9, -9] }}
          transition={{ duration: o.dur, repeat: Infinity, ease: 'easeInOut', delay: i * 2.5 }}
        />
      ))}
    </div>
  )
}

// ─── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, iconBg, iconColor, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      style={{
        background: '#fff',
        border: '1px solid #f3f4f6',
        borderRadius: 20,
        padding: '22px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        position: 'relative',
        overflow: 'hidden',
      }}
      whileHover={{ y: -3, boxShadow: '0 16px 48px rgba(0,0,0,0.08)' }}
      transition2={{ duration: 0.22 }}
    >
      {/* Top accent */}
      <motion.div
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(to right, #ea580c, #f97316)', transformOrigin: 'left' }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.6, delay: delay + 0.15, ease: [0.22, 1, 0.36, 1] }}
      />
      <div style={{ width: 44, height: 44, borderRadius: 14, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon style={{ width: 20, height: 20, color: iconColor }} />
      </div>
      <div>
        <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9ca3af', marginBottom: 4 }}>{label}</p>
        <p style={{ fontSize: 26, fontWeight: 800, color: '#111827', lineHeight: 1 }}>{value}</p>
      </div>
    </motion.div>
  )
}

// ─── Section Card ──────────────────────────────────────────────────────────────
function SectionCard({ title, delay, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      style={{
        background: '#fff',
        border: '1px solid #f3f4f6',
        borderRadius: 24,
        padding: '32px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        marginBottom: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
        <div style={{ width: 3, height: 20, background: 'linear-gradient(to bottom, #ea580c, #f97316)', borderRadius: 999 }} />
        <h2 style={{ fontFamily: 'Instrument Serif, serif', fontStyle: 'italic', fontSize: 22, color: '#111827', letterSpacing: '-0.01em' }}>
          {title}
        </h2>
      </div>
      {children}
    </motion.div>
  )
}

export default function TherapistPatientDetail() {
  const params = useParams()
  const { patients } = useStore()
  const { user } = useUser()

  const patient = patients.find(p => p.id === params.id)
  const therapistName = user?.firstName || user?.username || "Doctor"

  if (!patient) {
    return (
      <div className="grain patient-detail-root" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <GlobalStyles />
        <FloatingOrbs />
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', background: '#fff', border: '1px solid #f3f4f6', borderRadius: 24, padding: '64px 48px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <h1 style={{ fontFamily: 'Instrument Serif, serif', fontStyle: 'italic', fontSize: 32, color: '#111827', marginBottom: 8 }}>Patient not found</h1>
          <p style={{ fontSize: 14, color: '#6b7280' }}>The patient you're looking for doesn't exist.</p>
        </div>
      </div>
    )
  }

  const totalCompleted = patient.progress.reduce((sum, p) => sum + p.completed, 0)
  const totalTime = patient.progress.reduce((sum, p) => sum + p.timeSpent, 0)
  const avgAccuracy = patient.progress.length > 0
    ? Math.round(patient.progress.reduce((sum, p) => sum + p.accuracy, 0) / patient.progress.length)
    : 0

  return (
    <div className="grain patient-detail-root">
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

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 960, margin: '0 auto', padding: '80px 32px 80px' }}>

        {/* ── HEADER ── */}
        <motion.header
          style={{ marginBottom: 48 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Breadcrumb / reviewer label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: '#fff7ed', border: '1px solid #fed7aa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User style={{ width: 15, height: 15, color: '#ea580c' }} />
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', color: '#9ca3af', textTransform: 'uppercase' }}>
              Dr. {therapistName} · Patient Review
            </span>
          </div>

          {/* Name */}
          <h1 style={{ fontFamily: 'Instrument Serif, serif', fontSize: 'clamp(40px, 6vw, 58px)', letterSpacing: '-0.03em', lineHeight: 1.06, color: '#111827', marginBottom: 6 }}>
            <span className="shimmer-text">{patient.name}</span>
          </h1>
          <p style={{ fontSize: 14, color: '#6b7280' }}>{patient.email}</p>
        </motion.header>

        {/* ── STATS ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          <StatCard icon={TrendingUp} label="Total Completed" value={totalCompleted}    iconBg="#eff6ff" iconColor="#2563eb" delay={0.1} />
          <StatCard icon={Target}     label="Avg. Accuracy"   value={`${avgAccuracy}%`} iconBg="#f0fdf4" iconColor="#16a34a" delay={0.2} />
          <StatCard icon={Calendar}   label="Current Streak"  value={`${patient.streak}d`} iconBg="#fffbeb" iconColor="#d97706" delay={0.3} />
          <StatCard icon={BarChart3}  label="Total Time"      value={`${totalTime}m`}   iconBg="#faf5ff" iconColor="#7c3aed" delay={0.4} />
        </div>

        {/* ── PROGRESS CHARTS ── */}
        <SectionCard title="Progress Overview" delay={0.5}>
          <Charts data={patient.progress} type="line" />
        </SectionCard>

        {/* ── ASSIGNED EXERCISES ── */}
        <SectionCard title="Assigned Exercises" delay={0.6}>
          {patient.assignedExercises.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="pd-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th>Exercise</th>
                    <th>Difficulty</th>
                    <th>Sets × Reps</th>
                    <th>Duration</th>
                    <th>Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {patient.assignedExercises.map(exercise => (
                    <tr key={exercise.id}>
                      <td style={{ fontWeight: 600, color: '#111827' }}>{exercise.title}</td>
                      <td>
                        <span style={{
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 10,
                          fontWeight: 700,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          ...(exercise.difficulty === 'easy'
                            ? { background: '#f0fdf4', color: '#16a34a' }
                            : exercise.difficulty === 'medium'
                            ? { background: '#fffbeb', color: '#d97706' }
                            : { background: '#fff1f2', color: '#e11d48' })
                        }}>
                          {exercise.difficulty}
                        </span>
                      </td>
                      <td>{exercise.sets} × {exercise.reps}</td>
                      <td>{exercise.duration}s</td>
                      <td>{exercise.completed} times</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ fontSize: 14, color: '#6b7280' }}>No exercises assigned to this patient.</p>
          )}
        </SectionCard>

        {/* ── ACTIVITY LOG ── */}
        <SectionCard title="Recent Activity" delay={0.7}>
          {patient.progress.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="pd-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Exercises Completed</th>
                    <th>Time Spent</th>
                    <th>Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {patient.progress.slice().reverse().map((progress, index) => (
                    <tr key={index}>
                      <td style={{ fontWeight: 500 }}>{progress.date}</td>
                      <td>{progress.completed}</td>
                      <td>{progress.timeSpent} min</td>
                      <td>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          fontWeight: 700,
                          color: progress.accuracy >= 80 ? '#16a34a' : progress.accuracy >= 60 ? '#d97706' : '#e11d48'
                        }}>
                          {progress.accuracy}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ fontSize: 14, color: '#6b7280' }}>No activity recorded for this patient.</p>
          )}
        </SectionCard>

      </div>
    </div>
  )
}