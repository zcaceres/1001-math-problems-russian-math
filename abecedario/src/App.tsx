import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { BrowserAudio, type PlaybackStatus } from './audio/player'
import { displayLetter, getCollection, type CollectionId, type Letter, type LetterCase } from './content/letters'
import {
  getSoundCardCollection,
  initialExploreSession,
  type ExploreActionResult,
  type ExploreSession,
  type NavigateTarget,
  type SoundCard,
} from './explore/nouns'
import {
  browserLocalStorage,
  readLetterCasePreference,
  writeLetterCasePreference,
} from './explore/preferences'
import { cardPosition, displayedSymbol, displayedWord } from './explore/queries'
import { parseSwipeGesture } from './explore/swipe'
import {
  enterApp,
  navigateCard,
  playPhoneme,
  playWord,
  stopAudio,
  switchCollection,
  toggleMute,
} from './explore/verbs'
import { assetUrl } from './platform/assets'
import { makeRound, type ListeningRound } from './domain/listening'
import { ActivityMenu, type ActivityMode } from './components/ActivityMenu'
import { FamilyDialog } from './components/FamilyDialog'
import { Icon } from './components/Icon'
import { TitleScreen } from './components/TitleScreen'

function readLetterCase(): LetterCase {
  return readLetterCasePreference(browserLocalStorage)
}

function cardStyle(card: Pick<SoundCard, 'color' | 'wash'>): CSSProperties {
  return { '--letter-color': card.color, '--letter-wash': card.wash } as CSSProperties
}

