import { useState } from 'react'
import { LockOpen } from 'lucide-react'
import { useCountdown, TimeBar } from '../components/common'
import { DROPOUT_OPTIONS, EPOCH_RANGE, LR_OPTIONS, OPT_OPTIONS, PARAM_INFO, PICK_SECONDS, type ParamKey } from '../config'

interface Props {
  param: ParamKey
  onSubmit: (value: number | string | boolean | null) => void // null = หมดเวลา
}

// หน้าตั้งค่าหลังผ่านมินิเกม มีเวลา 10 วินาที
export function PickParam({ param, onSubmit }: Props) {
  const [value, setValue] = useState<number | string | boolean | null>(null)
  const [epochText, setEpochText] = useState('')
  const [sent, setSent] = useState(false)
  const info = PARAM_INFO[param]

  const submit = (v: number | string | boolean | null) => {
    if (sent) return
    setSent(true)
    onSubmit(v)
  }
  const left = useCountdown(PICK_SECONDS, param, () => submit(null), sent)

  const epochNum = Number(epochText)
  const epochValid = Number.isInteger(epochNum) && epochNum >= EPOCH_RANGE.min && epochNum <= EPOCH_RANGE.max
  const ready = param === 'epochs' ? epochValid : value !== null

  return (
    <div className="card pop">
      <div className="center" style={{ marginBottom: 10 }}>
        <div className="pill good" style={{ marginBottom: 8 }}><LockOpen size={14} /> ผ่านแล้ว ตั้งค่าได้เลย</div>
        <h2 style={{ color: 'var(--primary)' }}>ตั้งค่า {info.name}</h2>
        <p className="muted" style={{ marginTop: 6 }}>{info.hint}</p>
      </div>
      <div className="row between" style={{ marginBottom: 6 }}>
        <span className="muted">หมดเวลาจะใช้ค่าเริ่มต้น</span>
        <span className="big-timer" style={{ fontSize: '1.6rem' }}>{Math.ceil(left / 1000)}</span>
      </div>
      <TimeBar leftMs={left} totalMs={PICK_SECONDS * 1000} />

      <div style={{ margin: '18px 0' }}>
        {param === 'epochs' && (
          <div className="stack" style={{ gap: 6 }}>
            <input
              className="input"
              style={{ textAlign: 'center', fontSize: '1.8rem' }}
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder={`${EPOCH_RANGE.min}–${EPOCH_RANGE.max}`}
              value={epochText}
              autoFocus
              onChange={(e) => setEpochText(e.target.value.replace(/\D/g, '').slice(0, 2))}
              onKeyDown={(e) => { if (e.key === 'Enter' && epochValid) submit(epochNum) }}
            />
            <span className="muted center">พิมพ์จำนวน epoch ระหว่าง {EPOCH_RANGE.min}–{EPOCH_RANGE.max}</span>
          </div>
        )}
        {param === 'lr' && <Options options={LR_OPTIONS} value={value} onChange={setValue} />}
        {param === 'optimizer' && <Options options={OPT_OPTIONS} value={value} onChange={setValue} />}
        {param === 'dropout' && <Options options={DROPOUT_OPTIONS} value={value} onChange={setValue} />}
        {param === 'aug' && (
          <Options options={[true, false]} labels={['เปิด', 'ปิด']} value={value} onChange={setValue} />
        )}
      </div>

      <button className="btn primary block" disabled={!ready || sent} onClick={() => submit(param === 'epochs' ? epochNum : value)}>
        ยืนยัน
      </button>
    </div>
  )
}

function Options<T extends number | string | boolean>({ options, labels, value, onChange }: { options: T[]; labels?: string[]; value: unknown; onChange: (v: T) => void }) {
  return (
    <div className="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
      {options.map((o, i) => (
        <button key={String(o)} className={`btn ${value === o ? 'selected' : ''}`} style={{ minWidth: 90, fontSize: '1.1rem' }} onClick={() => onChange(o)}>
          {labels?.[i] ?? String(o)}
        </button>
      ))}
    </div>
  )
}
