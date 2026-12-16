import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { TrendingUp, TrendingDown, Search, RefreshCw, ArrowLeft, X } from 'lucide-react'
import { useTranslation } from '../context/TranslationContext'
import LanguageToggle from '../components/LanguageToggle'
import { API_BASE_URL } from '../config/api'
import './MandiPrices.css'

const COMMODITIES = ['Wheat', 'Rice', 'Onion', 'Tomato', 'Potato', 'Maize', 'Soybean', 'Cotton', 'Sugarcane', 'Mustard']
const STATES = ['All States', 'Punjab', 'Maharashtra', 'Uttar Pradesh', 'Rajasthan', 'Gujarat', 'Madhya Pradesh', 'Delhi']
const CROP_EMOJIS = { Wheat: '🌾', Rice: '🍚', Onion: '🧅', Tomato: '🍅', Potato: '🥔', Maize: '🌽', Soybean: '🫘', Cotton: '🌿', Sugarcane: '🎋', Mustard: '🌼' }

function MiniSparkline({ data }) {
  if (!data?.length) return null
  const vals = data.map(d => d.price)
  const min = Math.min(...vals), max = Math.max(...vals)
  const W = 80, H = 28
  const pts = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * W
    const y = H - ((v - min) / (max - min || 1)) * H
    return `${x},${y}`
  }).join(' ')
  const rising = vals[vals.length - 1] > vals[0]
  return (
    <svg width={W} height={H} className="sparkline">
      <polyline points={pts} fill="none" stroke={rising ? '#22c55e' : '#ef4444'} strokeWidth="2" />
    </svg>
  )
}

function TrendChart({ trend, prediction }) {
  const all = [...trend, ...prediction]
  const vals = all.map(d => d.price)
  const min = Math.min(...vals) * 0.98
  const max = Math.max(...vals) * 1.02
  const W = 100, H = 100
  const toPoint = (d, i, arr) => {
    const x = (i / (arr.length - 1)) * W
    const y = H - ((d.price - min) / (max - min)) * H
    return { x, y, ...d }
  }
  const tPts = trend.map((d, i, a) => toPoint(d, i, all))
  const pPts = prediction.map((d, i) => toPoint(d, trend.length + i, all))
  const tLine = tPts.map(p => `${p.x},${p.y}`).join(' ')
  const pLine = [tPts[tPts.length - 1], ...pPts].map(p => `${p.x},${p.y}`).join(' ')

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="trend-svg">
        {/* grid lines */}
        {[0.25, 0.5, 0.75].map(r => (
          <line key={r} x1="0" y1={H * r} x2={W} y2={H * r} stroke="#e5e7eb" strokeWidth="0.5" />
        ))}
        {/* actual trend */}
        <polyline points={tLine} fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* prediction dashed */}
        <polyline points={pLine} fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3,2" strokeLinecap="round" />
        {/* dots */}
        {tPts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="1.5" fill="#16a34a" />)}
        {pPts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="1.5" fill="#f59e0b" />)}
        {/* divider */}
        <line x1={tPts[tPts.length - 1].x} y1="0" x2={tPts[tPts.length - 1].x} y2={H}
          stroke="#d1d5db" strokeWidth="1" strokeDasharray="2,2" />
      </svg>
      <div className="chart-labels">
        {all.map((d, i) => (
          <span key={i} className={i >= trend.length ? 'pred-label' : ''}>{d.date}</span>
        ))}
      </div>
    </div>
  )
}