export function App() {
  const [showTitle, setShowTitle] = useState(true)
  const [mode, setMode] = useState<ActivityMode>('explore')
  const [collectionId, setCollectionId] = useState<CollectionId>('vowels')
  const [index, setIndex] = useState(0)
  const [letterCase, setLetterCase] = useState<LetterCase>(readLetterCase)
  const [muted, setMuted] = useState(false)
  const [familyOpen, setFamilyOpen] = useState(false)
  const [playback, setPlayback] = useState<PlaybackStatus>('idle')
  const [playingKey, setPlayingKey] = useState<string>()
  const [round, setRound] = useState<ListeningRound>(() => makeRound(getCollection('vowels')))
  const [answer, setAnswer] = useState<'waiting' | 'again' | 'found'>('waiting')
  const audio = useMemo(() => new BrowserAudio(), [])
  const menuButton = useRef<HTMLButtonElement>(null)
  const exploreButton = useRef<HTMLButtonElement>(null)
  const focusAfterTitle = useRef(false)
  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null)
  const suppressClick = useRef(false)
  const suppressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const collection = getCollection(collectionId)
  const soundCardCollection = getSoundCardCollection(collectionId)
  const card = soundCardCollection.cards[index] ?? soundCardCollection.cards[0]
  const exploreSession: ExploreSession = showTitle
    ? initialExploreSession()
    : { screen: 'active', activity: 'explore', collectionId, index, muted }
  const position = cardPosition(exploreSession, soundCardCollection)
  const playing = playback === 'playing'

  const play = useCallback((name: string) => {
    setPlayingKey(name)
    // A direct request to listen restores sound; there is no silent dead end (D17).
    audio.setMuted(false)
    setMuted(false)
    void audio.play(assetUrl('audio', name))
  }, [audio])

  const runExploreEffect = useCallback((result: ExploreActionResult) => {
    switch (result.effect.kind) {
      case 'play':
        play(result.effect.clip)
        break
      case 'stop':
        audio.stop()
        break
      case 'none':
        break
      default:
        result.effect satisfies never
    }
  }, [audio, play])

  const enterFromTitle = useCallback((restoreFocus: boolean) => {
    focusAfterTitle.current = restoreFocus
    const result = enterApp(initialExploreSession(), getSoundCardCollection(collectionId))
    setShowTitle(false)
    if (result.ok) runExploreEffect(result.value)
  }, [collectionId, runExploreEffect])

  useEffect(() => {
    if (!showTitle && focusAfterTitle.current) {
      exploreButton.current?.focus({ preventScroll: true })
      focusAfterTitle.current = false
    }
  }, [showTitle])

  useEffect(() => {
    const unsubscribe = audio.subscribe(setPlayback)
    return () => {
      clearTimeout(suppressTimer.current)
      unsubscribe()
      audio.dispose()
    }
  }, [audio])

  useEffect(() => {
    const stop = () => {
      if (document.visibilityState === 'hidden') runExploreEffect(stopAudio(exploreSession))
    }
    document.addEventListener('visibilitychange', stop)
    return () => document.removeEventListener('visibilitychange', stop)
  }, [exploreSession, runExploreEffect])

  function handlePlayPhoneme(targetCard: SoundCard) {
    const result = playPhoneme(exploreSession, targetCard)
    if (!result.ok) return
    if (result.value.session.screen === 'active') setMuted(result.value.session.muted)
    runExploreEffect(result.value)
  }

  function handlePlayWord(targetCard: SoundCard) {
    const result = playWord(exploreSession, targetCard)
    if (!result.ok) return
    if (result.value.session.screen === 'active') setMuted(result.value.session.muted)
    runExploreEffect(result.value)
  }

  function handleToggleMute() {
    const result = toggleMute(exploreSession)
    if (!result.ok || result.value.session.screen !== 'active') return
    const nextMuted = result.value.session.muted
    audio.setMuted(nextMuted)
    setMuted(nextMuted)
    runExploreEffect(result.value)
  }

  function handleNavigateCard(target: NavigateTarget) {
    const result = navigateCard(exploreSession, soundCardCollection, target)
    if (!result.ok || result.value.session.screen !== 'active') return
    setIndex(result.value.session.index)
    runExploreEffect(result.value)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (showTitle || mode !== 'explore' || familyOpen) return
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    swipeStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLElement>) {
    const start = swipeStart.current
    if (!start || start.id !== event.pointerId) return
    swipeStart.current = null
    if (showTitle || mode !== 'explore' || familyOpen) return
    const direction = parseSwipeGesture(event.clientX - start.x, event.clientY - start.y)
    if (direction === null) return
    suppressClick.current = true
    clearTimeout(suppressTimer.current)
    suppressTimer.current = setTimeout(() => { suppressClick.current = false }, 0)
    handleNavigateCard(direction)
  }

  function handlePointerCancel() {
    swipeStart.current = null
  }

  function handleClickCapture(event: ReactMouseEvent<HTMLElement>) {
    if (!suppressClick.current) return
    suppressClick.current = false
    clearTimeout(suppressTimer.current)
    event.preventDefault()
    event.stopPropagation()
  }

  function selectCardByIndex(nextIndex: number) {
    const targetCard = soundCardCollection.cards[nextIndex]
    if (!targetCard) return
    setMode('explore')
    handleNavigateCard({ kind: 'card', id: targetCard.id })
  }

  function changeCollection(next: CollectionId) {
    const nextSoundCardCollection = getSoundCardCollection(next)
    const nextListeningRound = makeRound(getCollection(next))
    setCollectionId(next)
    setIndex(0)
    setRound(nextListeningRound)
    setAnswer('waiting')
    if (mode === 'explore') {
      const result = switchCollection(exploreSession, nextSoundCardCollection)
      if (result.ok) runExploreEffect(result.value)
    } else if (!muted) {
      play(nextListeningRound.target.sound)
    } else {
      runExploreEffect(stopAudio(exploreSession))
    }
  }

  function changeMode(next: ActivityMode) {
    if (next === mode) return
    runExploreEffect(stopAudio(exploreSession))
    setMode(next)
    setAnswer('waiting')
    if (next === 'listen') {
      const nextListeningRound = makeRound(collection)
      setRound(nextListeningRound)
      if (!muted) play(nextListeningRound.target.sound)
    } else if (!muted) {
      handlePlayPhoneme(card)
    }
  }

  function nextRound() {
    runExploreEffect(stopAudio(exploreSession))
    const nextListeningRound = makeRound(collection, round.target.id)
    setRound(nextListeningRound)
    setAnswer('waiting')
    if (!muted) play(nextListeningRound.target.sound)
  }

  function choose(choice: Letter) {
    if (answer === 'found') {
      if (choice.id === round.target.id) play(choice.wordAudio)
      return
    }
    if (choice.id === round.target.id) {
      setAnswer('found')
      play(choice.wordAudio)
    } else {
      setAnswer('again')
      play(round.target.sound)
    }
  }

  function changeCase(next: LetterCase) {
    setLetterCase(next)
    writeLetterCasePreference(browserLocalStorage, next)
  }

  const shownWord = displayedWord(card, letterCase)

  return (
    <>
    <div className="app-shell" inert={showTitle} aria-hidden={showTitle || undefined}>
      <ActivityMenu
        triggerRef={menuButton}
        mode={mode}
        collectionId={collectionId}
        collection={collection}
        index={index}
        letterCase={letterCase}
        muted={muted}
        onOpen={() => runExploreEffect(stopAudio(exploreSession))}
        onModeChange={changeMode}
        onCollectionChange={changeCollection}
        onLetterChange={selectCardByIndex}
        onMuteChange={handleToggleMute}
        onFamilies={() => { runExploreEffect(stopAudio(exploreSession)); setFamilyOpen(true) }}
      />

      <main
        className="activity-stage"
        style={cardStyle(mode === 'explore' ? card : round.target)}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClickCapture={handleClickCapture}
      >
        <h1 className="sr-only">{mode === 'explore' ? 'Explorar los sonidos' : 'Escuchar y encontrar'}</h1>
        <section className={`learning-space ${mode === 'listen' ? 'listening-space' : ''}`} aria-label={mode === 'explore' ? 'Explorar los sonidos' : 'Escuchar y encontrar'}>
          {mode === 'explore' ? (
            <div className="explore-content" key={`${collectionId}-${card.id}-${letterCase}`}>
              <button ref={exploreButton} className="letter-panel" aria-label={`Escuchar la letra ${card.symbol}`} onClick={() => handlePlayPhoneme(card)}>
                <span className={`hero-letter ${playing && playingKey === card.phonemeClip ? 'is-speaking' : ''}`}>{displayedSymbol(card, letterCase)}</span>
                <span className={`sound-disc ${playing && playingKey === card.phonemeClip ? 'is-playing' : ''}`}><Icon name="sound" size={24} /></span>
              </button>
              <button className="picture-panel" aria-label={`Escuchar la palabra ${card.word}`} onClick={() => handlePlayWord(card)}>
                <span className="illustration-frame">
                  <span className="illustration-ground" />
                  <img className={`hero-illustration ${playing && playingKey === card.wordClip ? 'is-speaking' : ''}`} src={assetUrl('images', card.image)} alt={card.word} draggable="false" />
                </span>
                <span className="picture-word"><span>{shownWord[0]}</span>{shownWord.slice(1)}</span>
              </button>
            </div>
          ) : (
            <div className="listen-content">
              <button className={`listen-sound ${playing && playingKey === round.target.sound ? 'is-playing' : ''}`} aria-label="Escuchar la letra que buscamos" onClick={() => play(round.target.sound)}><Icon name="sound" size={44} /></button>
              <div className="listening-choices">
                {round.choices.map((choice) => (
                  <button
                    key={choice.id}
                    className={`choice-card ${answer === 'found' && choice.id === round.target.id ? 'is-found' : ''}`}
                    aria-label={`Elegir ${displayLetter(choice, letterCase)}`}
                    aria-disabled={answer === 'found' && choice.id !== round.target.id}
                    onClick={() => choose(choice)}
                    style={cardStyle(choice)}
                  >
                    <span>{displayLetter(choice, letterCase)}</span>
                    {answer === 'found' && choice.id === round.target.id && <span className="found-check"><Icon name="check" size={26} /></span>}
                  </button>
                ))}
              </div>
              <div className="sr-only" aria-live="polite">
                {answer === 'found' ? '¡La encontraste!' : answer === 'again' ? 'Escuchemos una vez más. Tú puedes.' : 'Toca la letra que escuchaste.'}
              </div>
            </div>
          )}
        </section>

        <div className={playback === 'unavailable' ? 'audio-error' : 'sr-only'} role="status">
          {playback === 'unavailable' ? 'No pudimos reproducir el audio. Toca de nuevo para reintentar.' : ''}
        </div>

        <div className={`activity-navigation ${mode === 'listen' ? 'listening-navigation' : ''}`}>
          {mode === 'explore' ? <>
            <button className="arrow-button" aria-label="Letra anterior" onClick={() => handleNavigateCard('previous')}><Icon name="arrow-left" size={28} /></button>
            <div className="letter-position" role="img" aria-label={`Letra ${position?.current ?? index + 1} de ${position?.total ?? soundCardCollection.cards.length}`}>
              {soundCardCollection.cards.map((item, itemIndex) => <span key={item.id} className={itemIndex === index ? 'current' : ''} />)}
            </div>
            <button className="arrow-button" aria-label="Letra siguiente" onClick={() => handleNavigateCard('next')}><Icon name="arrow-right" size={28} /></button>
          </> : answer === 'found' && <button className="arrow-button next-sound" aria-label="Otro sonido" onClick={nextRound}><Icon name="arrow-right" size={28} /></button>}
        </div>
      </main>

      {familyOpen && <FamilyDialog letterCase={letterCase} onCaseChange={changeCase} onClose={() => { setFamilyOpen(false); menuButton.current?.focus() }} />}
    </div>
    {showTitle && <TitleScreen onEnter={enterFromTitle} />}
    </>
  )
}
