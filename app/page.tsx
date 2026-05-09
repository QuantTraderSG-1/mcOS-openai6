'use client'

import { useState, useRef, useCallback, useEffect } from 'react'

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
interface Stats    { focus: number; hustle: number; sleep: number; socialXP: number }
interface Quest    { id: number; type: 'main'|'side'|'boss'; title: string; xp: number; action: string; emoji: string; completed?: boolean }
interface Character { characterClass: string; level: number; title: string; backstory: string; stats: Stats; quests: Quest[]; npcGreeting: string; visualObservations?: string }
interface AuditResult { roast: string; characterFlaw: string; verdict: string; recoveryPlan: { money: string[]; fitness: string[]; mental: string[] }; newQuests: Quest[] }
interface KaraokeResult { genre: string; performanceTitle: string; lyrics: string; emotions: string[]; distortions: Array<{name:string;example:string}>; reframe: string; action: string; xp: number; newQuest?: Quest }
interface StartupResult { startupName: string; tagline: string; elevatorPitch: string; vcRoast: string[]; unfairAdvantage: string; landingPage: {hero:string;subheadline:string;features:string[];cta:string}; experiments: string[]; verdict: string; viabilityScore: number }
interface RealityComment { text: string; time: string }
interface DeluluResult { movieTitle: string; genre: string; tagline: string; rating: string; narration: string; actTitle: string; epicMoment: string; soundtrack: string; xp: number }

type Tab         = 'quest'|'audit'|'karaoke'|'startup'|'reality'|'delulu'
type VideoStatus = 'idle'|'script'|'submitting'|'generating'|'done'|'image-fallback'|'failed'

// ─────────────────────────────────────────────
// SMALL COMPONENTS
// ─────────────────────────────────────────────
function Dots() {
  return <span className="inline-flex gap-1 ml-1"><span className="dot1 w-1 h-1 bg-violet-400 rounded-full inline-block"/><span className="dot2 w-1 h-1 bg-violet-400 rounded-full inline-block"/><span className="dot3 w-1 h-1 bg-violet-400 rounded-full inline-block"/></span>
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-zinc-400 uppercase tracking-wider">{label}</span>
        <span className="text-zinc-300 font-medium">{value}/10</span>
      </div>
      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-1000 ${color}`} style={{ width:`${value*10}%` }}/>
      </div>
    </div>
  )
}

function QuestCard({ quest, onComplete }: { quest: Quest; onComplete: (id:number,xp:number)=>void }) {
  const s = {
    main: { border:'border-l-violet-500', badge:'bg-violet-500/20 text-violet-300', xp:'text-violet-400' },
    side: { border:'border-l-teal-500',   badge:'bg-teal-500/20 text-teal-300',     xp:'text-teal-400'   },
    boss: { border:'border-l-rose-500',   badge:'bg-rose-500/20 text-rose-300',     xp:'text-rose-400'   },
  }[quest.type]
  return (
    <div className={`quest-${quest.type} bg-zinc-900/60 border border-zinc-800 border-l-2 ${s.border} rounded-lg p-3 mb-2 transition-all ${quest.completed?'opacity-40':''}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span>{quest.emoji}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${s.badge}`}>{quest.type.toUpperCase()}</span>
            <span className={`text-xs font-medium ${s.xp}`}>+{quest.xp} XP</span>
          </div>
          <p className="text-sm font-medium text-zinc-200">{quest.title}</p>
          <p className="text-xs text-zinc-500 mt-1">{quest.action}</p>
        </div>
        {!quest.completed
          ? <button onClick={()=>onComplete(quest.id,quest.xp)} className="shrink-0 w-6 h-6 rounded border border-zinc-700 hover:border-violet-500 hover:bg-violet-500/20 transition-all flex items-center justify-center text-xs">✓</button>
          : <span className="text-xs text-zinc-600">Done</span>
        }
      </div>
    </div>
  )
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-zinc-900/80 border border-zinc-800 rounded-2xl ${className}`}>{children}</div>
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-zinc-500 text-xs uppercase tracking-wider mb-3">{children}</p>
}

