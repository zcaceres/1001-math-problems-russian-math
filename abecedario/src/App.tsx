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
import { ActivityMenu } from './components/ActivityMenu'
import { FamilyDialog } from './components/FamilyDialog'
import { Icon } from './components/Icon'
import { OpeningScreen } from './components/OpeningScreen'
import { PositionIndicators, WordPositionDots } from './components/PositionIndicators'
import { BrowserAudio, type PlaybackStatus } from './integrations/browser-audio/browser'
import {
  activeExampleWord,
  getCollection,
  initialSession,
  primaryExampleWord,
  type CollectionId,
  type ExampleWord,
  type LetterCase,
  type NavigateTarget,
  type PlaybackEffect,
  type Session,
  type SoundCard,
} from './explore/nouns'
import { readLetterCasePreference } from './explore/preferences'
import { cardPosition, displayedSymbol, displayedWord, wordPosition } from './explore/queries'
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
import { initialFamilyGate, type FamilyGate } from './family/nouns'
import { closeFamilySettings, openFamilySettings, setLetterCase as setFamilyLetterCase } from './family/verbs'
import { browserLocalStorage } from './integrations/local-storage/browser'
import type { Activity, ListeningRound } from './listen/nouns'
import {
  chooseCard,
  playPhoneme as playListenPhoneme,
  startRound,
  switchActivity,
} from './listen/verbs'
import { assetUrl } from './platform/assets'

function readLetterCase(): LetterCase {
  return readLetterCasePreference(browserLocalStorage)
}

function cardStyle(card: Pick<SoundCard, 'color' | 'wash'>): CSSProperties {
  return { '--letter-color': card.color, '--letter-wash': card.wash } as CSSProperties
}

