// @jsxRuntime automatic
import { memo, useEffect, useMemo, useRef, useState, MutableRefObject } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'

// ---------- 3D core ----------
const vert = `uniform float t,a; varying vec3 n,v,p;
void main(){ p=position; float w=sin(p.x*7.+t*3.)*sin(p.y*7.-t*2.)*sin(p.z*7.+t*2.5);
vec4 mv=modelViewMatrix*vec4(p*(1.+w*(.06+a*.35)),1.);
n=normalize(normalMatrix*normal); v=-mv.xyz; gl_Position=projectionMatrix*mv; }`
const frag = `uniform float t,a; uniform vec3 c1,c2; varying vec3 n,v,p;
void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.);
float s=sin(p.x*11.+sin(p.y*9.+t*2.))*sin(p.z*10.+sin(p.x*8.-t*3.));
vec3 col=mix(c1,c2,smoothstep(-.3,.8,s))*(.35+.5*max(s,0.))+c1*f*(2.2+a*2.);
gl_FragColor=vec4(col,.92); }`

const TAU = Math.PI * 2
function ticks(r: number) {
  const pts: number[] = []
  for (let i = 0; i < 90; i++) {
    const g = (i / 90) * TAU, out = r + (i % 5 ? 0.06 : 0.13)
    pts.push(Math.cos(g) * r, Math.sin(g) * r, 0, Math.cos(g) * out, Math.sin(g) * out, 0)
  }
  return new Float32Array(pts)
}
function dust(count: number) {
  const a = new Float32Array(count * 3), v = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    v.randomDirection().multiplyScalar(1.5 + Math.random() * 1.5); v.y *= 0.55
    v.toArray(a, i * 3)
  }
  return a
}
function Ring({ r, color }: { r: number; color: string }) {
  const lines = useMemo(() => ticks(r + 0.04), [r])
  return <>
    {[0, 1, 2, 3].map((i) => <mesh key={i} rotation={[0, 0, (i * TAU) / 4]}>
      <torusGeometry args={[r, i % 2 ? 0.012 : 0.03, 8, 64, TAU / 4 - 0.22]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>)}
    <lineSegments>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[lines, 3]} /></bufferGeometry>
      <lineBasicMaterial color={color} transparent opacity={0.45} />
    </lineSegments>
  </>
}