// ─────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────
export default function LifeOS() {
  const [screen, setScreen]   = useState<'origin'|'dashboard'>('origin')
  const [tab, setTab]         = useState<Tab>('quest')
  const [char, setChar]       = useState<Character|null>(null)
  const [quests, setQuests]   = useState<Quest[]>([])
  const [xp, setXP]           = useState(0)
  const [xpPop, setXpPop]     = useState<string|null>(null)
  const [originMode, setOriginMode] = useState<'text'|'photo'>('text')

  // Origin
  const [originText, setOriginText]   = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [isCreating, setIsCreating]   = useState(false)
  const [createErr, setCreateErr]     = useState('')
  const recogRef = useRef<SpeechRecognition|null>(null)

  // Photo snap
  const [snapStream, setSnapStream]   = useState<MediaStream|null>(null)
  const [snapLoading, setSnapLoading] = useState(false)
  const [snapErr, setSnapErr]         = useState('')
  const snapVideoRef  = useRef<HTMLVideoElement>(null)
  const snapCanvasRef = useRef<HTMLCanvasElement>(null)

  // Audit
  const [auditText, setAuditText]     = useState('')
  const [auditFiles, setAuditFiles]   = useState<File[]>([])
  const [isAuditing, setIsAuditing]   = useState(false)
  const [auditResult, setAuditResult] = useState<AuditResult|null>(null)
  const [auditSub, setAuditSub]       = useState<'money'|'fitness'|'mental'>('money')
  const auditFileRef = useRef<HTMLInputElement>(null)

  // Karaoke
  const [kText, setKText]         = useState('')
  const [kGenre, setKGenre]       = useState('rap')
  const [isKaraoke, setIsKaraoke] = useState(false)
  const [kResult, setKResult]     = useState<KaraokeResult|null>(null)

  // Startup
  const [sText, setSText]         = useState('')
  const [isStartup, setIsStartup] = useState(false)
  const [sResult, setSResult]     = useState<StartupResult|null>(null)

  // Reality
  const [camOn, setCamOn]             = useState(false)
  const [autoCapture, setAutoCapture] = useState(false)
  const [comments, setComments]       = useState<RealityComment[]>([])
  const [capturing, setCapturing]     = useState(false)
  const [camErr, setCamErr]           = useState('')
  const videoRef    = useRef<HTMLVideoElement>(null)
  const canvasRef   = useRef<HTMLCanvasElement>(null)
  const streamRef   = useRef<MediaStream|null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval>|null>(null)
  const commEndRef  = useRef<HTMLDivElement>(null)

  // Delulu
  const [dText, setDText]                       = useState('')
  const [dFile, setDFile]                       = useState<File|null>(null)
  const [dPreview, setDPreview]                 = useState<string|null>(null)
  const [dResult, setDResult]                   = useState<DeluluResult|null>(null)
  const [videoStatus, setVideoStatus]           = useState<VideoStatus>('idle')
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string|null>(null)
  const [fallbackImageUrl, setFallbackImageUrl] = useState<string|null>(null)
  const [pollRequestId, setPollRequestId]       = useState<string|null>(null)
  const [pollModelId, setPollModelId]           = useState<string|null>(null)
  const pollRef  = useRef<ReturnType<typeof setTimeout>|null>(null)
  const dFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => { commEndRef.current?.scrollIntoView({ behavior:'smooth' }) }, [comments])
  useEffect(() => { if (tab !== 'reality') stopCam() }, [tab]) // eslint-disable-line
  useEffect(() => {
    if (screen === 'dashboard') { snapStream?.getTracks().forEach(t=>t.stop()); setSnapStream(null) }
  }, [screen]) // eslint-disable-line

  // Poll fal.ai
  useEffect(() => {
    if (!pollRequestId || !pollModelId || videoStatus !== 'generating') return
    let cancelled = false
    const poll = async () => {
      try {
        const res  = await fetch(`/api/delulu-video/status?requestId=${encodeURIComponent(pollRequestId)}&modelId=${encodeURIComponent(pollModelId)}`)
        const data = await res.json()
        if (cancelled) return
        if (data.status === 'COMPLETED') { setGeneratedVideoUrl(data.videoUrl); setVideoStatus('done'); if (dResult) speak(dResult.narration) }
        else if (data.status === 'FAILED') setVideoStatus('failed')
        else pollRef.current = setTimeout(poll, 3000)
      } catch { if (!cancelled) pollRef.current = setTimeout(poll, 4000) }
    }
    pollRef.current = setTimeout(poll, 3000)
    return () => { cancelled = true; if (pollRef.current) clearTimeout(pollRef.current) }
  }, [pollRequestId, pollModelId, videoStatus]) // eslint-disable-line

  const pop = (n: number) => { setXpPop(`+${n} XP`); setTimeout(()=>setXpPop(null), 1500) }

  const speak = useCallback(async (text: string) => {
    try {
      const r = await fetch('/api/speak',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})})
      const d = await r.json()
      if (d.audioBase64) { new Audio(`data:audio/mpeg;base64,${d.audioBase64}`).play(); return }
    } catch {}
    if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(text); u.rate=0.9; window.speechSynthesis.speak(u) }
  }, [])

  const b64 = (f: File): Promise<string> => new Promise((res,rej) => { const r=new FileReader(); r.onload=()=>res((r.result as string).split(',')[1]); r.onerror=rej; r.readAsDataURL(f) })

  const toggleVoice = useCallback(() => {
    if (isRecording) { recogRef.current?.stop(); setIsRecording(false); return }
    const SR = (window as unknown as {SpeechRecognition?:typeof SpeechRecognition;webkitSpeechRecognition?:typeof SpeechRecognition}).SpeechRecognition || (window as unknown as {webkitSpeechRecognition?:typeof SpeechRecognition}).webkitSpeechRecognition
    if (!SR) { alert('Voice not supported. Use Chrome or Edge.'); return }
    const r = new SR(); r.continuous=true; r.interimResults=false; r.lang='en-US'
    r.onstart=()=>setIsRecording(true); r.onend=()=>setIsRecording(false)
    r.onresult=(e:SpeechRecognitionEvent)=>setOriginText(p=>p?p+' '+Array.from(e.results).map(x=>x[0].transcript).join(' '):Array.from(e.results).map(x=>x[0].transcript).join(' '))
    r.start(); recogRef.current=r
  }, [isRecording])

  const startSnapCam = async () => {
    setSnapErr('')
    try {
      const s = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}})
      setSnapStream(s)
      if (snapVideoRef.current) { snapVideoRef.current.srcObject=s; await snapVideoRef.current.play() }
    } catch { setSnapErr('Camera access denied.') }
  }
  const stopSnapCam = useCallback(() => {
    snapStream?.getTracks().forEach(t=>t.stop()); setSnapStream(null)
    if (snapVideoRef.current) snapVideoRef.current.srcObject=null
  }, [snapStream])

  const takeSelfie = async () => {
    if (!snapVideoRef.current||!snapCanvasRef.current) return
    setSnapLoading(true); setCreateErr('')
    const c=snapCanvasRef.current; c.width=snapVideoRef.current.videoWidth||640; c.height=snapVideoRef.current.videoHeight||480
    c.getContext('2d')?.drawImage(snapVideoRef.current,0,0)
    const imageData=c.toDataURL('image/jpeg',0.85).split(',')[1]
    stopSnapCam()
    try {
      const res=await fetch('/api/describe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({imageData})})
      if (!res.ok) throw new Error()
      const data:Character=await res.json()
      setChar(data); setQuests(data.quests); setXP(data.level*100); setScreen('dashboard')
      setTimeout(()=>speak(data.npcGreeting),600)
    } catch { setCreateErr('Failed to analyze photo. Check your OPENAI_API_KEY.') }
    finally { setSnapLoading(false) }
  }

  const handleCreate = async () => {
    if (!originText.trim()) return
    setIsCreating(true); setCreateErr('')
    try {
      const res=await fetch('/api/quest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:originText})})
      if (!res.ok) throw new Error()
      const data:Character=await res.json()
      setChar(data); setQuests(data.quests); setXP(data.level*100); setScreen('dashboard')
      setTimeout(()=>speak(data.npcGreeting),600)
    } catch { setCreateErr('Failed to create character. Is OPENAI_API_KEY set in .env.local?') }
    finally { setIsCreating(false) }
  }

  const doneQuest = (id:number,xpVal:number) => {
    setQuests(p=>p.map(q=>q.id===id?{...q,completed:true}:q)); setXP(p=>p+xpVal); pop(xpVal); speak(`Quest complete! +${xpVal} XP.`)
  }

  const handleAudit = async () => {
    if (!auditText.trim()&&auditFiles.length===0) return
    setIsAuditing(true); setAuditResult(null)
    try {
      const imageData=await Promise.all(auditFiles.filter(f=>f.type.startsWith('image/')).map(async f=>({data:await b64(f),mimeType:f.type})))
      const res=await fetch('/api/audit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:auditText,characterClass:char?.characterClass,imageData})})
      if (!res.ok) throw new Error()
      const data:AuditResult=await res.json()
      setAuditResult(data)
      if (data.newQuests?.length) setQuests(p=>[...p,...data.newQuests])
      setTimeout(()=>speak(data.roast.slice(0,180)),300)
    } catch { alert('Audit failed. Check your OPENAI_API_KEY.') }
    finally { setIsAuditing(false) }
  }

  const handleKaraoke = async () => {
    if (!kText.trim()) return
    setIsKaraoke(true); setKResult(null)
    try {
      const res=await fetch('/api/karaoke',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:kText,genre:kGenre,characterClass:char?.characterClass})})
      if (!res.ok) throw new Error()
      const data:KaraokeResult=await res.json()
      setKResult(data)
      if (data.newQuest) setQuests(p=>[...p,data.newQuest!])
      if (data.xp){setXP(p=>p+data.xp);pop(data.xp)}
      setTimeout(()=>speak(data.lyrics.split('\n').slice(0,4).join(' ')),300)
    } catch { alert('Karaoke failed.') }
    finally { setIsKaraoke(false) }
  }

  const handleStartup = async () => {
    if (!sText.trim()) return
    setIsStartup(true); setSResult(null)
    try {
      const res=await fetch('/api/startup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:sText,characterClass:char?.characterClass})})
      if (!res.ok) throw new Error()
      const data:StartupResult=await res.json()
      setSResult(data)
      setTimeout(()=>speak(`${data.startupName}. ${data.tagline}. ${data.verdict}`),300)
    } catch { alert('Startup failed.') }
    finally { setIsStartup(false) }
  }

  const startCam = async () => {
    setCamErr('')
    try {
      const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}})
      if (videoRef.current){videoRef.current.srcObject=s;await videoRef.current.play()}
      streamRef.current=s; setCamOn(true)
    } catch { setCamErr('Camera access denied.') }
  }
  const stopCam = useCallback(()=>{
    if(intervalRef.current){clearInterval(intervalRef.current);intervalRef.current=null}
    streamRef.current?.getTracks().forEach(t=>t.stop()); streamRef.current=null
    if(videoRef.current) videoRef.current.srcObject=null
    setCamOn(false); setAutoCapture(false)
  },[])

  const captureComment = useCallback(async()=>{
    if(!videoRef.current||!canvasRef.current||capturing) return
    setCapturing(true)
    try {
      const c=canvasRef.current; c.width=videoRef.current.videoWidth||640; c.height=videoRef.current.videoHeight||480
      c.getContext('2d')?.drawImage(videoRef.current,0,0)
      const imageData=c.toDataURL('image/jpeg',0.7).split(',')[1]
      const res=await fetch('/api/reality',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({imageData,characterClass:char?.characterClass,previousComments:comments.slice(-3)})})
      const data=await res.json()
      setComments(p=>[...p,{text:data.commentary,time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}])
      speak(data.commentary)
    } catch { setComments(p=>[...p,{text:'Signal lost.',time:new Date().toLocaleTimeString()}]) }
    finally { setCapturing(false) }
  },[capturing,char,comments,speak])

  const toggleAuto = useCallback(()=>{
    if(autoCapture){if(intervalRef.current){clearInterval(intervalRef.current);intervalRef.current=null};setAutoCapture(false)}
    else{captureComment();intervalRef.current=setInterval(captureComment,15000);setAutoCapture(true)}
  },[autoCapture,captureComment])

  const handleDelulu = async () => {
    if (!dText.trim()&&!dFile) return
    setDResult(null); setGeneratedVideoUrl(null); setFallbackImageUrl(null); setPollRequestId(null); setPollModelId(null)
    setVideoStatus('script')
    let scriptData: DeluluResult|null = null
    try {
      const imageData=dFile&&dFile.type.startsWith('image/')?await b64(dFile):null
      const res=await fetch('/api/delulu',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:dText,imageData,characterClass:char?.characterClass})})
      if (!res.ok) throw new Error()
      scriptData=await res.json() as DeluluResult
      setDResult(scriptData)
      if(scriptData.xp){setXP(p=>p+scriptData!.xp);pop(scriptData.xp)}
    } catch { alert('Failed to generate trailer script.'); setVideoStatus('idle'); return }
    setVideoStatus('submitting')
    try {
      const imageData=dFile&&dFile.type.startsWith('image/')?await b64(dFile):null
      const res=await fetch('/api/delulu-video',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({deluluResult:scriptData,imageData,characterDescription:char?.backstory||'',textInput:dText})})
      if (!res.ok) throw new Error()
      const data=await res.json()
      if (data.isImageFallback){setFallbackImageUrl(data.fallbackImageUrl);setVideoStatus('image-fallback');setTimeout(()=>speak(scriptData!.narration),400)}
      else{setPollRequestId(data.requestId);setPollModelId(data.modelId);setVideoStatus('generating')}
    } catch { setVideoStatus('failed') }
  }

  const resetDelulu = () => {
    if(pollRef.current) clearTimeout(pollRef.current)
    setDResult(null); setGeneratedVideoUrl(null); setFallbackImageUrl(null)
    setVideoStatus('idle'); setPollRequestId(null); setPollModelId(null)
    setDText(''); setDFile(null); setDPreview(null)
  }

  const maxXP=(char?.level||1)*500
  const xpPct=Math.min((xp/maxXP)*100,100)
  const activeQ=quests.filter(q=>!q.completed)
  const doneQ=quests.filter(q=>q.completed)

  const TABS = [
    {id:'quest'   as Tab, label:'⚔️ Quests',      bg:'bg-violet-600'},
    {id:'audit'   as Tab, label:'🔥 Life Audit',   bg:'bg-rose-600'  },
    {id:'karaoke' as Tab, label:'🎵 Karaoke',      bg:'bg-teal-600'  },
    {id:'startup' as Tab, label:'🚀 Startup',      bg:'bg-amber-600' },
    {id:'reality' as Tab, label:'📷 Reality',      bg:'bg-sky-600'   },
    {id:'delulu'  as Tab, label:'🎬 Delulu',       bg:'bg-pink-600'  },
  ]

  // ─── ORIGIN ──────────────────────────────────────────────────
  if (screen==='origin') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage:'linear-gradient(rgba(139,92,246,0.3) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,0.3) 1px,transparent 1px)', backgroundSize:'40px 40px' }}/>
        <div className="relative z-10 w-full max-w-xl">
          {/* Logo */}
          <div className="text-center mb-10">
            <div className="inline-block px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-400 text-xs tracking-widest uppercase mb-6">◆ New Game ◆</div>
            <h1 className="text-5xl font-bold mb-3 bg-gradient-to-r from-violet-400 via-purple-300 to-amber-400 bg-clip-text text-transparent">
              life<span className="text-violet-400">.</span>os
            </h1>
            <p className="text-zinc-400 text-lg">Your life is an RPG. Time to actually play it.</p>
          </div>

          {/* Mode toggle */}
          <div className="flex gap-2 mb-4 bg-zinc-900/50 p-1 rounded-xl border border-zinc-800">
            <button onClick={()=>{setOriginMode('text');stopSnapCam()}} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${originMode==='text'?'bg-violet-600 text-white':'text-zinc-500 hover:text-zinc-300'}`}>💬 Describe yourself</button>
            <button onClick={()=>{setOriginMode('photo');if(originMode!=='photo')startSnapCam()}} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${originMode==='photo'?'bg-violet-600 text-white':'text-zinc-500 hover:text-zinc-300'}`}>📸 Snap a photo</button>
          </div>

          {/* Text mode */}
          {originMode==='text'&&(
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 bg-violet-500 rounded-full animate-pulse"/>
                <p className="text-zinc-400 text-sm">Your job, your habits, what you&apos;re avoiding right now.</p>
              </div>
              <textarea value={originText} onChange={e=>setOriginText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&e.metaKey)handleCreate()}} placeholder="e.g. I'm a software engineer who hasn't shipped anything in 3 weeks, I have 47 browser tabs open, I told myself I'd go to the gym 'tomorrow' for 2 months..." className="w-full h-36 bg-zinc-950 border border-zinc-700 rounded-xl p-4 text-zinc-200 text-sm placeholder:text-zinc-600"/>
              <div className="flex items-center gap-3 mt-4">
                <button onClick={toggleVoice} className={`p-3 rounded-xl border transition-all ${isRecording?'border-rose-500 bg-rose-500/20 text-rose-400':'border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-violet-500 hover:text-violet-400'}`}>{isRecording?'⏹':'🎤'}</button>
                {isRecording&&<span className="text-rose-400 text-sm animate-pulse">Listening<Dots /></span>}
                <button onClick={handleCreate} disabled={!originText.trim()||isCreating} className="flex-1 py-3 bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-semibold rounded-xl transition-all">
                  {isCreating?<span className="flex items-center justify-center gap-2">Creating your character<Dots /></span>:'⚔️ Begin Quest ⚔️'}
                </button>
              </div>
              {createErr&&<p className="mt-3 text-rose-400 text-sm">{createErr}</p>}
              <p className="text-center text-zinc-600 text-xs mt-4">Cmd+Enter to submit</p>
            </Card>
          )}

          {/* Photo mode */}
          {originMode==='photo'&&(
            <Card className="overflow-hidden">
              <div className="relative bg-zinc-950 aspect-video flex items-center justify-center">
                <video ref={snapVideoRef} style={{ width:'100%',height:'100%',objectFit:'cover',display:snapStream?'block':'none' }} muted playsInline/>
                <canvas ref={snapCanvasRef} style={{ display:'none' }}/>
                {!snapStream&&!snapLoading&&(
                  <div className="text-center">
                    <div className="text-5xl mb-4">📸</div>
                    <p className="text-zinc-500 text-sm">AI reads your outfit, environment &amp; vibe</p>
                    {snapErr&&<p className="text-rose-400 text-xs mt-2 px-4">{snapErr}</p>}
                  </div>
                )}
                {snapLoading&&(
                  <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-3">
                    <div className="w-10 h-10 rounded-full border-2 border-violet-500 border-t-transparent" style={{ animation:'spin 0.8s linear infinite' }}/>
                    <p className="text-violet-300 text-sm">Reading your vibe…</p>
                  </div>
                )}
                {snapStream&&!snapLoading&&(
                  <div className="absolute top-3 left-3 flex items-center gap-2 bg-black/50 px-3 py-1 rounded-full">
                    <div className="w-2 h-2 rounded-full bg-rose-500" style={{ animation:'pulse 1.5s infinite' }}/>
                    <span className="text-white text-xs">LIVE</span>
                  </div>
                )}
              </div>
              <div className="p-4 flex gap-3">
                {!snapStream
                  ?<button onClick={startSnapCam} className="flex-1 py-3 bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-xl transition-all">📷 Open Camera</button>
                  :<button onClick={takeSelfie} disabled={snapLoading} className="flex-1 py-3 bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-semibold rounded-xl transition-all">📸 Snap &amp; Analyze</button>
                }
              </div>
              {createErr&&<p className="px-4 pb-4 text-rose-400 text-sm">{createErr}</p>}
            </Card>
          )}

          {/* Mode preview pills */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            {TABS.map(t=>(
              <div key={t.id} className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-3 text-center">
                <p className="text-zinc-500 text-xs">{t.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ─── DASHBOARD ───────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col">
      {xpPop&&<div className="xp-pop fixed top-20 right-8 z-50 text-amber-400 font-bold text-lg">{xpPop}</div>}

      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">
          <button onClick={()=>{stopCam();setScreen('origin')}} className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors">◀ Menu</button>
          <div className="flex-1 flex items-center gap-3">
            <div className="h-2 bg-zinc-800 rounded-full flex-1 overflow-hidden">
              <div className="xp-bar h-full rounded-full" style={{ width:`${xpPct}%` }}/>
            </div>
            <span className="text-amber-400 text-xs font-medium whitespace-nowrap">{xp} / {maxXP} XP</span>
          </div>
          <span className="text-violet-400 text-xs bg-violet-500/10 px-2 py-1 rounded-lg border border-violet-500/20">Lv.{char?.level}</span>
          <span className="text-zinc-300 text-sm font-medium hidden sm:block truncate max-w-[180px]">{char?.characterClass}</span>
        </div>
      </div>

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 py-6 flex gap-6">

        {/* Sidebar */}
        <div className="w-64 shrink-0 hidden lg:block">
          <Card className="p-4 mb-4">
            <div className="text-center mb-4">
              <div className="w-16 h-16 rounded-full bg-violet-500/10 border-2 border-violet-500/40 flex items-center justify-center text-3xl mx-auto mb-3">🧙</div>
              <p className="text-violet-300 font-semibold text-sm">{char?.characterClass}</p>
              <p className="text-zinc-500 text-xs mt-0.5">{char?.title}</p>
            </div>
            <p className="text-zinc-500 text-xs italic mb-3 border-l-2 border-zinc-700 pl-3">{char?.backstory}</p>
            {char?.visualObservations&&<p className="text-zinc-600 text-xs italic mb-3 pl-3">{char.visualObservations}</p>}
            <div className="border-t border-zinc-800 pt-3">
              <SectionLabel>Stats</SectionLabel>
              <StatBar label="Focus"     value={char?.stats.focus    ??5} color="bg-violet-500"/>
              <StatBar label="Hustle"    value={char?.stats.hustle   ??5} color="bg-amber-500"/>
              <StatBar label="Sleep"     value={char?.stats.sleep    ??5} color="bg-teal-500"/>
              <StatBar label="Social XP" value={char?.stats.socialXP ??5} color="bg-sky-500"/>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <SectionLabel>Quest Board</SectionLabel>
              <span className="text-xs text-zinc-600 mb-3">{doneQ.length}/{quests.length}</span>
            </div>
            {activeQ.length===0
              ?<p className="text-zinc-600 text-xs text-center py-4">All done!</p>
              :activeQ.slice(0,5).map(q=><QuestCard key={q.id} quest={q} onComplete={doneQuest}/>)
            }
          </Card>
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0">

          {/* NPC greeting */}
          {char?.npcGreeting&&(
            <div className="bg-violet-950/30 border border-violet-800/40 rounded-xl p-4 mb-5 flex gap-3">
              <span className="text-2xl">🧙</span>
              <p className="text-violet-200 text-sm italic">&ldquo;{char.npcGreeting}&rdquo;</p>
            </div>
          )}

          {/* Tabs — 2 rows of 3 */}
          <div className="grid grid-cols-3 gap-1.5 mb-5 bg-zinc-900/50 p-1 rounded-xl border border-zinc-800">
            {TABS.map(t=>(
              <button key={t.id} onClick={()=>setTab(t.id)} className={`py-2 px-2 rounded-lg text-xs font-medium transition-all ${tab===t.id?`${t.bg} text-white`:'text-zinc-500 hover:text-zinc-300'}`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* ── QUEST ── */}
          {tab==='quest'&&(
            <div>
              <h2 className="text-xl font-semibold text-zinc-100 mb-4">Active Quests</h2>
              {/* Mobile character card */}
              <div className="lg:hidden mb-5">
                <Card className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 rounded-full bg-violet-500/10 border-2 border-violet-500/40 flex items-center justify-center text-2xl">🧙</div>
                    <div><p className="text-violet-300 font-semibold text-sm">{char?.characterClass}</p><p className="text-zinc-500 text-xs">{char?.title}</p></div>
                  </div>
                  <p className="text-zinc-500 text-xs italic">{char?.backstory}</p>
                </Card>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-6">
                {[{v:activeQ.length,l:'Active',c:'text-violet-400'},{v:xp,l:'Total XP',c:'text-amber-400'},{v:doneQ.length,l:'Completed',c:'text-teal-400'}].map(x=>(
                  <Card key={x.l} className="p-4 text-center">
                    <p className={`text-2xl font-bold ${x.c}`}>{x.v}</p>
                    <p className="text-zinc-500 text-xs mt-1">{x.l}</p>
                  </Card>
                ))}
              </div>
              {quests.length===0
                ?<p className="text-zinc-600 text-center py-10">No quests yet. Use the other modes to unlock quests!</p>
                :<>
                  {activeQ.length>0&&<><SectionLabel>Active</SectionLabel>{activeQ.map(q=><QuestCard key={q.id} quest={q} onComplete={doneQuest}/>)}</>}
                  {doneQ.length>0&&<><div className="mt-5"><SectionLabel>Completed</SectionLabel></div>{doneQ.map(q=><QuestCard key={q.id} quest={q} onComplete={doneQuest}/>)}</>}
                </>
              }
            </div>
          )}

          {/* ── AUDIT ── */}
          {tab==='audit'&&(
            <div>
              <h2 className="text-xl font-semibold text-zinc-100 mb-1">Life Audit</h2>
              <p className="text-zinc-500 text-sm mb-5">Upload screenshots or describe your life. We roast it. Then fix it.</p>
              {!auditResult?(
                <Card className="p-5">
                  <textarea value={auditText} onChange={e=>setAuditText(e.target.value)} placeholder="Paste spending data, schedule, habits, or describe your week..." className="w-full h-32 bg-zinc-950 border border-zinc-700 rounded-xl p-4 text-zinc-200 text-sm placeholder:text-zinc-600"/>
                  <div onClick={()=>auditFileRef.current?.click()} className="mt-3 border border-dashed border-zinc-700 rounded-xl p-4 text-center cursor-pointer hover:border-rose-500/50 transition-colors">
                    <input ref={auditFileRef} type="file" accept="image/*" multiple className="hidden" onChange={e=>setAuditFiles(Array.from(e.target.files||[]))}/>
                    <p className={`text-sm ${auditFiles.length?'text-rose-400':'text-zinc-600'}`}>
                      {auditFiles.length?`📎 ${auditFiles.length} file(s) attached`:'📎 Attach screenshots (bank, calendar, food delivery…)'}
                    </p>
                  </div>
                  <button onClick={handleAudit} disabled={isAuditing||(!auditText.trim()&&auditFiles.length===0)} className="mt-4 w-full py-3 bg-rose-600 hover:bg-rose-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-semibold rounded-xl transition-all">
                    {isAuditing?<span className="flex items-center justify-center gap-2">Analyzing<Dots /></span>:'🔥 Roast My Life'}
                  </button>
                </Card>
              ):(
                <div>
                  <div className="bg-rose-950/30 border border-rose-800/40 rounded-2xl p-5 mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-rose-400 text-xs uppercase tracking-wider font-medium">🔥 Audit Complete</span>
                      <span className="ml-auto text-xs bg-rose-500/20 text-rose-300 px-2 py-1 rounded-full">{auditResult.characterFlaw}</span>
                    </div>
                    <p className="text-zinc-200 leading-relaxed">{auditResult.roast}</p>
                    <p className="text-rose-400 text-sm font-medium mt-3 italic">Verdict: {auditResult.verdict}</p>
                  </div>
                  <Card className="p-5 mb-4">
                    <p className="text-zinc-300 font-semibold mb-4">Recovery Plan</p>
                    <div className="flex gap-2 mb-4">
                      {(['money','fitness','mental'] as const).map(s=>(
                        <button key={s} onClick={()=>setAuditSub(s)} className={`flex-1 py-2 rounded-lg text-sm transition-all capitalize ${auditSub===s?'bg-teal-600 text-white':'bg-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>
                          {s==='money'?'💰':s==='fitness'?'💪':'🧠'} {s}
                        </button>
                      ))}
                    </div>
                    <ul className="space-y-2">
                      {auditResult.recoveryPlan[auditSub].map((item,i)=>(
                        <li key={i} className="flex items-start gap-2 text-sm text-zinc-300"><span className="text-teal-400 mt-0.5">→</span>{item}</li>
                      ))}
                    </ul>
                  </Card>
                  {auditResult.newQuests?.length>0&&<><SectionLabel>New Quests Unlocked</SectionLabel>{auditResult.newQuests.map(q=><QuestCard key={q.id} quest={q} onComplete={doneQuest}/>)}</>}
                  <button onClick={()=>{setAuditResult(null);setAuditText('');setAuditFiles([])}} className="mt-4 w-full py-2 border border-zinc-700 hover:border-rose-500 text-zinc-400 hover:text-rose-400 rounded-xl text-sm transition-all">Run Another Audit</button>
                </div>
              )}
            </div>
          )}

          {/* ── KARAOKE ── */}
          {tab==='karaoke'&&(
            <div>
              <h2 className="text-xl font-semibold text-zinc-100 mb-1">Therapy Karaoke</h2>
              <p className="text-zinc-500 text-sm mb-5">Tell me what&apos;s on your mind. The AI turns it into a song — and secretly does CBT on you.</p>
              {!kResult?(
                <Card className="p-5">
                  <textarea value={kText} onChange={e=>setKText(e.target.value)} placeholder="e.g. I'm stressed because I procrastinated all week and now I feel like a failure..." className="w-full h-28 bg-zinc-950 border border-zinc-700 rounded-xl p-4 text-zinc-200 text-sm placeholder:text-zinc-600"/>
                  <div className="flex gap-2 mt-3 flex-wrap">
                    {[{id:'rap',l:'🎤 Rap'},{id:'ballad',l:'🎸 Ballad'},{id:'anime',l:'⚡ Anime'},{id:'shakespeare',l:'📜 Shakespeare'},{id:'pop',l:'🎵 Pop'}].map(g=>(
                      <button key={g.id} onClick={()=>setKGenre(g.id)} className={`px-3 py-1.5 rounded-lg text-sm transition-all ${kGenre===g.id?'bg-teal-600 text-white':'bg-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>{g.l}</button>
                    ))}
                  </div>
                  <button onClick={handleKaraoke} disabled={isKaraoke||!kText.trim()} className="mt-4 w-full py-3 bg-teal-600 hover:bg-teal-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-semibold rounded-xl transition-all">
                    {isKaraoke?<span className="flex items-center justify-center gap-2">Composing your pain<Dots /></span>:'🎵 Transform My Feelings'}
                  </button>
                </Card>
              ):(
                <div>
                  <div className="bg-teal-950/30 border border-teal-800/40 rounded-2xl p-5 mb-4">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="text-2xl">🎤</span>
                      <div><p className="text-teal-300 font-semibold">{kResult.performanceTitle}</p><p className="text-teal-600 text-xs capitalize">{kResult.genre}</p></div>
                      <div className="ml-auto flex gap-1 flex-wrap justify-end">{kResult.emotions.map(e=><span key={e} className="text-xs bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full">{e}</span>)}</div>
                    </div>
                    <pre className="text-zinc-200 text-sm whitespace-pre-wrap leading-relaxed font-mono border-l-2 border-teal-700 pl-4">{kResult.lyrics}</pre>
                    <button onClick={()=>speak(kResult.lyrics.slice(0,400))} className="mt-3 text-xs text-teal-400 hover:text-teal-300 transition-colors">🔊 Read aloud</button>
                  </div>
                  <Card className="p-5 mb-4">
                    <SectionLabel>What&apos;s Actually Happening</SectionLabel>
                    {kResult.distortions?.length>0&&<div className="mb-4">{kResult.distortions.map((d,i)=>(
                      <div key={i} className="mb-2 flex gap-2"><span className="text-amber-400 text-xs mt-0.5">⚠</span><div><p className="text-amber-300 text-sm font-medium">{d.name}</p><p className="text-zinc-500 text-xs">{d.example}</p></div></div>
                    ))}</div>}
                    <div className="bg-violet-950/30 border border-violet-800/30 rounded-xl p-4 mb-3"><p className="text-zinc-300 text-sm leading-relaxed">{kResult.reframe}</p></div>
                    <div className="flex items-start gap-2"><span className="text-teal-400">→</span><p className="text-teal-300 text-sm"><span className="font-medium">One tiny action: </span>{kResult.action}</p></div>
                  </Card>
                  {kResult.newQuest&&<><SectionLabel>Quest Unlocked</SectionLabel><QuestCard quest={kResult.newQuest} onComplete={doneQuest}/></>}
                  <button onClick={()=>{setKResult(null);setKText('')}} className="mt-4 w-full py-2 border border-zinc-700 hover:border-teal-500 text-zinc-400 hover:text-teal-400 rounded-xl text-sm transition-all">New Session</button>
                </div>
              )}
            </div>
          )}

          {/* ── STARTUP ── */}
          {tab==='startup'&&(
            <div>
              <h2 className="text-xl font-semibold text-zinc-100 mb-1">Startup Forge</h2>
              <p className="text-zinc-500 text-sm mb-5">Any idea, no matter how dumb. Full pitch + VC roast.</p>
              {!sResult?(
                <Card className="p-5">
                  <textarea value={sText} onChange={e=>setSText(e.target.value)} placeholder="e.g. Uber for cats. AI girlfriend for plants. Or your actual idea." className="w-full h-28 bg-zinc-950 border border-zinc-700 rounded-xl p-4 text-zinc-200 text-sm placeholder:text-zinc-600"/>
                  <button onClick={handleStartup} disabled={isStartup||!sText.trim()} className="mt-4 w-full py-3 bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-semibold rounded-xl transition-all">
                    {isStartup?<span className="flex items-center justify-center gap-2">Building your empire<Dots /></span>:'🚀 Validate My Idea'}
                  </button>
                </Card>
              ):(
                <div>
                  <div className="bg-amber-950/30 border border-amber-800/40 rounded-2xl p-5 mb-4">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div><h3 className="text-2xl font-bold text-amber-300">{sResult.startupName}</h3><p className="text-zinc-400 text-sm italic">{sResult.tagline}</p></div>
                      <div className="text-center shrink-0"><p className="text-3xl font-bold text-amber-400">{sResult.viabilityScore}</p><p className="text-zinc-500 text-xs">/100</p></div>
                    </div>
                    <p className="text-zinc-300 text-sm leading-relaxed">{sResult.elevatorPitch}</p>
                    <p className="text-amber-400 text-sm font-medium mt-3 italic">Verdict: {sResult.verdict}</p>
                  </div>
                  <div className="bg-rose-950/20 border border-rose-900/40 rounded-2xl p-5 mb-4">
                    <p className="text-rose-400 text-sm font-semibold mb-3">🎯 VC Roast Room</p>
                    {sResult.vcRoast.map((r,i)=>(
                      <div key={i} className="flex items-start gap-2 mb-2">
                        <span className={`text-xs mt-1 ${i===sResult.vcRoast.length-1?'text-teal-400':'text-rose-500'}`}>{i===sResult.vcRoast.length-1?'✓':'✗'}</span>
                        <p className={`text-sm ${i===sResult.vcRoast.length-1?'text-teal-300':'text-zinc-300'}`}>{r}</p>
                      </div>
                    ))}
                    <div className="mt-3 pt-3 border-t border-rose-900/30"><p className="text-violet-400 text-sm"><span className="font-medium">Unfair advantage: </span>{sResult.unfairAdvantage}</p></div>
                  </div>
                  <Card className="p-5 mb-4">
                    <SectionLabel>Landing Page Draft</SectionLabel>
                    <p className="text-2xl font-bold text-zinc-100 mb-1">{sResult.landingPage.hero}</p>
                    <p className="text-zinc-400 text-sm mb-4">{sResult.landingPage.subheadline}</p>
                    <div className="grid grid-cols-3 gap-2 mb-4">{sResult.landingPage.features.map((f,i)=><div key={i} className="bg-zinc-800 rounded-lg p-3 text-xs text-zinc-300">{f}</div>)}</div>
                    <div className="inline-block bg-amber-600 text-white px-6 py-2 rounded-lg text-sm font-medium">{sResult.landingPage.cta}</div>
                  </Card>
                  <Card className="p-5 mb-4">
                    <SectionLabel>Validation Experiments</SectionLabel>
                    {sResult.experiments.map((e,i)=>(
                      <div key={i} className="flex items-start gap-3 mb-3">
                        <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 text-xs flex items-center justify-center shrink-0 mt-0.5">{i+1}</span>
                        <p className="text-zinc-300 text-sm">{e}</p>
                      </div>
                    ))}
                  </Card>
                  <button onClick={()=>{setSResult(null);setSText('')}} className="w-full py-2 border border-zinc-700 hover:border-amber-500 text-zinc-400 hover:text-amber-400 rounded-xl text-sm transition-all">Try Another Idea</button>
                </div>
              )}
            </div>
          )}

          {/* ── REALITY ── */}
          {tab==='reality'&&(
            <div>
              <h2 className="text-xl font-semibold text-zinc-100 mb-1">Reality Check</h2>
              <p className="text-zinc-500 text-sm mb-5">The AI watches through your camera and delivers live snarky commentary.</p>
              <Card className="overflow-hidden mb-4">
                <div className="relative bg-zinc-950 aspect-video flex items-center justify-center">
                  <video ref={videoRef} style={{ width:'100%',height:'100%',objectFit:'cover',display:camOn?'block':'none' }} muted playsInline/>
                  <canvas ref={canvasRef} style={{ display:'none' }}/>
                  {!camOn&&(
                    <div className="text-center">
                      <div className="text-5xl mb-3">📷</div>
                      <p className="text-zinc-500 text-sm">Camera is off</p>
                      {camErr&&<p className="text-rose-400 text-xs mt-2 px-4">{camErr}</p>}
                    </div>
                  )}
                  {capturing&&<div className="absolute top-3 right-3 bg-sky-500/20 border border-sky-500/40 rounded-lg px-2 py-1 flex items-center gap-1.5"><div className="w-2 h-2 bg-sky-400 rounded-full animate-pulse"/><span className="text-sky-400 text-xs">Analyzing</span></div>}
                  {autoCapture&&camOn&&<div className="absolute top-3 left-3 bg-rose-500/20 border border-rose-500/40 rounded-lg px-2 py-1 flex items-center gap-1.5"><div className="w-2 h-2 bg-rose-400 rounded-full animate-pulse"/><span className="text-rose-400 text-xs">Live</span></div>}
                </div>
                <div className="p-4 flex items-center gap-3">
                  {!camOn
                    ?<button onClick={startCam} className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl transition-all text-sm">📷 Start Camera</button>
                    :<>
                      <button onClick={captureComment} disabled={capturing} className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-semibold rounded-xl transition-all text-sm">
                        {capturing?<span className="flex items-center justify-center gap-2">Analyzing<Dots /></span>:'👁 Roast Me Now'}
                      </button>
                      <button onClick={toggleAuto} className={`py-2.5 px-4 rounded-xl text-sm font-medium transition-all border ${autoCapture?'bg-rose-500/20 border-rose-500/50 text-rose-300':'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'}`}>
                        {autoCapture?'⏹ Stop':'⏺ Auto (15s)'}
                      </button>
                      <button onClick={stopCam} className="py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded-xl text-sm transition-all border border-zinc-700">Off</button>
                    </>
                  }
                </div>
              </Card>
              {comments.length>0&&(
                <Card className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <SectionLabel>Live Commentary</SectionLabel>
                    <button onClick={()=>setComments([])} className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors mb-3">Clear</button>
                  </div>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {comments.map((c,i)=>(
                      <div key={i} className={`flex gap-3 ${i===comments.length-1?'opacity-100':'opacity-50'}`}>
                        <span className="text-zinc-600 text-xs mt-0.5 shrink-0 w-12">{c.time}</span>
                        <p className="text-zinc-300 text-sm leading-relaxed flex-1">{c.text}</p>
                        {i===comments.length-1&&<button onClick={()=>speak(c.text)} className="shrink-0 text-xs text-sky-500 hover:text-sky-400">🔊</button>}
                      </div>
                    ))}
                    <div ref={commEndRef}/>
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* ── DELULU ── */}
          {tab==='delulu'&&(
            <div>
              <h2 className="text-xl font-semibold text-zinc-100 mb-1">Delulu Mode</h2>
              <p className="text-zinc-500 text-sm mb-5">Upload a photo or describe your boring moment. AI generates a real cinematic video via fal.ai.</p>

              {videoStatus==='idle'&&(
                <div>
                  <Card className="overflow-hidden mb-3">
                    <div onClick={()=>dFileRef.current?.click()} className="cursor-pointer">
                      <input ref={dFileRef} type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(!f)return;setDFile(f);setDPreview(URL.createObjectURL(f))}}/>
                      {dPreview?(
                        <div className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={dPreview} alt="Scene" className="w-full h-48 object-cover"/>
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                            <p className="text-white text-xs">📎 {dFile?.name} — click to change</p>
                          </div>
                        </div>
                      ):(
                        <div className="p-8 text-center">
                          <div className="text-4xl mb-2">🎬</div>
                          <p className="text-zinc-500 text-sm">Click to upload a photo of your mundane moment</p>
                          <p className="text-zinc-600 text-xs mt-1">making toast · at desk · waiting for bus</p>
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-center gap-3 mb-3"><div className="flex-1 h-px bg-zinc-800"/><span className="text-zinc-600 text-xs">or describe it</span><div className="flex-1 h-px bg-zinc-800"/></div>
                      <textarea value={dText} onChange={e=>setDText(e.target.value)} placeholder="e.g. I'm heating up yesterday's leftovers at 11pm. Alone. In the dark." className="w-full h-24 bg-zinc-950 border border-zinc-700 rounded-xl p-4 text-zinc-200 text-sm placeholder:text-zinc-600"/>
                    </div>
                  </Card>
                  <button onClick={handleDelulu} disabled={!dText.trim()&&!dFile} className="w-full py-3 bg-pink-600 hover:bg-pink-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-semibold rounded-xl transition-all">
                    🎬 Make Me the Main Character
                  </button>
                </div>
              )}

              {/* Generating states */}
              {(videoStatus==='script'||videoStatus==='submitting'||videoStatus==='generating')&&(
                <Card className="p-6">
                  {dResult&&(
                    <div className="mb-5 bg-zinc-950/80 border border-zinc-700 rounded-xl p-4">
                      <p className="text-pink-400 text-xs font-semibold uppercase tracking-wider mb-1">{dResult.genre}</p>
                      <p className="text-xl font-bold text-white mb-1">{dResult.movieTitle}</p>
                      <p className="text-zinc-400 text-sm italic">&ldquo;{dResult.tagline}&rdquo;</p>
                    </div>
                  )}
                  <div className="flex flex-col items-center gap-4 py-4">
                    <div className="w-10 h-10 rounded-full border-2 border-pink-500 border-t-transparent" style={{ animation:'spin 0.9s linear infinite' }}/>
                    <p className="text-zinc-400 text-sm">
                      {videoStatus==='script'&&'Writing your trailer script…'}
                      {videoStatus==='submitting'&&'Uploading to fal.ai…'}
                      {videoStatus==='generating'&&'Generating your video (30–60s)…'}
                    </p>
                    {videoStatus==='generating'&&<p className="text-zinc-600 text-xs">Using fal.ai Kling · hang tight</p>}
                  </div>
                </Card>
              )}

              {/* Video done */}
              {videoStatus==='done'&&dResult&&generatedVideoUrl&&(
                <div>
                  <div className="rounded-2xl overflow-hidden bg-black mb-4">
                    <video src={generatedVideoUrl} controls autoPlay loop className="w-full block"/>
                    <div className="p-4 bg-zinc-900 flex gap-3">
                      <a href={generatedVideoUrl} download="life-os-trailer.mp4" className="flex-1 py-2.5 bg-pink-600 hover:bg-pink-500 text-white font-semibold rounded-xl text-sm text-center no-underline transition-all">⬇ Download</a>
                      <button onClick={()=>speak(dResult.narration)} className="px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-sm transition-all">🔊</button>
                    </div>
                  </div>
                  <Card className="p-4 mb-4">
                    <SectionLabel>🎙 Trailer Narration</SectionLabel>
                    <p className="text-zinc-300 text-sm italic leading-relaxed">{dResult.narration}</p>
                  </Card>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <Card className="p-4"><SectionLabel>Climax</SectionLabel><p className="text-zinc-400 text-sm italic">{dResult.epicMoment}</p></Card>
                    <Card className="p-4"><SectionLabel>🎼 Soundtrack</SectionLabel><p className="text-zinc-400 text-sm">{dResult.soundtrack}</p></Card>
                  </div>
                  <button onClick={resetDelulu} className="w-full py-2 border border-zinc-700 hover:border-pink-500 text-zinc-400 hover:text-pink-400 rounded-xl text-sm transition-all">Cinematize Another Moment</button>
                </div>
              )}

              {/* Image fallback */}
              {videoStatus==='image-fallback'&&dResult&&fallbackImageUrl&&(
                <div>
                  <div className="rounded-2xl overflow-hidden bg-black mb-4 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={fallbackImageUrl} alt="AI generated poster" className="w-full block"/>
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black to-transparent">
                      <p className="text-pink-400 text-xs font-semibold uppercase tracking-wider mb-1">DALL·E 3 Poster · Add FAL_KEY for real video</p>
                      <p className="text-white text-xl font-bold">{dResult.movieTitle}</p>
                      <p className="text-zinc-300 text-sm italic">&ldquo;{dResult.tagline}&rdquo;</p>
                    </div>
                  </div>
                  <div className="bg-amber-950/30 border border-amber-800/40 rounded-xl p-4 mb-4">
                    <p className="text-amber-400 text-sm font-semibold mb-1">💡 Want a real video?</p>
                    <p className="text-zinc-400 text-sm">Add <code className="text-amber-300">FAL_KEY</code> to .env.local to generate an actual AI video via fal.ai. Get a key at <strong>fal.ai/dashboard/keys</strong>.</p>
                  </div>
                  <Card className="p-4 mb-4">
                    <SectionLabel>🎙 Narration</SectionLabel>
                    <p className="text-zinc-300 text-sm italic leading-relaxed">{dResult.narration}</p>
                    <button onClick={()=>speak(dResult.narration)} className="mt-2 text-xs text-pink-400 hover:text-pink-300">▶ Play</button>
                  </Card>
                  <button onClick={resetDelulu} className="w-full py-2 border border-zinc-700 hover:border-pink-500 text-zinc-400 hover:text-pink-400 rounded-xl text-sm transition-all">Try Another</button>
                </div>
              )}

              {/* Failed */}
              {videoStatus==='failed'&&(
                <Card className="p-6 text-center">
                  <p className="text-3xl mb-3">😵</p>
                  <p className="text-zinc-200 font-semibold mb-2">Video generation failed</p>
                  <p className="text-zinc-500 text-sm mb-4">Check your FAL_KEY and try again.</p>
                  <button onClick={resetDelulu} className="py-2 px-6 border border-zinc-700 hover:border-pink-500 text-zinc-400 hover:text-pink-400 rounded-xl text-sm transition-all">Try Again</button>
                </Card>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