export function App() {
  const [session, setSession] = useState<Session>(initialSession)
  const [letterCase, setLetterCase] = useState<LetterCase>(readLetterCase)
  const [familyGate, setFamilyGate] = useState<FamilyGate>(initialFamilyGate)
  const [listeningRound, setListeningRound] = useState<ListeningRound | null>(null)
  const [playback, setPlayback] = useState<PlaybackStatus>('idle')
  const [playingKey, setPlayingKey] = useState<string>()
  const audio = useMemo(() => new BrowserAudio(), [])
  const menuButton = useRef<HTMLButtonElement>(null)
  const exploreButton = useRef<HTMLButtonElement>(null)
  const focusAfterOpening = useRef(false)
  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null)
  const suppressClick = useRef(false)
  const suppressTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const sessionRef = useRef(session)
  sessionRef.current = session

  const showOpening = session.screen === 'opening'
  const activity: Activity = session.screen === 'active' ? session.activity : 'explore'
  const collectionId: CollectionId = session.screen === 'active' ? session.collectionId : 'vowels'
  const index = session.screen === 'active' ? session.index : 0
  const wordIndex = session.screen === 'active' ? session.wordIndex : 0
  const muted = session.screen === 'active' ? session.muted : false
  const familyOpen = familyGate.status !== 'closed'

  const collection = getCollection(collectionId)
  const card = collection.cards[index] ?? collection.cards[0]!
  const example = activeExampleWord(card, wordIndex)
  const position = cardPosition(session, collection)
  const examplePosition = wordPosition(session, collection)
  const playing = playback === 'playing'

  const play = useCallback((clip: string) => {
    setPlayingKey(clip)
    void audio.play(assetUrl('audio', clip))
  }, [audio])

  const runEffect = useCallback((effect: PlaybackEffect) => {
    switch (effect.kind) {
      case 'play':
        play(effect.clip)
        break
      case 'stop':
        audio.stop()
        break
      case 'none':
        break
      default:
        effect satisfies never
    }
  }, [audio, play])

  const enterFromOpening = useCallback((restoreFocus: boolean) => {
    focusAfterOpening.current = restoreFocus
    const result = enterApp(initialSession(), getCollection('vowels'))
    if (!result.ok) return
    setSession(result.value.session)
    runEffect(result.value.effect)
  }, [runEffect])

  useEffect(() => {
    if (!showOpening && focusAfterOpening.current) {
      exploreButton.current?.focus({ preventScroll: true })
      focusAfterOpening.current = false
    }
  }, [showOpening])

  useEffect(() => {
    const unsubscribe = audio.subscribe(setPlayback)
    return () => {
      clearTimeout(suppressTimer.current)
      unsubscribe()
      audio.dispose()
    }
  }, [audio])

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        runEffect(stopAudio(sessionRef.current).effect)
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [runEffect])

  function handlePlayPhoneme(targetCard: SoundCard) {
    const result = playPhoneme(session, targetCard)
    if (!result.ok) return
    setSession(result.value.session)
    runEffect(result.value.effect)
  }

  function handlePlayWord(targetExample: ExampleWord) {
    const result = playWord(session, targetExample)
    if (!result.ok) return
    setSession(result.value.session)
    runEffect(result.value.effect)
  }

  function handleToggleMute() {
    const result = toggleMute(session)
    if (!result.ok || result.value.session.screen !== 'active') return
    setSession(result.value.session)
    runEffect(result.value.effect)
  }

  function handleNavigateCard(target: NavigateTarget) {
    const result = navigateCard(session, collection, target)
    if (!result.ok || result.value.session.screen !== 'active') return
    setSession(result.value.session)
    runEffect(result.value.effect)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (showOpening || activity !== 'explore' || familyOpen) return
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    swipeStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLElement>) {
    const start = swipeStart.current
    if (!start || start.id !== event.pointerId) return
    swipeStart.current = null
    if (showOpening || activity !== 'explore' || familyOpen) return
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

  function handleSelectCard(nextIndex: number) {
    const targetCard = collection.cards[nextIndex]
    if (!targetCard) return
    const result = navigateCard(session, collection, { kind: 'card', id: targetCard.id })
    if (!result.ok || result.value.session.screen !== 'active') return
    setSession(result.value.session)
    setListeningRound(null)
    runEffect(result.value.effect)
  }

  function handleSwitchCollection(nextId: CollectionId) {
    const nextCollection = getCollection(nextId)
    const result = switchCollection(session, nextCollection)
    if (!result.ok || result.value.session.screen !== 'active') return
    if (activity === 'listen') {
      const started = startRound(result.value.session, null, nextCollection, Math.random)
      if (!started.ok) return
      audio.stop()
      setSession(started.value.session)
      setListeningRound(started.value.round)
      runEffect(started.value.effect)
      return
    }
    setSession(result.value.session)
    runEffect(result.value.effect)
  }

  function handleSwitchActivity(nextActivity: Activity) {
    const result = switchActivity(session, nextActivity, collection, Math.random)
    if (!result.ok || result.value.activity === 'unchanged') return
    audio.stop()
    setSession(result.value.session)
    if (result.value.activity === 'listen') {
      setListeningRound(result.value.round)
    } else {
      setListeningRound(null)
    }
    runEffect(result.value.effect)
  }

  function handleStartRound() {
    const result = startRound(session, listeningRound, collection, Math.random)
    if (!result.ok) return
    audio.stop()
    setSession(result.value.session)
    setListeningRound(result.value.round)
    runEffect(result.value.effect)
  }

  function handleChooseCard(choice: SoundCard) {
    const result = chooseCard(session, listeningRound, choice.id)
    if (!result.ok) return
    setSession(result.value.session)
    setListeningRound(result.value.round)
    runEffect(result.value.effect)
  }

  function handlePlayListenPhoneme() {
    const result = playListenPhoneme(session, listeningRound)
    if (!result.ok) return
    setSession(result.value.session)
    runEffect(result.value.effect)
  }

  function handleOpenFamilySettings() {
    const result = openFamilySettings(session, familyGate)
    if (!result.ok) return
    setFamilyGate(result.value.gate)
    runEffect(result.value.effect)
  }

  function handleSetLetterCase(next: LetterCase) {
    const result = setFamilyLetterCase(familyGate, next, browserLocalStorage)
    if (!result.ok) return
    setLetterCase(result.value.letterCase)
  }

  function handleCloseFamilySettings() {
    const result = closeFamilySettings(familyGate)
    if (result.ok) {
      setFamilyGate(result.value.gate)
      runEffect(result.value.effect)
    }
    menuButton.current?.focus()
  }

  const shownWord = displayedWord(example, letterCase)
  const stageCard = activity === 'listen' && listeningRound !== null ? listeningRound.target : card

  return (
    <>
    <div className="app-shell" inert={showOpening} aria-hidden={showOpening || undefined}>
      <ActivityMenu
        triggerRef={menuButton}
        activity={activity}
        collectionId={collectionId}
        collection={collection}
        index={index}
        letterCase={letterCase}
        muted={muted}
        onOpen={() => runEffect(stopAudio(session).effect)}
        onActivityChange={handleSwitchActivity}
        onCollectionChange={handleSwitchCollection}
        onSelectCard={handleSelectCard}
        onMuteChange={handleToggleMute}
        onOpenFamilySettings={handleOpenFamilySettings}
      />

      <main
        className="activity-stage"
        style={cardStyle(stageCard)}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onClickCapture={handleClickCapture}
      >
        <h1 className="sr-only">{activity === 'explore' ? 'Explorar los sonidos' : 'Escuchar y encontrar'}</h1>
        <section className={`learning-space ${activity === 'listen' ? 'listening-space' : ''}`} aria-label={activity === 'explore' ? 'Explorar los sonidos' : 'Escuchar y encontrar'}>
          {activity === 'explore' ? (
            <div className="explore-content" key={`${collectionId}-${card.id}-${letterCase}`}>
              <button ref={exploreButton} className="letter-panel" aria-label={`Escuchar la letra ${card.symbol}`} onClick={() => handlePlayPhoneme(card)}>
                <span className="letter-visual">
                  <span className={`hero-letter ${playing && playingKey === card.phonemeClip ? 'is-speaking' : ''}`}>{displayedSymbol(card, letterCase)}</span>
                </span>
                <span className="panel-caption">
                  <span className={`sound-disc ${playing && playingKey === card.phonemeClip ? 'is-playing' : ''}`}><Icon name="sound" size={24} /></span>
                </span>
              </button>
              <div className="picture-column">
                <button
                  key={`${card.id}-${wordIndex}-${letterCase}`}
                  className="picture-panel"
                  aria-label={`Escuchar la palabra ${example.word}`}
                  onClick={() => handlePlayWord(example)}
                >
                  <span className="illustration-frame">
                    <span className="illustration-ground" />
                    <img className={`hero-illustration ${playing && playingKey === example.wordClip ? 'is-speaking' : ''}`} src={assetUrl('images', example.image)} alt={example.word} draggable="false" />
                  </span>
                  <span className="panel-caption">
                    <span className="picture-word"><span>{shownWord[0]}</span>{shownWord.slice(1)}</span>
                  </span>
                </button>
                <WordPositionDots
                  wordKeys={card.examples.map((item) => item.wordClip)}
                  activeWordIndex={wordIndex}
                  wordPosition={examplePosition ?? { current: wordIndex + 1, total: card.examples.length }}
                />
              </div>
            </div>
          ) : listeningRound !== null && (
            <div className="listen-content">
              <button className={`listen-sound ${playing && playingKey === listeningRound.target.phonemeClip ? 'is-playing' : ''}`} aria-label="Escuchar la letra que buscamos" onClick={handlePlayListenPhoneme}><Icon name="sound" size={44} /></button>
              <div className="listening-choices">
                {listeningRound.choices.map((choice) => {
                  const isFoundCard = listeningRound.answer === 'found' && choice.id === listeningRound.target.id
                  const foundExample = primaryExampleWord(choice)
                  const foundWord = displayedWord(foundExample, letterCase)
                  return (
                    <button
                      key={choice.id}
                      className={`choice-card ${isFoundCard ? 'is-found' : ''}`}
                      aria-label={`Elegir ${displayedSymbol(choice, letterCase)}`}
                      aria-disabled={listeningRound.answer === 'found' && choice.id !== listeningRound.target.id}
                      onClick={() => handleChooseCard(choice)}
                      style={cardStyle(choice)}
                    >
                      {isFoundCard ? (
                        <span className="choice-found-layout">
                          <img
                            className={`choice-found-illustration ${playing && playingKey === foundExample.wordClip ? 'is-speaking' : ''}`}
                            src={assetUrl('images', foundExample.image)}
                            alt=""
                            aria-hidden="true"
                            draggable="false"
                          />
                          <span className="choice-found-meta">
                            <span className="choice-found-symbol">{displayedSymbol(choice, letterCase)}</span>
                            <span className="choice-found-word" aria-hidden="true"><span>{foundWord[0]}</span>{foundWord.slice(1)}</span>
                          </span>
                        </span>
                      ) : (
                        <span className="choice-symbol">{displayedSymbol(choice, letterCase)}</span>
                      )}
                      {isFoundCard && <span className="found-check"><Icon name="check" size={24} /></span>}
                    </button>
                  )
                })}
              </div>
              <div className="sr-only" aria-live="polite">
                {listeningRound.answer === 'found' ? '¡La encontraste!' : listeningRound.answer === 'again' ? 'Escuchemos una vez más. Tú puedes.' : 'Toca la letra que escuchaste.'}
              </div>
            </div>
          )}
        </section>

        <div className={playback === 'unavailable' ? 'audio-error' : 'sr-only'} role="status">
          {playback === 'unavailable' ? 'No pudimos reproducir el audio. Toca de nuevo para reintentar.' : ''}
        </div>

        <div className={`activity-navigation ${activity === 'listen' ? 'listening-navigation' : ''}`}>
          {activity === 'explore' ? <>
            <button className="arrow-button" aria-label="Página anterior" onClick={() => handleNavigateCard('previous')}><Icon name="arrow-left" size={28} /></button>
            <PositionIndicators
              cardIds={collection.cards.map((item) => item.id)}
              activeCardIndex={index}
              cardPosition={position ?? { current: index + 1, total: collection.cards.length }}
              wordKeys={card.examples.map((item) => item.wordClip)}
              activeWordIndex={wordIndex}
              wordPosition={examplePosition ?? { current: wordIndex + 1, total: card.examples.length }}
              showWordDots={false}
            />
            <button className="arrow-button" aria-label="Página siguiente" onClick={() => handleNavigateCard('next')}><Icon name="arrow-right" size={28} /></button>
          </> : listeningRound?.answer === 'found' && <button className="arrow-button next-sound" aria-label="Otro sonido" onClick={handleStartRound}><Icon name="arrow-right" size={28} /></button>}
        </div>
      </main>

      {familyOpen && (
        <FamilyDialog
          gate={familyGate}
          letterCase={letterCase}
          onGateChange={setFamilyGate}
          onSetLetterCase={handleSetLetterCase}
          onClose={handleCloseFamilySettings}
        />
      )}
    </div>
    {showOpening && <OpeningScreen onEnter={enterFromOpening} />}
    </>
  )
}
