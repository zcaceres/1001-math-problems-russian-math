import { useEffect, useRef } from 'react'
import type { LetterCase } from '../explore/nouns'
import type { FamilyGate } from '../family/nouns'
import { HOLD_DURATION_MS, unlockFamilySettings } from '../family/verbs'
import { Icon } from './Icon'

export function FamilyDialog({
  gate,
  letterCase,
  onGateChange,
  onSetLetterCase,
  onClose,
}: {
  gate: FamilyGate
  letterCase: LetterCase
  onGateChange: (gate: FamilyGate) => void
  onSetLetterCase: (letterCase: LetterCase) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const gateRef = useRef(gate)
  gateRef.current = gate
  const title = useRef<HTMLHeadingElement>(null)

  const unlocked = gate.status === 'unlocked'
  const holding = gate.status === 'locked' && gate.holdStartedAt !== null

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    element.showModal()
    return () => {
      clearTimeout(timer.current)
      element.close()
    }
  }, [])

  useEffect(() => {
    if (unlocked) title.current?.focus()
  }, [unlocked])

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        clearTimeout(timer.current)
        timer.current = undefined
        const cancelled = unlockFamilySettings(gateRef.current, 'cancel', () => new Date())
        if (cancelled.ok) onGateChange(cancelled.value)
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [onGateChange])

  function close() {
    clearTimeout(timer.current)
    timer.current = undefined
    // Remove the modal's inert state before returning focus to its opener.
    dialog.current?.close()
    onClose()
  }

  function cancelHold() {
    clearTimeout(timer.current)
    timer.current = undefined
    const cancelled = unlockFamilySettings(gateRef.current, 'cancel', () => new Date())
    if (cancelled.ok) onGateChange(cancelled.value)
  }

  function startHold() {
    if (timer.current) return
    const startedAt = new Date()
    const held = unlockFamilySettings(gateRef.current, 'hold', () => startedAt)
    if (!held.ok) return
    onGateChange(held.value)
    timer.current = setTimeout(() => {
      timer.current = undefined
      const completedAt = new Date(Math.max(Date.now(), startedAt.getTime() + HOLD_DURATION_MS))
      const result = unlockFamilySettings(held.value, 'complete', () => completedAt)
      if (result.ok) onGateChange(result.value)
    }, HOLD_DURATION_MS)
  }

  return (
    <dialog ref={dialog} className="family-dialog" aria-labelledby="family-title" onCancel={(event) => { event.preventDefault(); close() }}>
      <button className="icon-button dialog-close" aria-label="Cerrar espacio para familias" onClick={close}><Icon name="close" /></button>
      <div className={`dialog-symbol ${unlocked ? 'is-unlocked' : ''}`}><Icon name={unlocked ? 'tile' : 'lock'} size={29} /></div>
      <h2 id="family-title" ref={title} tabIndex={-1}>{unlocked ? 'Crecer a su ritmo.' : 'Un espacio para familias.'}</h2>
      {!unlocked ? <>
        <p>Las cosas de grandes se quedan aquí.<br />Mantén presionado el botón durante 2 segundos para entrar.</p>
        <button
          className={`hold-button ${holding ? 'is-holding' : ''}`}
          onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); startHold() }}
          onPointerUp={cancelHold}
          onPointerCancel={cancelHold}
          onLostPointerCapture={cancelHold}
          onBlur={cancelHold}
          onContextMenu={(event) => event.preventDefault()}
          onKeyDown={(event) => {
            if (event.key === ' ' || event.key === 'Enter') {
              event.preventDefault()
              if (!event.repeat) startHold()
            }
          }}
          onKeyUp={cancelHold}
        >
          <span><Icon name="lock" size={18} /> {holding ? 'Un momentito…' : 'Mantén presionado para entrar'}</span>
        </button>
      </> : <>
        <p>Unos minutos juntos valen más que muchas letras. Acompaña, escucha y deja que tu peque explore.</p>
        <section className="family-section" aria-labelledby="letter-case-label">
          <h3 id="letter-case-label">Así vemos las letras</h3>
          <div className="case-options">
            <button aria-pressed={letterCase === 'lower'} onClick={() => onSetLetterCase('lower')}><span>abc</span>Minúsculas <small>Recomendado para empezar</small></button>
            <button aria-pressed={letterCase === 'upper'} onClick={() => onSetLetterCase('upper')}><span>ABC</span>Mayúsculas <small>Otra forma de reconocerlas</small></button>
          </div>
        </section>
        <section className="audio-note">
          <Icon name="sound" size={22} />
          <div><h3>Grabaciones de voz</h3><p>Las letras y las palabras tienen voz humana. Las consonantes se escuchan con sus sonidos aislados (fonemas) en lugar de los nombres de las letras. Estas grabaciones aún no tienen una revisión educativa.</p></div>
        </section>
        <div className="family-principles">
          <span><Icon name="check" size={16} /> Explorar sin prisa</span>
          <span><Icon name="check" size={16} /> Sin anuncios, cuentas ni puntuaciones</span>
          <span><Icon name="check" size={16} /> Las preferencias se guardan solo aquí</span>
        </div>
        <button className="primary-button family-done" onClick={close}>Volver a descubrir <Icon name="arrow-right" size={18} /></button>
      </>}
    </dialog>
  )
}
