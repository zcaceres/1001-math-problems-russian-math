import { useRef, useState, type RefObject } from 'react'
import {
  COLLECTION_IDS,
  getCollection,
  primaryExampleWord,
  type Collection,
  type CollectionId,
  type LetterCase,
} from '../explore/nouns'
import { displayedSymbol } from '../explore/queries'
import type { Activity } from '../listen/nouns'
import { Icon } from './Icon'

export function ActivityMenu({
  triggerRef,
  activity,
  collectionId,
  collection,
  index,
  letterCase,
  muted,
  onOpen,
  onActivityChange,
  onCollectionChange,
  onSelectCard,
  onMuteChange,
  onOpenFamilySettings,
}: {
  triggerRef: RefObject<HTMLButtonElement | null>
  activity: Activity
  collectionId: CollectionId
  collection: Collection
  index: number
  letterCase: LetterCase
  muted: boolean
  onOpen: () => void
  onActivityChange: (activity: Activity) => void
  onCollectionChange: (collection: CollectionId) => void
  onSelectCard: (index: number) => void
  onMuteChange: () => void
  onOpenFamilySettings: () => void
}) {
  const popover = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  function close() {
    popover.current?.hidePopover()
    triggerRef.current?.focus()
  }

  function select(action: () => void) {
    close()
    action()
  }

  return (
    <>
      <button
        ref={triggerRef}
        className="menu-trigger icon-button"
        popoverTarget="activity-menu"
        aria-label="Menú de actividades"
        aria-expanded={open}
        aria-controls="activity-menu"
        aria-haspopup="dialog"
      >
        <Icon name="more" size={24} />
      </button>
      <div
        ref={popover}
        id="activity-menu"
        className="activity-menu"
        popover="auto"
        role="dialog"
        aria-labelledby="menu-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            // Safari does not focus a pointer-activated trigger automatically.
            event.preventDefault()
            close()
          }
        }}
        onToggle={(event) => {
          const isOpen = event.newState === 'open'
          setOpen(isOpen)
          if (isOpen) {
            onOpen()
            // React autoFocus runs at mount, while this popover is still hidden.
            closeButton.current?.focus()
          }
        }}
      >
        <div className="menu-heading">
          <h2 id="menu-title"><Icon name="tile" size={23} /><span>El abecedario de Penélope</span></h2>
          <button ref={closeButton} className="icon-button" aria-label="Cerrar menú" onClick={close}><Icon name="close" /></button>
        </div>
        <section className="menu-section" aria-labelledby="activity-label">
          <h3 id="activity-label">Actividad</h3>
          <button className="menu-option" aria-pressed={activity === 'explore'} onClick={() => select(() => onActivityChange('explore'))}>
            <Icon name="tile" /><span>Explorar</span>{activity === 'explore' && <Icon name="check" size={17} />}
          </button>
          <button className="menu-option" aria-pressed={activity === 'listen'} onClick={() => select(() => onActivityChange('listen'))}>
            <Icon name="ear" /><span>Escuchar y encontrar</span>{activity === 'listen' && <Icon name="check" size={17} />}
          </button>
        </section>
        <section className="menu-section" aria-labelledby="letters-label">
          <h3 id="letters-label">Letras</h3>
          {COLLECTION_IDS.map((id) => (
            <button key={id} className="menu-option" aria-pressed={collectionId === id} onClick={() => select(() => onCollectionChange(id))}>
              <span>{getCollection(id).label}</span>{collectionId === id && <Icon name="check" size={17} />}
            </button>
          ))}
          <div className="menu-letters" aria-label="Ir a una letra">
            {collection.cards.map((card, cardIndex) => (
              <button
                key={card.id}
                aria-label={`Explorar ${displayedSymbol(card, letterCase)}, ${primaryExampleWord(card).word}`}
                aria-pressed={activity === 'explore' && cardIndex === index}
                onClick={() => select(() => onSelectCard(cardIndex))}
              >{displayedSymbol(card, letterCase)}</button>
            ))}
          </div>
        </section>
        <div className="menu-section">
          <button className="menu-option" aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'} aria-pressed={muted} onClick={() => select(onMuteChange)}>
            <Icon name={muted ? 'muted' : 'sound'} /><span>{muted ? 'Activar sonido' : 'Silenciar sonido'}</span>
          </button>
          <button className="menu-option" onClick={() => select(onOpenFamilySettings)}>
            <Icon name="lock" /><span>Para familias</span>
          </button>
        </div>
      </div>
    </>
  )
}
