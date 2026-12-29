# Explore Sound Cards: Acceptance Criteria

A Child opens El abecedario de Penélope, unlocks Browser Audio through the tap-to-enter opening screen, and explores
Sound Cards—hearing human-recorded Spanish phonemes and example words across staged Collections—at their own calm pace.
Planned as a domain harness backed by the React web app ([plan](plan.md)).

Rules that hold whichever journey is involved, and the decisions (D#), questions (U#) and invariants (I#) cited here,
are in [`REQUIREMENTS.md`](../../../REQUIREMENTS.md). These criteria say what Child and Family Member can do and see;
they cite rules rather than restate them. The [plan](plan.md) says which slice covers each.

Each criterion is one or more Gherkin scenarios tagged with its id (`@EX-1`) and the decisions, questions and
invariants it cites. Scenarios that share an id make up one criterion. A criterion that cites an open question (U#)
holds only for the prototype's stand-in until that question is decided.

## Steps

1. **Enter app.** Child activates the tap-to-enter opening screen to unlock Browser Audio and land on the first Sound Card of *Las vocales* with its phoneme autoplaying.
2. **Hear phoneme and example word.** Child taps the Sound Card's symbol to play its phoneme or its illustration to play its example word, with single-channel cancellation on rapid taps.
3. **Browse the Collection.** Child moves through Sound Cards using wrap-around arrows or horizontal swipe gestures, seeing updated Card Position and hearing each new phoneme automatically when unmuted.
4. **Switch Collection.** Child or Family Member jumps directly to a Sound Card or switches between staged Collections, stopping active audio, resetting position, and autoplaying the newly shown phoneme when unmuted.
5. **Handle interruptions and audio failures.** Mute, menu open, page backgrounding, Browser Audio failures, and blocked Local Storage degrade calmly without trapping the Child.
6. **Turn pages through Example Words.** Previous/next arrows and horizontal swipes step word-by-word through a Sound Card's Example Words (with phoneme autoplay and visual-only Word Position dots) before crossing into the adjacent Sound Card, while menu jumps and Collection switches reset to Word Position 1.

## 1. Enter app

```gherkin
@EX-1 @D14 @D18 @D19 @I7
Scenario: Activating the opening screen unlocks Browser Audio and opens Explorar on card 1
  Given a fresh Session on the opening screen with Browser Audio locked
  When Child performs enter app via the "Entrar" button or by tapping anywhere on the opening screen
  Then Browser Audio is unlocked
  And Activity is explore on Collection "Las vocales" at Card Position 1 of 5 ("a")
  And play phoneme starts "a.mp3" automatically (D14, D18, D19, I7)

@EX-1 @D18 @D19 @I7
Scenario: Opening screen never auto-dismisses without a user gesture
  Given a fresh Session on the opening screen
  When time passes without any user tap or keyboard activation
  Then the opening screen remains shown and Browser Audio remains locked (D18, I7)

@EX-2 @D18 @I7
Scenario: Sound Card interactions are refused while the opening screen is shown
  Given a fresh Session on the opening screen
  When Child attempts play phoneme, play word, or navigate card before enter app
  Then the action is refused and no audio plays (D18, I7)
```

## 2. Hear phoneme and example word

```gherkin
@EX-3 @D1 @D5 @D8 @D13 @D23 @D25 @I2
Scenario: Tapping symbol plays human-recorded phoneme and tapping illustration plays example word
  Given Child has entered explore on Sound Card "a" ("abeja") with letterCase "lower"
  Then Displayed Symbol shows "a" alongside its illustration and accented Displayed Word "abeja" (D23, D25)
  When Child performs play phoneme
  Then Browser Audio plays human-recorded clip "a.mp3" (D1, D8, I2)
  When Child performs play word
  Then Browser Audio plays human-recorded clip "abeja.mp3" (D5, D8, I2)

@EX-4 @D12 @D24 @I1
Scenario: Rapid repeated taps cancel active playback and ignore stale callbacks
  Given Child is in explore and "a.mp3" is currently playing
  When Child immediately performs play word ("abeja.mp3") and then play phoneme ("a.mp3")
  Then each new request stops the previous clip before starting the next (D12, I1)
  And Playback Status reflects only the latest clip, ignoring stale completion or error events (D24, I1)
```

## 3. Browse the Collection

```gherkin
@EX-5 @D5 @D20 @D22 @D41 @D45 @D48
Scenario: Backward navigation from the first Sound Card's first Example Word wraps to the last Sound Card's last Example Word
  Given Child is in explore on "Las vocales" at Card Position 1 of 5 ("a") and Word Position 1 of 10 ("abeja") and Session is unmuted
  When Child performs navigate card previous
  Then the active Sound Card wraps to "u" at Card Position 5 of 5 and Word Position 6 of 6 ("ukelele")
  And play phoneme starts "u.mp3" automatically

@EX-5 @D5 @D20 @D22 @D41 @D42 @D48
Scenario: Forward navigation past the last Sound Card's last Example Word wraps back to the first Sound Card's first Example Word
  Given Child is in explore on "Las vocales" at Card Position 5 of 5 ("u") and Word Position 6 of 6 ("ukelele") and Session is unmuted
  When Child performs navigate card next
  Then the active Sound Card wraps to "a" at Card Position 1 of 5 and Word Position 1 of 10 ("abeja")
  And play phoneme starts "a.mp3" automatically

@EX-6 @D21 @D22 @D41 @D42
Scenario: Horizontal swipe left advances to the next Example Word without triggering an underlying tap
  Given Child is in explore on "Las vocales" at Card Position 1 of 5 ("a") and Word Position 1 of 10 ("abeja")
  When Child swipes horizontally left across the canvas past the swipe threshold
  Then navigate card advances to Word Position 2 of 10 ("avión") on "a" and plays "a.mp3" without triggering the card underneath

@EX-6 @D21 @D22 @D45
Scenario: Horizontal swipe right returns to the previous Example Word without triggering an underlying tap
  Given Child is in explore on "Las vocales" at Card Position 1 of 5 ("a") and Word Position 2 of 10 ("avión")
  When Child swipes horizontally right across the canvas past the swipe threshold
  Then navigate card returns to Word Position 1 of 10 ("abeja") on "a" and plays "a.mp3" without triggering the card underneath

@EX-6 @D21
Scenario: Short or mostly vertical touches remain normal taps
  Given Child is in explore on Sound Card "a"
  When Child touches the symbol with minor jitter below the swipe threshold or drags mostly vertically
  Then Card Position does not change and normal tap behavior applies (D21)
```

## 4. Switch Collection

```gherkin
@EX-7 @D4 @D12 @D22
Scenario: Direct card selection in the menu stops audio, jumps to the card, and autoplays its phoneme
  Given Child is in explore on "Las vocales" card "a" while "abeja.mp3" is playing and Session is unmuted
  When Family Member performs navigate card directly to "o"
  Then "abeja.mp3" stops immediately (D12, I1)
  And active Sound Card becomes "o" at Card Position 4 of 5 and plays "o.mp3" automatically (D22)

@EX-8 @D1 @D4 @D12 @D22 @I2
Scenario: Switching Collection resets to card 1 and autoplays its isolated phoneme
  Given Child is in explore on "Las vocales" card "o" while audio is playing and Session is unmuted
  When Family Member performs switch collection to "Primeras consonantes"
  Then prior audio stops immediately (D12, I1)
  And active Collection is "Primeras consonantes" at Card Position 1 of 4 ("m")
  And play phoneme starts human-recorded phoneme "m.mp3" ("mmm", not letter name "eme") automatically (D1, D4, D22, I2)
```

## 5. Handle interruptions and audio failures

```gherkin
@EX-9 @D12 @I1
Scenario: Muting stops active playback immediately
  Given Child is in explore on "Las vocales" card "a" ("abeja") while audio is playing
  When Family Member performs toggle mute to mute the Session
  Then any playing audio stops immediately

@EX-9 @D17 @D41
Scenario: Muting suppresses automatic playback on page turns
  Given Child is in explore on "Las vocales" card "a" at Word Position 1 of 10 ("abeja") and Session is muted
  When Child performs navigate card next
  Then active Example Word becomes "avión" at Word Position 2 of 10 and no audio plays automatically

@EX-9 @D17
Scenario: Directly playing a phoneme while muted unmutes and plays it
  Given Child is in explore on "Las vocales" card "a" at Word Position 2 of 10 ("avión") and Session is muted
  When Child directly performs play phoneme
  Then Session automatically unmutes and plays "a.mp3"

@EX-9 @D17
Scenario: Directly playing an Example Word while muted unmutes and plays it
  Given Child is in explore on "Las vocales" card "a" at Word Position 2 of 10 ("avión") and Session is muted
  When Child directly performs play word
  Then Session automatically unmutes and plays "avion.mp3"

@EX-10 @D12 @I1
Scenario: Opening the menu or backgrounding the page immediately stops audio
  Given Child is in explore and "abeja.mp3" is playing
  When the menu opens or Page Visibility becomes hidden
  Then stop audio halts playback immediately and Playback Status becomes idle (D12, I1)

@EX-11 @D16 @D24
Scenario: Browser Audio failure shows a calm non-blocking retry message and recovers cleanly
  Given Child is in explore on Sound Card "a" and Browser Audio fails the next playback
  When Child performs play phoneme
  Then Playback Status becomes unavailable and the Spanish retry message is shown (D16, D24)
  And Sound Card exploration and navigation remain usable (D24)
  When Browser Audio recovers and Child retries play phoneme or navigates to "e"
  Then the retry message clears and playback succeeds (D24)

@EX-12 @D3 @D11 @I3
Scenario: Blocked Local Storage falls back silently to lowercase
  Given Local Storage throws on read and write for key "abecedario-letter-case"
  When Child opens the app and enters explore
  Then Preference letterCase defaults silently to "lower" with no error shown (D3, D11, I3)
```

## 6. Turn pages through Example Words

```gherkin
@EX-13 @D41 @D42 @D43 @D44 @D48
Scenario: Forward page turns step through a Sound Card's Example Words before moving to the next Sound Card
  Given Child is in explore on Sound Card "a" at Word Position 1 of its Example Words and Session is unmuted
  When Child performs navigate card next or swipes horizontally left
  Then if another Example Word remains on "a", Word Position advances on "a", Displayed Word and illustration update, play word plays that Example Word's clip, and play phoneme autoplays "a.mp3" (D41, D42, D43, D44)
  And when advancing past the last Example Word of "a", active Sound Card moves to "e" at Word Position 1 with "e.mp3" autoplaying (D41, D42)
  And a visual-only Word Position dot row reflects the active Example Word alongside the bottom Card Position letter dots (D43)

@EX-14 @D20 @D21 @D41 @D42 @D45 @D48
Scenario: Backward page turns mirror picture-book continuity across Example Word and Collection boundaries
  Given Child is in explore on Collection "Las vocales" and Session is unmuted
  When Child performs navigate card previous or swipes horizontally right from Word Position 1 of "e"
  Then active Sound Card becomes "a" at its last Example Word and "a.mp3" autoplays (D42, D45)
  When Child performs navigate card previous or swipes horizontally right from Word Position 1 of "a"
  Then active Sound Card wraps to "u" at its last Example Word and "u.mp3" autoplays (D20, D42, D45)

@EX-15 @D5 @D37 @D44 @D46 @D47
Scenario: Menu jumps and Collection switches reset Word Position to 1, returning from listen preserves Word Position, and listen uses the primary Example Word
  Given Child is in explore on Sound Card "a" at a non-first Example Word
  When Family Member performs switch activity to "listen" and then switch activity back to "explore"
  Then Sound Card "a" and its active Word Position are preserved (D46)
  And matching a Sound Card in Escuchar y encontrar plays that Sound Card's primary (first) Example Word (D47)
  When Family Member performs navigate card directly to "e" or switch collection to "Primeras consonantes"
  Then Word Position resets to 1 (D46)
```
