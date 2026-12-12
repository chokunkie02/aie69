import { useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Sparkles } from 'lucide-react'

interface Ask { title: string; body?: ReactNode; ok?: string; danger?: boolean }

// กล่องยืนยันแบบมีเอฟเฟกต์ แทน window.confirm
// const [dialog, ask] = useConfirm(); ... if (await ask({ title: '...' })) doIt(); ... {dialog}
export function useConfirm(): [ReactNode, (a: Ask) => Promise<boolean>] {
  const [cur, setCur] = useState<Ask | null>(null)
  const [closing, setClosing] = useState(false)
  const resolver = useRef<((v: boolean) => void) | null>(null)

  const ask = (a: Ask) => new Promise<boolean>((resolve) => {
    resolver.current = resolve
    setClosing(false)
    setCur(a)
  })
  const done = (v: boolean) => {
    setClosing(true)
    setTimeout(() => { setCur(null); setClosing(false); resolver.current?.(v); resolver.current = null }, 180)
  }

  const dialog = cur && createPortal(
    <div className={`cf-backdrop ${closing ? 'out' : ''}`} onClick={() => done(false)}>
      <div className={`cf-box ${closing ? 'out' : ''} ${cur.danger ? 'danger' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="cf-icon">{cur.danger ? <AlertTriangle size={30} /> : <Sparkles size={30} />}</div>
        <h3 className="cf-title">{cur.title}</h3>
        {cur.body && <div className="cf-body">{cur.body}</div>}
        <div className="cf-actions">
          <button className="btn ghost" onClick={() => done(false)}>ยกเลิก</button>
          <button className={`btn ${cur.danger ? 'bad' : 'primary'}`} autoFocus onClick={() => done(true)}>{cur.ok ?? 'ตกลง'}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
  return [dialog, ask]
}