type P = { level: MutableRefObject<number>; active: boolean; busy: boolean; shake: number; bins: Uint8Array }
function Reactor({ level, active, busy, shake, bins }: P) {
  const bars = useRef<THREE.InstancedMesh>(null!), jolt = useRef({ id: 0, amp: 0 }), o = useMemo(() => new THREE.Object3D(), [])
  const rings = useRef<THREE.Group>(null!), cloud = useRef<THREE.Group>(null!), core = useRef<THREE.Mesh>(null!)
  const speed = useRef(1)
  const u = useMemo(() => ({ t: { value: 0 }, a: { value: 0 }, c1: { value: new THREE.Color('#00f0ff') }, c2: { value: new THREE.Color('#7b5cff') } }), [])
  const inner = useMemo(() => dust(450), []), outer = useMemo(() => dust(250), [])
  const hot = useMemo(() => new THREE.Color(), [])
  useFrame(({ camera, pointer, clock }, d) => {
    speed.current = THREE.MathUtils.damp(speed.current, busy ? 5 : active ? 2 : 1, 3, d)
    const k = d * speed.current
    u.t.value += k; u.a.value = THREE.MathUtils.damp(u.a.value, level.current, 14, d)
    u.c2.value.lerp(hot.set(active ? '#ffaa00' : '#7b5cff'), d * 4)
    core.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2.4) * 0.035 + u.a.value * 0.25)
    rings.current.children.forEach((g, i) => { g.rotation.z += k * (i % 2 ? -0.45 : 0.35); g.children[0].rotation.y += k * (i % 2 ? -0.18 : 0.12) })
    cloud.current.children.forEach((c, i) => { c.rotation.y += k * (i ? -0.07 : 0.12) })
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.8, 3, d)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pointer.y * 0.5, 3, d)
    const j = jolt.current
    if (j.id !== shake) { j.id = shake; j.amp = 0.12 }
    j.amp = THREE.MathUtils.damp(j.amp, 0, 6, d)
    camera.position.x += (Math.random() - 0.5) * j.amp; camera.position.y += (Math.random() - 0.5) * j.amp
    camera.lookAt(0, 0, 0)
    for (let i = 0; i < 64; i++) {
      const g = (i / 64) * TAU, h = 0.03 + (bins[(i < 32 ? i : 63 - i) * 2] / 255) * 0.6
      o.position.set(Math.sin(g) * (2.5 + h / 2), Math.cos(g) * (2.5 + h / 2), 0)
      o.rotation.set(0, 0, -g); o.scale.set(1, h, 1); o.updateMatrix()
      bars.current.setMatrixAt(i, o.matrix)
    }
    bars.current.instanceMatrix.needsUpdate = true
  })
  const gold = active ? '#ffc14d' : '#ffaa00'
  return <>
    <mesh ref={core}><sphereGeometry args={[0.8, 96, 96]} /><shaderMaterial vertexShader={vert} fragmentShader={frag} uniforms={u} transparent /></mesh>
    <mesh><icosahedronGeometry args={[1.12, 1]} /><meshBasicMaterial color="#38e1ff" wireframe transparent opacity={0.16} /></mesh>
    <group ref={rings}>{[1.3, 1.6, 1.9, 2.2].map((r, i) =>
      <group key={r} rotation={[[1.1, -0.5, 0.25, -1][i], [0.2, 0.6, -0.5, -0.3][i], 0]}><group><Ring r={r} color={i % 2 ? gold : '#00f0ff'} /></group></group>)}</group>
    <instancedMesh ref={bars} args={[undefined, undefined, 64]}><boxGeometry args={[0.05, 1, 0.02]} /><meshBasicMaterial color="#00f0ff" toneMapped={false} /></instancedMesh>
    <group ref={cloud}>{[inner, outer].map((a, i) =>
      <points key={i}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[a, 3]} /></bufferGeometry>
        <pointsMaterial color={i ? gold : '#8fefff'} size={i ? 0.035 : 0.025} transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>)}</group>
  </>
}
function Core(p: P) {
  return <Canvas camera={{ position: [0, 0, 7.2], fov: 48 }} dpr={[1, 1.5]}>
    <color attach="background" args={['#050b18']} />
    <Reactor {...p} />
    <EffectComposer><Bloom mipmapBlur intensity={1.1} luminanceThreshold={0.2} radius={0.7} /></EffectComposer>
  </Canvas>
}
const HoloCore = memo(Core)

// ---------- HUD ----------
declare global { interface Window { yami: { call: (c: string, ...a: unknown[]) => Promise<any>; on: (f: (m: any) => void) => () => void } } }
const api = window.yami
const IDLE = 'Say “Hey Yami” or press Alt + Space'

const Arc = ({ label, pct, text, color }: { label: string; pct: number; text: string; color: string }) =>
  <svg viewBox="0 0 100 88" role="img" aria-label={`${label} ${text}`}>
    {[100, pct].map((v, i) => <circle key={i} cx="50" cy="50" r="40" fill="none" stroke={i ? color : '#ffffff18'} strokeWidth="6" pathLength="133" strokeDasharray={`${Math.min(100, v)} 200`} transform="rotate(135 50 50)" />)}
    <text x="50" y="53" textAnchor="middle" fill="#e8fbff" fontSize="12">{text}</text>
    <text x="50" y="85" textAnchor="middle" fill={color} fontSize="9">{label}</text>
  </svg>

