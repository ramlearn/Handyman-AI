import { useState, useRef, useEffect } from 'react'
import './App.css'

interface AnalysisResult {
  problem?: string
  confidence?: number
  difficulty?: string
  safety_level?: string
  tools?: string[]
  repair_steps?: string[]
  professional_help_recommended?: boolean
  estimated_time?: string
}

interface AnalysisResponse {
  result?: string | AnalysisResult
  session_id?: string
}

interface HistoryItem {
  id: string
  problem: string
  category: string
  difficulty: string
  status: string
  date: string
}

function App() {
  const [view, setView] = useState<'landing' | 'diagnosis' | 'repair' | 'history' | 'tools' | 'about'>('landing')
  const [problemDesc, setProblemDesc] = useState('')
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null)
  const [maintenanceSchedule, setMaintenanceSchedule] = useState<string[]>([])
  const [completedTasks, setCompletedTasks] = useState<Record<number, boolean>>({})
  const fileInputRef = useRef<HTMLInputElement>(null)

  const toggleTask = (index: number) => {
    setCompletedTasks(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  useEffect(() => {
    fetch('http://localhost:8000/maintenance')
      .then(res => res.json())
      .then(data => setMaintenanceSchedule(data.schedule || []))
      .catch(err => console.error("Failed to load maintenance schedule:", err))
  }, [])

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleAnalyze = async () => {
    if (!problemDesc && !imagePreview) return
    setLoading(true)

    try {
      const response = await fetch('http://localhost:8000/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: problemDesc || "Visual analysis requested",
          image_data: imagePreview
        })
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      setAnalysis(data)
      setView('diagnosis')
    } catch (e) {
      console.error(e)
      setAnalysis({
        result: `Failed to analyze the issue. Error: ${e instanceof Error ? e.message : 'Unknown API Error'}. If you are using the free tier of Gemini, you may have hit the rate limit (5 requests per minute). Please wait 60 seconds and try again.`,
        session_id: ''
      })
      setView('diagnosis')
    } finally {
      setLoading(false)
    }
  }

  const triggerFileInput = () => {
    fileInputRef.current?.click()
  }

  const clearImage = (e: React.MouseEvent) => {
    e.stopPropagation()
    setImagePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const getSafetyColor = (level?: string) => {
    if (!level) return 'text-slate-500 bg-slate-100 border-slate-200'
    const l = level.toLowerCase()
    if (l === 'high') return 'text-red-700 bg-red-50 border-red-200'
    if (l === 'medium') return 'text-amber-700 bg-amber-50 border-amber-200'
    return 'text-green-700 bg-green-50 border-green-200'
  }

  // Mock Data for History
  const historyList: HistoryItem[] = [
    { id: '1', problem: 'Kitchen Sink Leak from Handle', category: 'Plumbing', difficulty: 'Beginner', status: 'Completed', date: '2026-06-28' },
    { id: '2', problem: 'Warm Living Room Wall Outlet', category: 'Electrical', difficulty: 'Advanced', status: 'Flagged (Safety Risk)', date: '2026-06-25' },
    { id: '3', problem: 'Washing Machine Not Defrosting/Cooling', category: 'Appliances', difficulty: 'Intermediate', status: 'Completed', date: '2026-06-20' },
  ]

  // Mock Data for Tools Library
  const toolsLibrary = [
    { name: 'Adjustable Wrench', category: 'Plumbing', desc: 'Versatile wrench for hex nuts, pipe fittings, and shut-off valves.', amzn: 'https://www.amazon.com/s?k=adjustable+wrench', hd: 'https://www.homedepot.com/s/adjustable%20wrench' },
    { name: 'Digital Multimeter', category: 'Electrical', desc: 'Measures voltage, current, and electrical resistance of compressor coils and switches.', amzn: 'https://www.amazon.com/s?k=digital+multimeter', hd: 'https://www.homedepot.com/s/digital%20multimeter' },
    { name: 'Non-Contact Voltage Tester', category: 'Electrical', desc: 'Safely detects AC voltage in outlets, switches, and wiring before handling.', amzn: 'https://www.amazon.com/s?k=non+contact+voltage+tester', hd: 'https://www.homedepot.com/s/non%20contact%20voltage%20tester' },
    { name: 'Thread Seal (Plumber\'s) Tape', category: 'Plumbing', desc: 'PTFE tape used to seal pipe threads and prevent leaks on showerheads or faucets.', amzn: 'https://www.amazon.com/s?k=teflon+tape', hd: 'https://www.homedepot.com/s/teflon%20tape' },
    { name: 'Putty Knife & Spackle', category: 'Drywall', desc: 'Used for patching drywall holes, cracks, and preparing wood surfaces.', amzn: 'https://www.amazon.com/s?k=putty+knife+and+spackle', hd: 'https://www.homedepot.com/s/putty%20knife%20and%20spackle' },
    { name: 'HVAC Coil Cleaner Brush', category: 'Maintenance', desc: 'Specifically designed for removing lint, dust, and pet hair from refrigerator coils.', amzn: 'https://www.amazon.com/s?k=refrigerator+coil+cleaner+brush', hd: 'https://www.homedepot.com/s/refrigerator%20coil%20cleaner%20brush' },
  ]

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-12 relative overflow-x-hidden flex flex-col justify-between">
      
      <div>
        {/* Top Navbar */}
        <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
          <div className="max-w-6xl mx-auto px-6 py-3 flex justify-between items-center">
            <div className="flex items-center cursor-pointer select-none" onClick={() => setView('landing')}>
              <img src="/logo.png" alt="HandyMan AI Logo" className="h-10 object-contain" />
            </div>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center space-x-8 text-sm font-bold text-slate-600">
              <button onClick={() => setView('landing')} className={`hover:text-blue-600 transition-colors ${view === 'landing' ? 'text-blue-600' : ''}`}>Home</button>
              <button onClick={() => setView('history')} className={`hover:text-blue-600 transition-colors ${view === 'history' ? 'text-blue-600' : ''}`}>Repair History</button>
              <button onClick={() => setView('tools')} className={`hover:text-blue-600 transition-colors ${view === 'tools' ? 'text-blue-600' : ''}`}>Tools Library</button>
              <button onClick={() => setView('about')} className={`hover:text-blue-600 transition-colors ${view === 'about' ? 'text-blue-600' : ''}`}>About ADK</button>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs bg-slate-100 border border-slate-200 text-slate-600 font-bold px-3 py-1 rounded-full">v2.0 (ADK)</span>
            </div>
          </div>
        </nav>

        {/* Main Content (Wide Desktop Layout) */}
        <main className="max-w-6xl mx-auto px-6 py-8">
          
          {/* Landing Page */}
          {view === 'landing' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Column: Promo / Copywriting */}
              <div className="lg:col-span-5 space-y-6 lg:mt-4">
                <div className="space-y-3">
                  <h1 className="text-4xl lg:text-5xl font-black text-slate-900 leading-tight">
                    Diagnose. <br/>Learn. Fix. <br/><span className="text-orange-500">DIY Made Easy.</span>
                  </h1>
                  <p className="text-slate-600 text-base font-medium leading-relaxed">
                    HandyMan AI combines computer vision and Retrieval-Augmented Generation (RAG) manuals to give you step-by-step instructions for any home repair task.
                  </p>
                </div>

                {/* Bullet Features */}
                <div className="space-y-4 pt-2">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 font-bold flex-shrink-0">📸</div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">Visual Diagnosis</h4>
                      <p className="text-xs text-slate-500">Upload a picture of your issue to automatically identify broken appliances or leaks.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold flex-shrink-0">📖</div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">Authoritative Manuals (RAG)</h4>
                      <p className="text-xs text-slate-500">Retrieves exact manufacturer details and manuals from local database chunks.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold flex-shrink-0">🛡️</div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">Safety First Guardrails</h4>
                      <p className="text-xs text-slate-500">Flags electrical, gas, or plumbing risks before you start working.</p>
                    </div>
                  </div>
                </div>

                {/* Monthly Maintenance Checklist (MCP Generated) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5 mt-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h4 className="font-black text-slate-800 text-sm">Monthly Maintenance</h4>
                    <span className="text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">MCP Active</span>
                  </div>
                  {maintenanceSchedule.length > 0 ? (
                    <div className="space-y-3.5">
                      <div className="space-y-2">
                        {maintenanceSchedule.map((task, i) => (
                          <label key={i} className={`flex items-start gap-2.5 text-xs font-bold cursor-pointer transition-all duration-200 ${
                            completedTasks[i] ? 'line-through text-slate-400 opacity-60' : 'text-slate-600 hover:text-slate-900'
                          }`}>
                            <input 
                              type="checkbox" 
                              checked={!!completedTasks[i]}
                              onChange={() => toggleTask(i)}
                              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500/20 cursor-pointer" 
                            />
                            <span>{task}</span>
                          </label>
                        ))}
                      </div>
                      {/* Interactive Progress Bar */}
                      <div className="pt-2.5 border-t border-slate-100 space-y-1.5">
                        <div className="flex justify-between text-[10px] font-black text-slate-500">
                          <span>Completion Progress</span>
                          <span>{Object.values(completedTasks).filter(Boolean).length} of {maintenanceSchedule.length} Done</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-emerald-500 transition-all duration-300"
                            style={{ width: `${(Object.values(completedTasks).filter(Boolean).length / maintenanceSchedule.length) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Loading checklist...</p>
                  )}
                </div>
              </div>

              {/* Right Column: Interactive Diagnostic Box */}
              <div className="lg:col-span-7 bg-white p-8 rounded-3xl shadow-md border border-slate-200/60 flex flex-col gap-6">
                <h2 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">Identify Your Problem</h2>
                
                {/* Image Upload Area */}
                <div 
                  onClick={triggerFileInput}
                  className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center gap-3 text-center cursor-pointer transition-all duration-200 ${
                    imagePreview 
                      ? 'border-blue-300 bg-blue-50/10' 
                      : 'border-slate-300 hover:border-blue-500 hover:bg-slate-50/50'
                  }`}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleImageChange}
                    accept="image/*"
                    className="hidden" 
                  />
                  
                  {imagePreview ? (
                    <div className="relative w-full aspect-video max-h-60 rounded-xl overflow-hidden shadow-sm border border-slate-200">
                      <img src={imagePreview} alt="Upload preview" className="w-full h-full object-contain bg-slate-900" />
                      <button 
                        onClick={clearImage}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white flex items-center justify-center shadow-lg transition-all"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center py-4">
                      <span className="text-4xl mb-2">📷</span>
                      <p className="text-sm font-bold text-slate-700">Drag & drop or click to upload photo</p>
                      <p className="text-xs text-slate-400 mt-1">Supports PNG, JPG (e.g., broken refrigerator, leaking pipe)</p>
                    </div>
                  )}
                </div>

                {/* Description Input */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider">Describe the symptoms</label>
                  <textarea 
                    value={problemDesc}
                    onChange={(e) => setProblemDesc(e.target.value)}
                    placeholder="Example: My refrigerator has stopped cooling. The light works, but the compressor is silent and it is warm inside."
                    className="w-full h-28 px-4 py-3 rounded-xl border border-slate-300/80 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm resize-none font-medium transition-all"
                  />
                </div>

                <button 
                  onClick={handleAnalyze}
                  disabled={loading || (!problemDesc && !imagePreview)}
                  className={`w-full py-4 px-6 rounded-2xl font-black text-base shadow-lg transition-all duration-300 flex items-center justify-center gap-2 ${
                    loading || (!problemDesc && !imagePreview)
                      ? 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20 hover:shadow-blue-500/35 hover:-translate-y-0.5'
                  }`}
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Orchestrating ADK Agents...</span>
                    </>
                  ) : (
                    <>
                      <span>Analyze Repair Issue</span>
                      <span>⚡</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Diagnosis Page */}
          {view === 'diagnosis' && analysis && (
            <div className="animate-in fade-in slide-in-from-right-8 duration-500 flex flex-col gap-6">
              
              {/* Header: Action / Title */}
              <div className="flex justify-between items-center">
                <button onClick={() => setView('landing')} className="text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1.5 text-sm transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path></svg>
                  Diagnose Another Issue
                </button>
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Session ID: {analysis.session_id || 'Mock'}</span>
              </div>

              {/* Error Message Layout */}
              {typeof analysis.result === 'string' ? (
                <div className="bg-white/95 backdrop-blur-md p-8 rounded-3xl shadow-xl border border-red-200">
                  <div className="flex items-center gap-3 text-red-600 mb-4">
                    <span className="text-3xl">⚠️</span>
                    <h3 className="text-xl font-black">Analysis Failure</h3>
                  </div>
                  <div className="text-slate-700 font-medium leading-relaxed whitespace-pre-wrap bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {analysis.result}
                  </div>
                  <button onClick={() => setView('landing')} className="mt-6 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-6 rounded-xl transition-all">
                    Back to Diagnostics
                  </button>
                </div>
              ) : (
                /* Two-Column Desktop Dashboard */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* Left Column (1/3 width): Diagnostic Summary cards */}
                  <div className="lg:col-span-4 space-y-6">
                    {/* Core Diagnostic Stats */}
                    <div className="bg-white/95 backdrop-blur-md p-6 rounded-2xl shadow-md border border-slate-200/60 space-y-4">
                      <h3 className="font-black text-slate-900 border-b border-slate-100 pb-2 text-base">Diagnostic Summary</h3>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="block text-slate-500 font-medium text-xs">Confidence</span>
                          <span className="font-extrabold text-slate-800 text-lg">{analysis.result?.confidence || 85}%</span>
                        </div>
                        <div>
                          <span className="block text-slate-500 font-medium text-xs">Difficulty</span>
                          <span className="font-extrabold text-slate-800 text-lg">{analysis.result?.difficulty || "Beginner"}</span>
                        </div>
                        <div>
                          <span className="block text-slate-500 font-medium text-xs">Estimated Time</span>
                          <span className="font-extrabold text-slate-800 text-lg">{analysis.result?.estimated_time || "30 mins"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Safety Indicator Card */}
                    <div className={`p-6 rounded-2xl shadow-md border bg-white/95 backdrop-blur-md space-y-3`}>
                      <div className="flex items-center justify-between">
                        <h3 className="font-black text-slate-900 text-base">Safety Assessment</h3>
                        <span className={`text-xs font-black px-3 py-1 rounded-full border ${getSafetyColor(analysis.result?.safety_level)}`}>
                          {analysis.result?.safety_level || "LOW"} Risk
                        </span>
                      </div>
                      
                      {analysis.result?.professional_help_recommended && (
                        <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl font-bold flex gap-2">
                          <span>🚨</span>
                          <span>Warning: Professional technician assistance is recommended for this repair. Proceed with caution.</span>
                        </div>
                      )}
                    </div>

                    {/* Tools Catalog */}
                    {!analysis.result?.professional_help_recommended && (
                      <div className="bg-white/95 backdrop-blur-md p-6 rounded-2xl shadow-md border border-slate-200/60">
                        <h3 className="font-black text-slate-900 mb-4 text-base">Tools You'll Need</h3>
                        <div className="space-y-2">
                          {(analysis.result?.tools || []).map((tool: string, i: number) => {
                            const links = (analysis.result as any)?.purchase_links?.[tool];
                            return (
                              <div key={i} className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                                <div className="flex items-center gap-2">
                                  <span className="text-xl">🔧</span>
                                  <span className="text-[11px] leading-tight font-bold text-slate-700">{tool}</span>
                                </div>
                                {links && (
                                  <div className="flex items-center space-x-1.5 flex-shrink-0">
                                    <a href={links.amazon} target="_blank" rel="noopener noreferrer" className="text-[9px] bg-amber-500 hover:bg-amber-600 text-slate-950 font-black px-2 py-1 rounded transition-colors" title="Buy on Amazon">
                                      AMZN
                                    </a>
                                    <a href={links.home_depot} target="_blank" rel="noopener noreferrer" className="text-[9px] bg-orange-600 hover:bg-orange-700 text-white font-black px-2 py-1 rounded transition-colors" title="Buy on Home Depot">
                                      HD
                                    </a>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column (2/3 width): Step by Step Recommendations */}
                  <div className="lg:col-span-8 bg-white/95 backdrop-blur-md p-8 rounded-2xl shadow-md border border-slate-200/60 space-y-6">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-xs font-black text-blue-600 uppercase tracking-wider">Recommended Fix</h3>
                        <h4 className="font-black text-slate-900 text-2xl mt-1">
                          {analysis.result?.problem ? `Fix: ${analysis.result.problem}` : 'Repair Steps'}
                        </h4>
                      </div>
                      <button onClick={() => setView('repair')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-5 rounded-xl transition-all shadow-md text-sm">
                        View Full Instructions
                      </button>
                    </div>

                    {/* Step Preview list */}
                    <ol className="space-y-4">
                      {(analysis.result?.repair_steps || []).map((step: string, i: number) => (
                        <li key={i} className="text-sm text-slate-700 flex gap-3.5 bg-slate-50/50 p-3.5 rounded-xl border border-slate-100">
                          <span className="font-black text-blue-600 text-base">{i + 1}.</span>
                          <span className="font-medium pt-0.5 leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Repair View (Focus Mode) */}
          {view === 'repair' && analysis && (
            <div className="animate-in fade-in slide-in-from-right-8 duration-500 flex flex-col gap-6">
               <button onClick={() => setView('diagnosis')} className="text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1.5 text-sm transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7"></path></svg>
                Back to Diagnosis
              </button>
              
              <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-md border border-slate-200/60 p-8 max-w-4xl mx-auto w-full">
                <h2 className="text-3xl font-black text-slate-900 mb-6 border-b border-slate-100 pb-4">Full Repair Instructions</h2>
                
                <div className="space-y-6">
                  {typeof analysis.result === 'string' ? (
                    <div className="prose max-w-none text-slate-700 whitespace-pre-wrap">
                      {analysis.result}
                    </div>
                  ) : (
                    <>
                      {(analysis.result?.repair_steps || []).map((step: string, i: number) => (
                        <div key={i} className="flex gap-4 p-4 bg-slate-50/80 rounded-xl border border-slate-100 shadow-sm items-start">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                            {i + 1}
                          </div>
                          <p className="text-slate-700 pt-1 text-sm font-medium leading-relaxed">{step}</p>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Repair History View */}
          {view === 'history' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <h2 className="text-3xl font-black text-slate-900 border-b border-slate-200 pb-4">Repair Diagnosis History</h2>
              <div className="bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-black text-slate-500 uppercase tracking-wider">
                      <th className="px-6 py-4">Repair Problem</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4">Difficulty</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Date Logged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm font-bold text-slate-700">
                    {historyList.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-slate-900 font-extrabold">{item.problem}</td>
                        <td className="px-6 py-4">
                          <span className="bg-slate-100 text-slate-800 text-[10px] px-2.5 py-0.5 rounded-full">{item.category}</span>
                        </td>
                        <td className="px-6 py-4">{item.difficulty}</td>
                        <td className="px-6 py-4">
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full ${
                            item.status.includes('Safety') 
                              ? 'bg-red-50 text-red-700 border border-red-100'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-500 font-medium">{item.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tools Library View */}
          {view === 'tools' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <div className="border-b border-slate-200 pb-4 flex justify-between items-end">
                <div>
                  <h2 className="text-3xl font-black text-slate-900">Interactive Tools Library</h2>
                  <p className="text-sm text-slate-500 font-bold mt-1">Catalog of standard household DIY tools with direct purchasing links.</p>
                </div>
                <span className="text-xs bg-blue-50 text-blue-800 font-extrabold px-3 py-1 rounded-full border border-blue-200">{toolsLibrary.length} Tools Registered</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {toolsLibrary.map((tool, i) => (
                  <div key={i} className="bg-white p-6 rounded-2xl shadow-md border border-slate-200 flex flex-col justify-between h-48 hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
                    <div className="space-y-2.5">
                      <div className="flex justify-between items-center">
                        <span className="text-2xl">🔧</span>
                        <span className="text-[10px] bg-slate-100 text-slate-800 font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">{tool.category}</span>
                      </div>
                      <h3 className="font-extrabold text-slate-900 text-base leading-tight">{tool.name}</h3>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-2">{tool.desc}</p>
                    </div>
                    <div className="flex gap-2.5 pt-3 border-t border-slate-100">
                      <a href={tool.amzn} target="_blank" rel="noopener noreferrer" className="flex-1 text-center bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black py-2 rounded-lg transition-colors">
                        Amazon
                      </a>
                      <a href={tool.hd} target="_blank" rel="noopener noreferrer" className="flex-1 text-center bg-orange-600 hover:bg-orange-700 text-white text-xs font-black py-2 rounded-lg transition-colors">
                        Home Depot
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* About ADK View */}
          {view === 'about' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto space-y-6">
              <h2 className="text-3xl font-black text-slate-900 border-b border-slate-200 pb-4">Agent Development Kit (ADK)</h2>
              
              <div className="bg-white p-8 rounded-2xl shadow-md border border-slate-200 space-y-6 text-slate-700 leading-relaxed font-medium">
                <div className="space-y-2">
                  <span className="text-xs font-black uppercase text-blue-600 tracking-wider">Orchestration Framework</span>
                  <h3 className="text-xl font-extrabold text-slate-900">Google ADK 2.0 Workflows</h3>
                  <p className="text-sm">
                    This project orchestrates its multi-agent diagnostic logic using Google's **Agent Development Kit (ADK 2.0)**. 
                    Unlike basic single-prompt setups, ADK constructs a structured execution graph (DAG) where nodes pass schemas, manage shared state, and implement safety logic.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                  <div className="space-y-2">
                    <h4 className="font-extrabold text-slate-900 text-sm">💡 Single-LLM Graph Pattern</h4>
                    <p className="text-xs text-slate-500">
                      To bypass highly restrictive rate limits on free-tier Gemini API keys, we collapsed the workflow to use a single multimodal intelligence node at the start. 
                      Downstream agents are resolved as ultra-fast, local Python extractor nodes that pull segments out of the unified state.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-extrabold text-slate-900 text-sm">🔌 Model Context Protocol</h4>
                    <p className="text-xs text-slate-500">
                      Tools (like tool catalogs, safety checkers, and Home Depot/Amazon lookup functions) are decoupled entirely using the official **MCP (Model Context Protocol)** standard via a standalone `fastmcp` python server.
                    </p>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-xs text-blue-800 font-bold space-y-1.5 mt-6">
                  <span className="block text-sm">⚡ Project Deliverables Completed</span>
                  <ul className="list-disc list-inside space-y-0.5 text-blue-700">
                    <li>ADK 2.0 Orchestrator graph defined in <code>app/agent.py</code></li>
                    <li>FastAPI endpoint layer implementing CORS in <code>app/api.py</code></li>
                    <li>Ingestion and retrieval vector RAG logic in <code>app/rag.py</code></li>
                    <li>Decoupled MCP standard tool server in <code>mcp_servers/handyman_mcp.py</code></li>
                    <li>Comprehensive, responsive React + Tailwind desktop dashboard</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Simple Footer */}
      <footer className="w-full bg-white border-t border-slate-200 py-6 mt-auto">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center text-xs text-slate-500 font-bold gap-3">
          <span>&copy; {new Date().getFullYear()} HANDYMAN AI. All rights reserved.</span>
          <div className="flex space-x-6">
            <span className="hover:text-blue-600 transition-colors cursor-pointer">Terms of Service</span>
            <span className="hover:text-blue-600 transition-colors cursor-pointer">Privacy Policy</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
