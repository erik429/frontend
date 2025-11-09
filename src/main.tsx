import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500'

type Movie = { id:number; title:string; overview?:string; poster_path?:string; vote_average?:number; release_date?:string }
type Screen = 'auth'|'prefs'|'swipe'

function useLocalStorage(key:string){
  const [v,setV]=useState<string|null>(()=>localStorage.getItem(key))
  const set=(x:string|null)=>{ setV(x); x===null?localStorage.removeItem(key):localStorage.setItem(key,x) }
  return [v,set] as const
}

// 🎬 Alla TMDB genrer (id + namn)
const GENRES = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 10770, name: 'TV Movie' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
]

export default function App(){
  const [token,setToken]=useLocalStorage('cm_token')
  const [screen,setScreen]=useState<Screen>(token?'prefs':'auth')

  // auth
  const [username,setUsername]=useState('')
  const [password,setPassword]=useState('')
  const [authMsg,setAuthMsg]=useState('')

  // prefs
  const [genreId,setGenreId]=useState(28)
  const [maxMinutes,setMaxMinutes]=useState(120)
  const [saving,setSaving]=useState(false)

  // swipe
  const [queue,setQueue]=useState<Movie[]>([])
  const [i,setI]=useState(0)
  const current = queue[i]
  const [anim,setAnim]=useState<'in'|'outL'|'outR'|''>('')

  async function post(p:string, body:any, auth=false){
    const r=await fetch(API+p,{method:'POST',headers:{'Content-Type':'application/json',...(auth&&token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
    return r
  }
  async function get(p:string, auth=false){
    const r=await fetch(API+p,{headers:{...(auth&&token?{Authorization:'Bearer '+token}:{})}})
    return r
  }

  async function register(){ setAuthMsg(''); const r=await post('/auth/register',{username,password}); if(r.ok){const j=await r.json(); setToken(j.token); setScreen('prefs')} else setAuthMsg('Kunde inte registrera.') }
  async function login(){ setAuthMsg(''); const r=await post('/auth/login',{username,password}); if(r.ok){const j=await r.json(); setToken(j.token); setScreen('prefs')} else setAuthMsg('Fel inloggning.') }
  function logout(){ setToken(null); setScreen('auth'); setQueue([]); setI(0) }

  async function savePrefs(){ if(!token) return; setSaving(true); await post('/preferences',{genreId,maxMinutes},true); setSaving(false) }
  async function discover(){
    const r=await get(`/movies/discover?genreId=${genreId}&maxMinutes=${maxMinutes}`,true)
    const j=await r.json()
    setQueue(j.results||[])
    setI(0)
    setScreen('swipe')
    requestAnimationFrame(()=>setAnim('in'))
  }

  async function like(){
    if(!current) return
    await post('/swipe',{movieId:current.id, liked:true},true)
    next('outR')
  }
  async function skip(){
    if(!current) return
    await post('/swipe',{movieId:current.id, liked:false},true)
    next('outL')
  }
  function next(out:'outL'|'outR'){
    setAnim(out)
    setTimeout(()=>{ setI(x=>Math.min(x+1, queue.length-1)); setAnim('in') }, 260)
  }

  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{ if(screen!=='swipe') return; if(e.key==='ArrowLeft'){e.preventDefault(); skip()} if(e.key==='ArrowRight'){e.preventDefault(); like()} }
    window.addEventListener('keydown',onKey); return ()=>window.removeEventListener('keydown',onKey)
  },[screen,current])

  return (
    <div className="app" style={{display:'grid',placeItems:'center',height:'100vh'}}>
      <Header token={token} logout={logout}/>
      {screen==='auth' && (
        <Panel title="Välkommen 👋">
          <Input placeholder="Användarnamn" value={username} onChange={setUsername}/>
          <Input placeholder="Lösenord (klartext)" value={password} onChange={setPassword}/>
          {authMsg && <small style={{color:'#ff9bb2'}}>{authMsg}</small>}
          <Row>
            <Btn ok onClick={register}>Registrera</Btn>
            <Btn onClick={login}>Logga in</Btn>
          </Row>
        </Panel>
      )}

      {screen==='prefs' && (
        <Panel title="Preferenser 🎯">
          <Row>
            <Select label="Genre" value={genreId} onChange={v=>setGenreId(Number(v))}/>
            <Input type="number" label="Max minuter" value={String(maxMinutes)} onChange={v=>setMaxMinutes(Number(v))}/>
          </Row>
          <Row>
            <Btn onClick={savePrefs} disabled={saving}>{saving?'Sparar…':'Spara'}</Btn>
            <Btn ok onClick={discover}>Hämta filmer</Btn>
          </Row>
        </Panel>
      )}

      {screen==='swipe' && (
        current ? (
          <div className={`card ${anim==='in'?'slide-in':anim==='outL'?'slide-out-left':anim==='outR'?'slide-out-right':''}`}>
            <div className="poster">{current.poster_path && <img src={`${TMDB_IMG}${current.poster_path}`} alt={current.title} />}</div>
            <div className="content">
              <div className="metaRow">
                <span className="tag">#{i+1}/{queue.length}</span>
                <span className="tag">År: {current.release_date?.slice(0,4) ?? '—'}</span>
                <span className="tag">Betyg: {current.vote_average ? (Math.round(current.vote_average*10)/10) : '—'}</span>
              </div>
              <div className="h1">{current.title}</div>
              <div className="desc">{(current.overview||'').trim() || 'Ingen beskrivning.'}</div>
              <div className="actions">
                <Btn danger onClick={skip}>Hoppa</Btn>
                <Btn ok onClick={like}>Gilla</Btn>
              </div>
            </div>
          </div>
        ) : (
          <Panel title="Slut på filmer">
            <Row>
              <Btn onClick={()=>setScreen('prefs')}>Till preferenser</Btn>
              <Btn ok onClick={discover}>Hämta igen</Btn>
            </Row>
          </Panel>
        )
      )}

      <footer className="footer">← Hoppa • Gilla →</footer>
    </div>
  )
}

// UI helpers
function Header({token,logout}:{token:string|null, logout:()=>void}){
  return (
    <div className="header">
      <div className="dot"></div>
      <div className="title">CineMatch</div>
      <div className="meta">swipe</div>
      {token && <button className="btn" style={{marginLeft:8}} onClick={logout}>Logga ut</button>}
    </div>
  )
}
function Panel({title,children}:{title:string;children:any}){
  return (
    <div className="form slide-in">
      <h2>{title}</h2>
      <div style={{display:'grid',gap:10}}>{children}</div>
    </div>
  )
}
function Row({children}:{children:any}){ return <div className="actions" style={{marginTop:8}}>{children}</div> }
function Btn({children,onClick,ok=false,danger=false,disabled=false}:{children:any;onClick?:()=>void;ok?:boolean;danger?:boolean;disabled?:boolean}){
  const cls='btn'+(ok?' btn--ok':'')+(danger?' btn--danger':'')
  return <button className={cls} onClick={onClick} disabled={disabled}>{children}</button>
}
function Input({label,placeholder,value,onChange,type='text'}:{label?:string;placeholder?:string;value:string;onChange:(v:string)=>void;type?:string}){
  return (
    <label style={{display:'grid',gap:6, flex:1}}>
      {label && <div className="small">{label}</div>}
      <input className="input" type={type} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)}/>
    </label>
  )
}
function Select({label,value,onChange}:{label:string;value:number;onChange:(v:number)=>void}){
  return (
    <label style={{display:'grid',gap:6,flex:1}}>
      <div className="small">{label}</div>
      <select className="input" value={value} onChange={e=>onChange(Number(e.target.value))}>
        {GENRES.map(g=>(
          <option key={g.id} value={g.id}>{g.name}</option>
        ))}
      </select>
    </label>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