export default function MandiPrices() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [records, setRecords] = useState([])
  const [sparklines, setSparklines] = useState({})
  const [cropImages, setCropImages] = useState({})
  const [loading, setLoading] = useState(true)
  const [commodity, setCommodity] = useState('')
  const [state, setState] = useState('')
  const [source, setSource] = useState('')
  const [insight, setInsight] = useState(null)
  const [insightLoading, setInsightLoading] = useState(false)
  const drawerRef = useRef(null)

  const fetchPrices = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (commodity) params.append('commodity', commodity)
      if (state && state !== 'All States') params.append('state', state)
      const res = await fetch(`${API_BASE_URL}/mandi?${params}`)
      const data = await res.json()
      setRecords(data.records || [])
      setSource(data.source)
    } catch { setRecords([]) }
    setLoading(false)
  }

  const fetchSparkline = async (name) => {
    if (sparklines[name]) return
    try {
      const res = await fetch(`${API_BASE_URL}/mandi/insights?commodity=${encodeURIComponent(name.toLowerCase())}`)
      const data = await res.json()
      if (data.trend) {
        setSparklines(prev => ({ ...prev, [name]: data.trend }))
      }
      if (data.image) {
        setCropImages(prev => ({ ...prev, [name]: data.image }))
      }
    } catch {}
  }

  const openInsight = async (name) => {
    setInsightLoading(true)
    setInsight({ loading: true, commodity: name })
    try {
      const res = await fetch(`${API_BASE_URL}/mandi/insights?commodity=${encodeURIComponent(name.toLowerCase())}`)
      const data = await res.json()
      setInsight(data)
    } catch {
      setInsight(null)
    }
    setInsightLoading(false)
    setTimeout(() => drawerRef.current?.scrollTo({ top: 0 }), 50)
  }

  useEffect(() => { fetchPrices() }, [commodity, state])

  useEffect(() => {
    records.forEach(r => fetchSparkline(r.commodity))
  }, [records])

  // group records by commodity, pick best price
  const grouped = {}
  records.forEach(r => {
    if (!grouped[r.commodity] || r.modal_price > grouped[r.commodity].modal_price)
      grouped[r.commodity] = r
  })
  const cropList = Object.values(grouped)

  return (
    <div className="mandi-page">
      {/* Header */}
      <div className="mandi-header">
        <button className="icon-btn" onClick={() => navigate('/dashboard')}><ArrowLeft size={18} /></button>
        <div className="mandi-title-block">
          <h1>{t('mandiPriceTracker')}</h1>
          <p>{source === 'fallback' ? t('sampleData') : t('liveMandiPrices')}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <LanguageToggle />
          <button className="icon-btn" onClick={fetchPrices}><RefreshCw size={16} /></button>
        </div>
      </div>

      {/* Filters */}
      <div className="mandi-filters">
        <div className="filter-pill">
          <Search size={14} />
          <select value={commodity} onChange={e => setCommodity(e.target.value)}>
          <option value="">{t('allCrops')}</option>
            {COMMODITIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="filter-pill">
          <select value={state} onChange={e => setState(e.target.value)}>
            {STATES.map(s => <option key={s}>{s === 'All States' ? t('allStates') : s}</option>)}
          </select>
        </div>
        <span className="filter-hint">{t('clickForInsights')}</span>
      </div>

      {/* Cards */}
      {loading ? (
        <div className="mandi-skeleton-grid">
          {Array(8).fill(0).map((_, i) => <div key={i} className="skeleton-card" />)}
        </div>
      ) : cropList.length === 0 ? (
        <div className="mandi-empty">{t('noRecordsFound')}</div>
      ) : (
        <div className="mandi-grid">
          {cropList.map((r, i) => {
            const rising = sparklines[r.commodity]
              ? sparklines[r.commodity].at(-1).price > sparklines[r.commodity][0].price
              : null
            return (
              <div key={i} className="mandi-card" onClick={() => openInsight(r.commodity)}>
                <div className="card-img-wrap">
                  {cropImages[r.commodity]
                    ? <img src={cropImages[r.commodity]} alt={r.commodity} className="card-crop-img" onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='block' }} />
                    : null}
                  <span className="card-emoji-fallback" style={{ display: cropImages[r.commodity] ? 'none' : 'block' }}>{CROP_EMOJIS[r.commodity] || '🌿'}</span>
                </div>
                <div className="card-body">
                  <div className="card-top">
                    <span className="card-name">{r.commodity}</span>
                    {rising !== null && (
                      rising
                        ? <span className="badge-up"><TrendingUp size={12} /> {t('rising')}</span>
                        : <span className="badge-down"><TrendingDown size={12} /> {t('falling')}</span>
                    )}
                  </div>
                  <div className="card-price">₹{r.modal_price.toLocaleString('en-IN')}<span>/q</span></div>
                  <div className="card-market">{r.market}, {r.state}</div>
                  <div className="card-range">
                    <span>↓ ₹{r.min_price.toLocaleString('en-IN')}</span>
                    <MiniSparkline data={sparklines[r.commodity]} />
                    <span>↑ ₹{r.max_price.toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <div className="card-cta">{t('viewInsights')}</div>
              </div>
            )
          })}
        </div>
      )}

      {/* Insight Drawer */}
      {insight && (
        <div className="drawer-overlay" onClick={e => e.target === e.currentTarget && setInsight(null)}>
          <div className="insight-drawer" ref={drawerRef}>
            <button className="drawer-close" onClick={() => setInsight(null)}><X size={20} /></button>

            {insight.loading ? (
              <div className="drawer-loading">
                <div className="spinner" />
                <p>{t('fetchingInsights')} {insight.commodity}...</p>
              </div>
            ) : (
              <>
                {/* Hero */}
                <div className="drawer-hero">
                  <img src={insight.image} alt={insight.commodity} className="crop-img"
                    onError={e => { e.target.style.display = 'none' }} />
                  <div className="drawer-hero-info">
                    <h2>{CROP_EMOJIS[insight.commodity] || '🌿'} {insight.commodity}</h2>
                    <div className="current-price-big">
                      ₹{insight.current_price?.toLocaleString('en-IN')}
                      <span>/quintal</span>
                    </div>
                    <div className={`week-change ${insight.week_change_pct >= 0 ? 'pos' : 'neg'}`}>
                      {insight.week_change_pct >= 0 ? '▲' : '▼'} {Math.abs(insight.week_change_pct)}% this week
                    </div>
                    <div className={`data-source-badge ${insight.source === 'live' ? 'live' : 'est'}`}>
                      {insight.source === 'live' ? t('liveData') : t('estimated')}
                    </div>
                  </div>
                </div>

                {/* SELL / WAIT */}
                <div className={`decision-banner ${insight.decision === 'SELL' ? 'sell' : 'wait'}`}>
                  <div className="decision-tag">{insight.decision === 'SELL' ? t('sellNow') : t('wait')}</div>
                  <p>{insight.reason}</p>
                </div>

                {/* Trend Chart */}
                <div className="drawer-section">
                  <h3>{t('priceTrend')}</h3>
                  <div className="chart-legend">
                    <span className="legend-actual">{t('actualDays')}</span>
                    <span className="legend-pred">{t('predictedDays')}</span>
                  </div>
                  {insight.trend && insight.prediction && (
                    <TrendChart trend={insight.trend} prediction={insight.prediction} />
                  )}
                  <div className="price-points">
                    {[...( insight.trend || []), ...(insight.prediction || [])].map((p, i) => (
                      <div key={i} className={`price-point ${i >= (insight.trend?.length || 0) ? 'pred' : ''}`}>
                        <span>{p.date}</span>
                        <strong>₹{p.price.toLocaleString('en-IN')}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mandi Comparison */}
                <div className="drawer-section">
                  <h3>{t('topMandiPrices')}</h3>
                  <div className="mandi-compare-list">
                    {insight.mandi_comparison?.map((m, i) => {
                      const pct = Math.round(((m.modal_price - insight.current_price) / insight.current_price) * 100)
                      return (
                        <div key={i} className="compare-row">
                          <div className="compare-rank">#{i + 1}</div>
                          <div className="compare-info">
                            <span className="compare-market">{m.market}</span>
                            <div className="compare-bar-wrap">
                              <div className="compare-bar" style={{ width: `${(m.modal_price / insight.mandi_comparison[0].modal_price) * 100}%` }} />
                            </div>
                          </div>
                          <div className="compare-prices">
                            <strong>₹{m.modal_price.toLocaleString('en-IN')}</strong>
                            <span className={pct >= 0 ? 'diff-pos' : 'diff-neg'}>{pct >= 0 ? '+' : ''}{pct}%</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
