import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Leaf, Plus, Trash2, CheckSquare, Square, TrendingUp, TrendingDown, Bot, LogOut, MapPin, Cloud, Activity, MessageCircle, User, BarChart2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from '../context/TranslationContext'
import { API_BASE_URL } from '../config/api'
import LanguageToggle from '../components/LanguageToggle'
import { readJSON, writeJSON } from '../engine/storage'
import './FarmTracker.css'

const DEFAULT_CROPS = ['Wheat', 'Rice', 'Cotton', 'Maize', 'Sugarcane', 'Soybean']

const emptyEntry = () => ({
  id: Date.now(),
  crop: '',
  area: '',
  seedCost: '',
  fertilizerCost: '',
  laborCost: '',
  irrigationCost: '',
  expectedYield: '',
  sellingPrice: '',
  season: 'Kharif',
  date: new Date().toISOString().split('T')[0]
})

const emptyTask = () => ({
  id: Date.now(),
  title: '',
  category: 'General',
  priority: 'Medium',
  dueDate: '',
  done: false,
  aiPlan: ''
})

export default function FarmTracker() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState('yields')
  const [crops, setCrops] = useState(() => readJSON('farm_crops', []))
  const [tasks, setTasks] = useState(() => readJSON('farm_tasks', []))
  const [showCropForm, setShowCropForm] = useState(false)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [cropForm, setCropForm] = useState(emptyEntry())
  const [taskForm, setTaskForm] = useState(emptyTask())
  const [aiLoading, setAiLoading] = useState(null)
  const [activeNav, setActiveNav] = useState('tracker')

  useEffect(() => { writeJSON('farm_crops', crops) }, [crops])
  useEffect(() => { writeJSON('farm_tasks', tasks) }, [tasks])

  const calcPL = (c) => {
    const cost = (+c.seedCost || 0) + (+c.fertilizerCost || 0) + (+c.laborCost || 0) + (+c.irrigationCost || 0)
    const revenue = (+c.expectedYield || 0) * (+c.sellingPrice || 0) / 100
    const profit = revenue - cost
    const roi = cost > 0 ? ((profit / cost) * 100).toFixed(1) : 0
    const breakeven = c.expectedYield > 0 ? ((cost / (+c.expectedYield / 100)) ).toFixed(0) : 0
    return { cost, revenue, profit, roi, breakeven }
  }

  const addCrop = () => {
    if (!cropForm.crop || !cropForm.area) return
    setCrops(prev => [...prev, { ...cropForm, id: Date.now() }])
    setCropForm(emptyEntry())
    setShowCropForm(false)
  }

  const deleteCrop = (id) => setCrops(prev => prev.filter(c => c.id !== id))

  const addTask = () => {
    if (!taskForm.title) return
    setTasks(prev => [...prev, { ...taskForm, id: Date.now() }])
    setTaskForm(emptyTask())
    setShowTaskForm(false)
  }

  const toggleTask = (id) => setTasks(prev => prev.map(task => task.id === id ? { ...task, done: !task.done } : task))
  const deleteTask = (id) => setTasks(prev => prev.filter(task => task.id !== id))

  const getAIPlan = async (task) => {
    setAiLoading(task.id)
    try {
      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: `I am a farmer. Give me a short step-by-step plan for this task: "${task.title}" (Category: ${task.category}, Priority: ${task.priority}). Keep it practical and concise.` })
      })
      const data = await res.json()
      setTasks(prev => prev.map(tk => tk.id === task.id ? { ...tk, aiPlan: data.response || data.message || 'No plan received.' } : tk))
    } catch {
      setTasks(prev => prev.map(tk => tk.id === task.id ? { ...tk, aiPlan: 'Could not fetch AI plan. Make sure backend is running.' } : tk))
    }
    setAiLoading(null)
  }

  const totalPL = crops.reduce((acc, c) => {
    const { profit, cost, revenue } = calcPL(c)
    return { profit: acc.profit + profit, cost: acc.cost + cost, revenue: acc.revenue + revenue }
  }, { profit: 0, cost: 0, revenue: 0 })

  return (
    <div className="ft-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand"><Leaf className="brand-icon" /><span>KisanCare AI</span></div>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-item" onClick={() => navigate('/dashboard')}><MapPin className="nav-icon" /><span>{t('dashboard')}</span></button>
          <button className="nav-item" onClick={() => navigate('/dashboard')}><MessageCircle className="nav-icon" /><span>{t('aiChat')}</span></button>
          <button className="nav-item" onClick={() => navigate('/weather')}><Cloud className="nav-icon" /><span>{t('weather')}</span></button>
          <button className="nav-item" onClick={() => navigate('/crop-health')}><Activity className="nav-icon" /><span>{t('cropHealth')}</span></button>
          <button className="nav-item active"><BarChart2 className="nav-icon" /><span>{t('farmTracker')}</span></button>
          <button className="nav-item" onClick={() => navigate('/profile')}><User className="nav-icon" /><span>{t('profile')}</span></button>
        </nav>
        <div className="sidebar-footer">
          {user && <div className="sidebar-user"><div className="sidebar-user-name">{user.name}</div><div className="sidebar-user-role">{t('farmer')}</div></div>}
          <LanguageToggle />
          <button className="logout-btn" onClick={() => { logout(); navigate('/') }}><LogOut size={16} /> {t('logout')}</button>
        </div>
      </aside>

      <main className="ft-main">
        <header className="ft-header">
          <h1>{t('farmTrackerTitle')}</h1>
          <p>{t('farmTrackerSubtitle')}</p>
        </header>

        {/* Summary Cards */}
        <div className="ft-summary">
          <div className="summary-card green"><span>{t('totalRevenue')}</span><strong>₹{totalPL.revenue.toFixed(0)}</strong></div>
          <div className="summary-card red"><span>{t('totalCost')}</span><strong>₹{totalPL.cost.toFixed(0)}</strong></div>
          <div className={`summary-card ${totalPL.profit >= 0 ? 'green' : 'red'}`}><span>{t('netPL')}</span><strong>{totalPL.profit >= 0 ? '+' : ''}₹{totalPL.profit.toFixed(0)}</strong></div>
          <div className="summary-card blue"><span>{t('cropsTracked')}</span><strong>{crops.length}</strong></div>
          <div className="summary-card orange"><span>{t('pendingTasks')}</span><strong>{tasks.filter(task => !task.done).length}</strong></div>
        </div>

        {/* Tabs */}
        <div className="ft-tabs">
          <button className={activeTab === 'yields' ? 'active' : ''} onClick={() => setActiveTab('yields')}>{t('yieldPL')}</button>
          <button className={activeTab === 'tasks' ? 'active' : ''} onClick={() => setActiveTab('tasks')}>{t('taskManager')}</button>
        </div>

        {/* Yield Tab */}
        {activeTab === 'yields' && (
          <div className="ft-section">
            <div className="ft-section-header">
              <h2>{t('myCrops')}</h2>
              <button className="add-btn" onClick={() => setShowCropForm(!showCropForm)}><Plus size={16} /> {t('addCrop')}</button>
            </div>

            {showCropForm && (
              <div className="ft-form">
                <h3>{t('addCropEntry')}</h3>
                <div className="form-grid">
                  <div className="form-group"><label>{t('selectCropLabel')}</label>
                    <select value={cropForm.crop} onChange={e => setCropForm(p => ({ ...p, crop: e.target.value }))}>
                      <option value="">{t('selectCrop')}</option>
                      {DEFAULT_CROPS.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label>{t('areaAcres')}</label>
                    <input type="number" placeholder="e.g. 2" value={cropForm.area} onChange={e => setCropForm(p => ({ ...p, area: e.target.value }))} />
                  </div>
                  <div className="form-group"><label>{t('season')}</label>
                    <select value={cropForm.season} onChange={e => setCropForm(p => ({ ...p, season: e.target.value }))}>
                      <option>Kharif</option><option>Rabi</option><option>Zaid</option>
                    </select>
                  </div>
                  <div className="form-group"><label>{t('sowingDate')}</label>
                    <input type="date" value={cropForm.date} onChange={e => setCropForm(p => ({ ...p, date: e.target.value }))} />
                  </div>
                  <div className="form-group"><label>{t('seedCost')}</label>
                    <input type="number" placeholder="0" value={cropForm.seedCost} onChange={e => setCropForm(p => ({ ...p, seedCost: e.target.value }))} />
                  </div>
                  <div className="form-group"><label>{t('fertilizerCost')}</label>
                    <input type="number" placeholder="0" value={cropForm.fertilizerCost} onChange={e => setCropForm(p => ({ ...p, fertilizerCost: e.target.value }))} />
                  </div>
                  <div className="form-group"><label>{t('laborCost')}</label>
                    <input type="number" placeholder="0" value={cropForm.laborCost} onChange={e => setCropForm(p => ({ ...p, laborCost: e.target.value }))} />
                  </div>
                  <div className="form-group"><label>{t('irrigationCost')}</label>
                    <input type="number" placeholder="0" value={cropForm.irrigationCost} onChange={e => setCropForm(p => ({ ...p, irrigationCost: e.target.value }))} />
                  </div>
                  <div className="form-group"><label>{t('expectedYieldKg')}</label>
                    <input type="number" placeholder="0" value={cropForm.expectedYield} onChange={e => setCropForm(p => ({ ...p, expectedYield: e.target.value }))} />
                  </div>
                  <div className="form-group"><label>{t('sellingPrice')}</label>
                    <input type="number" placeholder="0" value={cropForm.sellingPrice} onChange={e => setCropForm(p => ({ ...p, sellingPrice: e.target.value }))} />
                  </div>
                </div>
                <div className="form-actions">
                  <button className="save-btn" onClick={addCrop}>{t('save')}</button>
                  <button className="cancel-btn" onClick={() => setShowCropForm(false)}>{t('cancel')}</button>
                </div>
              </div>
            )}

            {crops.length === 0 && !showCropForm && (
              <div className="ft-empty">{t('noCropsAdded')}</div>
            )}

            <div className="crop-cards">
              {crops.map(c => {
                const { cost, revenue, profit, roi, breakeven } = calcPL(c)
                return (
                  <div key={c.id} className="crop-card">
                    <div className="crop-card-header">
                      <div>
                        <h3>{c.crop}</h3>
                        <span className="crop-meta">{c.area} acres · {c.season} · {c.date}</span>
                      </div>
                      <button className="delete-btn" onClick={() => deleteCrop(c.id)}><Trash2 size={16} /></button>
                    </div>
                    <div className="crop-stats">
                      <div className="stat"><span>{t('investment')}</span><strong>₹{cost}</strong></div>
                      <div className="stat"><span>{t('revenue')}</span><strong>₹{revenue.toFixed(0)}</strong></div>
                      <div className={`stat ${profit >= 0 ? 'profit' : 'loss'}`}>
                        <span>{t('netPL')}</span>
                        <strong>{profit >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />} {profit >= 0 ? '+' : ''}₹{profit.toFixed(0)}</strong>
                      </div>
                      <div className="stat"><span>{t('roi')}</span><strong>{roi}%</strong></div>
                      <div className="stat"><span>{t('breakeven')}</span><strong>₹{breakeven}/q</strong></div>
                      <div className="stat"><span>{t('yield')}</span><strong>{c.expectedYield} kg</strong></div>
                    </div>
                    {profit < 0 && (
                      <div className="loss-alert">{t('lossAlert')} ₹{breakeven}/q minimum.</div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="ft-section">
            <div className="ft-section-header">
              <h2>{t('taskManager').replace('✅ ', '')}</h2>
              <button className="add-btn" onClick={() => setShowTaskForm(!showTaskForm)}><Plus size={16} /> {t('addTask')}</button>
            </div>

            {showTaskForm && (
              <div className="ft-form">
                <h3>{t('addTaskTitle')}</h3>
                <div className="form-grid">
                  <div className="form-group" style={{ gridColumn: '1/-1' }}>
                    <label>{t('taskTitle')}</label>
                    <input placeholder="e.g. Apply fertilizer to wheat field" value={taskForm.title} onChange={e => setTaskForm(p => ({ ...p, title: e.target.value }))} />
                  </div>
                  <div className="form-group"><label>{t('category')}</label>
                    <select value={taskForm.category} onChange={e => setTaskForm(p => ({ ...p, category: e.target.value }))}>
                      {['General', 'Irrigation', 'Pest Control', 'Fertilization', 'Harvesting', 'Sowing', 'Soil Prep'].map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label>{t('priority')}</label>
                    <select value={taskForm.priority} onChange={e => setTaskForm(p => ({ ...p, priority: e.target.value }))}>
                      <option>High</option><option>Medium</option><option>Low</option>
                    </select>
                  </div>
                  <div className="form-group"><label>{t('dueDate')}</label>
                    <input type="date" value={taskForm.dueDate} onChange={e => setTaskForm(p => ({ ...p, dueDate: e.target.value }))} />
                  </div>
                </div>
                <div className="form-actions">
                  <button className="save-btn" onClick={addTask}>{t('save')}</button>
                  <button className="cancel-btn" onClick={() => setShowTaskForm(false)}>{t('cancel')}</button>
                </div>
              </div>
            )}

            {tasks.length === 0 && !showTaskForm && (
              <div className="ft-empty">{t('noTasksYet')}</div>
            )}

            <div className="task-list">
              {tasks.map(task => (
                <div key={task.id} className={`task-item ${task.done ? 'done' : ''}`}>
                  <div className="task-top">
                    <button className="check-btn" onClick={() => toggleTask(task.id)}>
                      {task.done ? <CheckSquare size={20} color="#22c55e" /> : <Square size={20} color="#9ca3af" />}
                    </button>
                    <div className="task-info">
                      <span className="task-title">{task.title}</span>
                      <div className="task-meta">
                        <span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span>
                        <span className="category">{task.category}</span>
                        {task.dueDate && <span className="due">Due: {task.dueDate}</span>}
                      </div>
                    </div>
                    <div className="task-actions">
                      <button className="ai-btn" onClick={() => getAIPlan(task)} disabled={aiLoading === task.id}>
                        <Bot size={15} /> {aiLoading === task.id ? t('loadingAI') : t('aiPlan')}
                      </button>
                      <button className="delete-btn" onClick={() => deleteTask(task.id)}><Trash2 size={15} /></button>
                    </div>
                  </div>
                  {task.aiPlan && (
                    <div className="ai-plan">
                      <strong>🤖 AI Plan:</strong>
                      <p>{task.aiPlan}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