function App() {
  const [fast, setFast] = useState<any>(null), [slow, setSlow] = useState<any>(null)
  const [models, setModels] = useState<string[]>([]), [model, setModel] = useState('llama3.2:3b')
  const [status, setStatus] = useState(IDLE), [log, setLog] = useState<string[]>([]), [input, setInput] = useState('')
  const [active, setActive] = useState(false), [shake, setShake] = useState(0)
  const [count, setCount] = useState<number | null>(null), [kill, setKill] = useState<string | null>(null)
  const level = useRef(0), bins = useRef(new Uint8Array(128)).current
  const audio = useRef<AudioContext>(), modelRef = useRef(model)
  const turn = useRef(0), queue = useRef(Promise.resolve()), halt = useRef(() => {})
  const stream = useRef({ text: '', pending: '', code: false })
  modelRef.current = model
  const ctx = () => (audio.current ??= new AudioContext())
  const quiet = () => { bins.fill(0); level.current = 0 }
  const interrupt = () => { turn.current++; halt.current(); speechSynthesis.cancel(); queue.current = Promise.resolve(); quiet() }

  function chime() {
    const c = ctx()
    ;[660, 990, 1320].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.07
      o.frequency.value = f; g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.3)
    })
  }
  // synthesis starts at once; playback stays in sentence order
  function say(sentence: string) {
    const parts = sentence.split('```'), spoken: string[] = []
    parts.forEach((p, i) => { if (i) stream.current.code = !stream.current.code; if (!stream.current.code) spoken.push(p) })
    const text = spoken.join(' ').trim()
    if (!/\w/.test(text)) return
    const id = turn.current, bytes = api.call('tts', text).catch(() => null)
    queue.current = queue.current.then(async () => {
      const data = await bytes
      if (id !== turn.current) return
      setStatus('Speaking')
      try {
        const c = ctx(), src = c.createBufferSource(), an = c.createAnalyser()
        an.fftSize = 256
        src.buffer = await c.decodeAudioData(new Uint8Array(data).buffer)
        if (id !== turn.current) return
        src.connect(an).connect(c.destination)
        let raf = 0
        const tick = () => { an.getByteFrequencyData(bins); level.current = bins.reduce((a, b) => a + b, 0) / 128 / 160; raf = requestAnimationFrame(tick) }
        await new Promise<void>((done) => {
          halt.current = () => { cancelAnimationFrame(raf); src.stop(); done() }
          src.onended = () => { cancelAnimationFrame(raf); done() }
          src.start(); tick()
        })
      } catch {
        await new Promise<void>((done) => { const u = new SpeechSynthesisUtterance(text); u.onend = u.onerror = () => done(); speechSynthesis.speak(u) })
      }
      quiet()
    })
  }
  const show = (text: string) => setLog((l) => [...l.slice(0, -1), 'YAMI: ' + text])
  function token(t: string) {
    const s = stream.current
    s.text += t; s.pending += t; show(s.text)
    let m
    while ((m = s.pending.match(/^[\s\S]*?[.!?\n](?=\s)/))) { say(m[0]); s.pending = s.pending.slice(m[0].length) }
  }
  async function submit(text: string) {
    interrupt()
    const id = turn.current
    stream.current = { text: '', pending: '', code: false }
    setActive(true); setStatus('Thinking'); setLog((l) => [...l, 'You: ' + text, 'YAMI: …'].slice(-8))
    const reply: string = await api.call('ask', text, modelRef.current, id)
    if (id !== turn.current) return
    if (!stream.current.text) token(reply)
    else if (reply.startsWith('That failed')) token('\n' + reply)
    say(stream.current.pending)
    queue.current.then(() => { if (id === turn.current) { setActive(false); setStatus(IDLE) } })
  }

  useEffect(() => { api.call('warm', model) }, [model])
  useEffect(() => {
    api.call('models').then(setModels)
    const f = () => api.call('stats').then(setFast), s = () => api.call('slow').then(setSlow)
    f(); s()
    const a = setInterval(f, 1000), b = setInterval(s, 5000)
    const off = api.on((m) => {
      if (m.type === 'wake') { interrupt(); chime(); setShake((n) => n + 1); setActive(true); setStatus('Waking') }
      if (m.type === 'listening') setStatus('Listening')
      if (m.type === 'heard' || m.type === 'ask') submit(m.text)
      if (m.type === 'idle') { setActive(false); setStatus(IDLE) }
      if (m.type === 'token' && m.id === turn.current) token(m.text)
      if (m.type === 'note') setLog((l) => [...l.slice(0, -1), m.text, l[l.length - 1]])
      if (m.type === 'countdown') setCount(m.n)
      if (m.type === 'confirm') setKill(m.name)
      if (m.type === 'error') setStatus(m.text)
    })
    return () => { clearInterval(a); clearInterval(b); off() }
  }, [])

  const btn = 'glass px-3 py-1 hover:bg-cyan-300/20'
  return <div className="h-full flex flex-col p-3 gap-3">
    <header className="drag flex items-center gap-2">
      <h1 className="text-2xl font-extrabold tracking-[.3em] mr-auto">YAMI</h1>
      <select className="glass px-2 py-1" aria-label="Model" value={model} onChange={(e) => setModel(e.target.value)}>
        {[...new Set(['llama3.2:3b', 'llama3.1:8b', ...models])].map((m) => <option key={m}>{m}</option>)}</select>
      <button className={btn} aria-label="Minimize" onClick={() => api.call('win', 'min')}>—</button>
      <button className={btn} onClick={() => api.call('win', 'tray')}>Tray</button>
      <button className={btn} aria-label="Close to tray" onClick={() => api.call('win', 'close')}>✕</button>
    </header>
    <main className="flex-1 min-h-0 grid grid-cols-[220px_1fr_240px] gap-3">
      <aside className="glass p-4 space-y-3 overflow-auto">{fast && <>
        <Arc label="CPU load" pct={fast.cpu} text={`${fast.cpu.toFixed(0)}%`} color="#00f0ff" />
        <Arc label="RAM" pct={(fast.used / fast.total) * 100} text={`${fast.used.toFixed(1)}/${fast.total.toFixed(0)} GB`} color="#ffaa00" />
        {slow?.battery != null && <Arc label={slow.charging ? 'Charging' : 'Battery'} pct={slow.battery} text={`${slow.battery}%`} color="#00f0ff" />}
        <p className="text-xs">CPU temperature: {slow?.temp ? `${slow.temp.toFixed(0)} °C` : 'not available'}</p>
      </>}</aside>
      <section className="flex flex-col min-h-0 text-center">
        <div className="hud relative flex-1 min-h-0">
          <HoloCore level={level} bins={bins} shake={shake} active={active} busy={status === 'Thinking' || status === 'Speaking'} />
          <svg className="radar" viewBox="0 0 200 200" aria-hidden="true" fill="none" stroke="#00f0ff">
            <g><circle cx="100" cy="100" r="96" strokeDasharray="60 20 4 20" /><path d="M100 100V4A96 96 0 0 1 168 32Z" fill="#00f0ff22" stroke="none" /></g>
            <g><circle cx="100" cy="100" r="88" stroke="#ffaa00" strokeDasharray="1 7" strokeWidth="4" /></g>
          </svg>
        </div>
        <p className="text-cyan-200 py-1">{status}</p>
        {count != null && <div className="glass p-2 my-1">Power action in {count}s <button className={btn} onClick={() => api.call('cancel')}>Cancel</button></div>}
        {kill && <div className="glass p-2 my-1">{kill} <button className={btn} onClick={() => { setKill(null); submit('confirm') }}>Yes, do it</button> <button className={btn} onClick={() => { setKill(null); api.call('cancel') }}>No</button></div>}
        <div className="h-40 overflow-auto text-xs text-left px-2 whitespace-pre-wrap select-text flex flex-col-reverse"><div>{log.map((l, i) => <p key={i} className="mb-1">{l}</p>)}</div></div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (input.trim()) submit(input); setInput('') }}>
          <input className="glass flex-1 px-3 py-2" placeholder="Type a command or question" value={input} onChange={(e) => setInput(e.target.value)} />
          <button type="button" className={btn} onClick={() => api.call('wake')}>Speak</button>
        </form>
      </section>
      <aside className="glass p-4 space-y-3 overflow-auto"><h2 className="text-sm">Top memory use</h2>
        {slow?.procs.map((p: any, i: number) => <div key={i} className="text-xs">
          <div className="flex justify-between gap-2"><span className="truncate">{p.name}</span><span>{p.mb} MB</span></div>
          <div className="h-1 bg-amber-400" style={{ width: `${(p.mb / slow.procs[0].mb) * 100}%` }} />
        </div>)}
      </aside>
    </main>
  </div>
}
createRoot(document.getElementById('root')!).render(<App />)
