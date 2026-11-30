import { useMemo, useState, type FormEvent } from 'react'
import { ArrowUpRight, BedDouble, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Code2, Coffee, Film, Plus, Sparkles, BriefcaseBusiness, X } from 'lucide-react'

type Category = { id: string; name: string; color: string; icon: typeof BookOpen }
type Entry = { id: number; title: string; category: string; start: number; end: number; note?: string }
const categories: Category[] = [
  { id: 'work', name: 'Work', color: '#4868b5', icon: BriefcaseBusiness },
  { id: 'coding', name: 'Coding', color: '#cb704e', icon: Code2 },
  { id: 'study', name: 'Studying', color: '#78947a', icon: BookOpen },
  { id: 'rest', name: 'Rest', color: '#a58dc0', icon: BedDouble },
  { id: 'fun', name: 'Entertainment', color: '#d4a344', icon: Film },
  { id: 'break', name: 'Break', color: '#98a19b', icon: Coffee },
]
const initialEntries: Entry[] = [
  { id: 1, title: 'Morning routine & breakfast', category: 'break', start: 7.5, end: 8.5 },
  { id: 2, title: 'Product planning', category: 'work', start: 8.5, end: 10.5, note: 'Weekly roadmap and team sync' },
  { id: 3, title: 'Deep work: dashboard', category: 'coding', start: 10.75, end: 13 },
  { id: 4, title: 'Lunch with the team', category: 'break', start: 13, end: 14 },
  { id: 5, title: 'Research & reading', category: 'study', start: 14, end: 15.5 },
  { id: 6, title: 'Client presentation', category: 'work', start: 15.5, end: 17.5 },
  { id: 7, title: 'A little time offline', category: 'rest', start: 17.5, end: 18.25 },
  { id: 8, title: 'Dinner + an episode', category: 'fun', start: 19, end: 20.5 },
]
const dayStart = 7, dayEnd = 22, hourWidth = 64
const fmtHour = (h: number) => `${Math.floor(h) % 12 || 12}:${String(Math.round((h % 1) * 60)).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
const duration = (s: number, e: number) => `${Math.floor((e - s) * 60 / 60)}h${(e - s) * 60 % 60 ? ` ${Math.round((e - s) * 60 % 60)}m` : ''}`

function App() {
  const [entries, setEntries] = useState(initialEntries)
  const [modal, setModal] = useState(false)
  const [selected, setSelected] = useState<Entry | null>(null)
  const [view, setView] = useState<'Today' | 'Week'>('Today')
  const [dateOffset, setDateOffset] = useState(0)
  const [form, setForm] = useState({ title: '', category: 'work', start: '09:00', end: '10:00', note: '' })
  const totals = useMemo(() => categories.map(c => ({ ...c, hours: entries.filter(e => e.category === c.id).reduce((a, e) => a + e.end - e.start, 0) })).filter(c => c.hours > 0).sort((a, b) => b.hours - a.hours), [entries])
  const tracked = entries.reduce((a, e) => a + e.end - e.start, 0)
  const openModal = () => { setSelected(null); setForm({ title: '', category: 'work', start: '09:00', end: '10:00', note: '' }); setModal(true) }
  const save = (event: FormEvent) => {
    event.preventDefault()
    const asHour = (t: string) => { const [h, m] = t.split(':').map(Number); return h + m / 60 }
    const start = asHour(form.start), end = asHour(form.end)
    if (!form.title.trim() || end <= start) return
    setEntries(prev => [...prev, { id: Date.now(), title: form.title.trim(), category: form.category, start, end, note: form.note.trim() }].sort((a, b) => a.start - b.start))
    setModal(false)
  }
  const dateLabel = dateOffset === 0 ? 'Monday, November 30' : dateOffset === -1 ? 'Sunday, November 29' : 'Tuesday, December 1'
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><Clock3 size={18} strokeWidth={2.2} /></span><div><strong>daybook</strong><small>YOUR TIME, IN FOCUS</small></div></div>
      <div className="side-label">YOUR SPACE</div>
      <button className="nav-item active"><span className="nav-dot" />Today <span className="nav-count">{entries.length}</span></button>
      <button className="nav-item" onClick={() => setView('Week')}><span className="nav-dot muted" />This week</button>
      <div className="side-label categories-label">CATEGORIES <button aria-label="Add category" className="icon-button"><Plus size={15}/></button></div>
      <div className="category-nav">{categories.map(c => <button key={c.id} className="category-link"><span className="category-dot" style={{ background: c.color }} />{c.name}<span className="category-hours">{totals.find(t => t.id === c.id)?.hours.toFixed(1) ?? '0'}h</span></button>)}</div>
      <div className="sidebar-bottom"><div className="week-card"><div className="week-card-top"><span>THIS WEEK</span><ArrowUpRight size={15}/></div><strong>28.5 <small>hrs tracked</small></strong><div className="week-progress"><i /></div><p>You're building a good rhythm.</p></div><button className="help-link"><CircleHelp size={16}/> A little help</button><div className="profile"><div className="avatar">Y</div><div><strong>Yousif</strong><small>Personal space</small></div><ChevronDown size={15} /></div></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">My space <span>/</span> <strong>{view === 'Today' ? 'Today' : 'This week'}</strong></div><div className="top-actions"><button className="date-select"><span className="date-spark">✳</span> {dateLabel} <ChevronDown size={14}/></button><button className="avatar mini">Y</button></div></header>
      <div className="page-wrap">
        <div className="page-heading"><div><div className="eyebrow">MONDAY, NOVEMBER 30, 2026 <span className="live-pill"><i/> TODAY</span></div><h1>Make the day <em>make sense.</em></h1><p className="subheading">A clear-eyed look at where your hours went.</p></div><button className="primary-button" onClick={openModal}><Plus size={17}/> Log an activity</button></div>
        <div className="view-tabs"><button className={view === 'Today' ? 'selected' : ''} onClick={() => setView('Today')}>Day view</button><button disabled className="coming-soon-tab">Week view <span className="soon">SOON</span></button><div className="tab-rule"/><span className="tab-helper"><Sparkles size={13}/> Your time, without the guilt.</span></div>
        <section className="summary-grid">
          <div className="summary-card focus-card"><div className="card-kicker">TIME ACCOUNTED FOR <span className="kicker-icon"><Clock3 size={15}/></span></div><div className="metric">{Math.floor(tracked)}<small>h</small> {Math.round((tracked % 1) * 60)}<small>m</small></div><div className="metric-caption">of 15 waking hours <span className="metric-trend"><ArrowUpRight size={13}/> 12% vs. last Monday</span></div><div className="mini-bars">{[37,55,45,70,52,86,60,75,43,67,92,56,71,40,64,82,52,71,47,85,56,76,40,68,92,64,77,49,70,42,62,85,54,72].map((v,i)=><i key={i} style={{height:`${v}%`,background:i<22?'#4868b5':'#dce1dc'}} />)}</div></div>
          <div className="summary-card split-card"><div className="card-kicker">YOUR DAY, AT A GLANCE <span className="kicker-icon"><Sparkles size={15}/></span></div><div className="donut-row"><div className="donut" style={{background:`conic-gradient(${totals.map((t,i)=>`${t.color} ${totals.slice(0,i).reduce((a,x)=>a+x.hours,0)/tracked*100}% ${(totals.slice(0,i).reduce((a,x)=>a+x.hours,0)+t.hours)/tracked*100}%`).join(',')})`}}><div><strong>{tracked.toFixed(1)}</strong><small>HOURS</small></div></div><div className="legend">{totals.slice(0,4).map(t=><div key={t.id}><i style={{background:t.color}}/><span>{t.name}</span><b>{Math.round(t.hours/tracked*100)}%</b></div>)}</div></div><div className="insight"><span>✳</span><p>Your biggest block was <strong>{totals[0]?.name.toLowerCase()}</strong>. Nice work showing up.</p></div></div>
        </section>
        <section className="timeline-section">
          <div className="section-heading"><div><h2>The shape of your day</h2><p>Every block tells a little story.</p></div><div className="timeline-actions"><button aria-label="Previous day" className="square-button" onClick={() => setDateOffset(prev => Math.max(-1, prev - 1))}><ChevronLeft size={17}/></button><button className="today-button" onClick={() => setDateOffset(0)}>Today</button><button aria-label="Next day" className="square-button" onClick={() => setDateOffset(prev => Math.min(1, prev + 1))}><ChevronRight size={17}/></button><span className="action-divider"/><button className="more-button">Day <ChevronDown size={14}/></button></div></div>
          <div className="timeline-card"><div className="timeline-scroll"><div className="timeline-inner" style={{width: `${50 + (dayEnd-dayStart)*hourWidth}px`}}><div className="hour-labels"><div className="gutter-label">YOUR LOG</div>{Array.from({length:dayEnd-dayStart+1},(_,i)=><div key={i} className="hour-label">{i === 0 ? '7 AM' : i < 5 ? `${i+7} AM` : i === 5 ? '12 PM' : `${i+7-12} PM`}</div>)}</div><div className="timeline-canvas"><div className="gutter"><span>ACTIVITY</span></div><div className="time-grid">{Array.from({length:dayEnd-dayStart+1},(_,i)=><i key={i}/>) }{entries.map((e,index)=>{const cat=categories.find(c=>c.id===e.category)!;return <button key={e.id} className="activity-block" style={{top:`${18+(index%3)*59}px`,left:`${(e.start-dayStart)*hourWidth+3}px`,width:`${Math.max((e.end-e.start)*hourWidth-6,42)}px`,background:`${cat.color}14`,borderLeftColor:cat.color,color:cat.color}} onClick={()=>setSelected(e)} title={`${e.title} · ${fmtHour(e.start)} – ${fmtHour(e.end)}`}><strong>{e.title}</strong><small>{fmtHour(e.start)} – {fmtHour(e.end)}</small></button>})}<div className="now-line" style={{left:`${(11.4-dayStart)*hourWidth}px`}}><i/></div></div></div><div className="timeline-footer"><div className="gutter-footer">A GOOD DAY IS A FULL DAY.</div><div className="footer-ticks">{Array.from({length:dayEnd-dayStart},(_,i)=><span key={i}>{i===0?'7a':i===5?'12p':i===12?'7p':''}</span>)}</div></div></div></div><div className="timeline-legend">{categories.map(c=><span key={c.id}><i style={{background:c.color}}/>{c.name}</span>)}<button onClick={openModal}><Plus size={13}/> Add activity</button></div></div>
        </section>
        <section className="entries-section"><div className="section-heading compact"><div><h2>What you got up to</h2><p>{entries.length} little moments, one day.</p></div><button className="text-button" onClick={openModal}>See all activity <ArrowUpRight size={14}/></button></div><div className="entry-list">{entries.slice(-4).reverse().map(e=>{const c=categories.find(cat=>cat.id===e.category)!;const Icon=c.icon;return <button className="entry-row" key={e.id} onClick={()=>setSelected(e)}><span className="entry-icon" style={{color:c.color,background:`${c.color}14`}}><Icon size={17}/></span><span className="entry-title"><strong>{e.title}</strong><small>{c.name}{e.note?` · ${e.note}`:''}</small></span><span className="entry-time">{fmtHour(e.start)} – {fmtHour(e.end)}</span><span className="entry-duration">{duration(e.start,e.end)}</span><ChevronRight className="entry-arrow" size={15}/></button>})}</div></section>
        <footer className="footer">A LITTLE MORE PRESENT, ONE DAY AT A TIME. <span>Powered by <strong>Codyza</strong><span className="footer-mark">✳</span></span></footer>
      </div>
    </main>
    {modal&&<div className="modal-backdrop" onClick={()=>setModal(false)}><form className="activity-modal" onClick={e=>e.stopPropagation()} onSubmit={save}><div className="modal-head"><div><span className="eyebrow">MAKE IT COUNT</span><h2>Log an activity</h2></div><button type="button" className="square-button" onClick={()=>setModal(false)}><X size={17}/></button></div><label>What were you up to?<input required autoFocus placeholder="e.g. Focus time, lunch with a friend…" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Category<div className="category-picker">{categories.map(c=><button type="button" key={c.id} className={form.category===c.id?'picked':''} onClick={()=>setForm({...form,category:c.id})}><i style={{background:c.color}}/>{c.name}</button>)}</div></label><div className="time-inputs"><label>Started<input required type="time" value={form.start} onChange={e=>setForm({...form,start:e.target.value})}/></label><label>Finished<input required type="time" value={form.end} onChange={e=>setForm({...form,end:e.target.value})}/></label></div><label>A note, if you like <input placeholder="Anything you want to remember?" value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></label><div className="modal-actions"><button type="button" className="cancel-button" onClick={()=>setModal(false)}>Cancel</button><button className="primary-button" type="submit"><Check size={16}/> Save activity</button></div></form></div>}
    {selected&&!modal&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="activity-modal detail-modal" onClick={e=>e.stopPropagation()}><button className="modal-close square-button" onClick={()=>setSelected(null)}><X size={17}/></button><span className="eyebrow">A MOMENT IN YOUR DAY</span><h2>{selected.title}</h2><p className="detail-category"><i style={{background:categories.find(c=>c.id===selected.category)?.color}}/>{categories.find(c=>c.id===selected.category)?.name}</p><div className="detail-times"><div><small>STARTED</small><strong>{fmtHour(selected.start)}</strong></div><div><small>FINISHED</small><strong>{fmtHour(selected.end)}</strong></div><div><small>TIME SPENT</small><strong>{duration(selected.start,selected.end)}</strong></div></div>{selected.note&&<p className="detail-note">{selected.note}</p>}<button className="delete-button" onClick={()=>{setEntries(entries.filter(e=>e.id!==selected.id));setSelected(null)}}>Remove this activity</button></div></div>}
  </div>
}
export default App
