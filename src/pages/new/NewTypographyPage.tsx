import { Component, createSignal, For } from 'solid-js'
import { css } from '@style/css'
import { BackButton } from '@/components/new/BackButton'

// /typography: typefaces Alisa has designed. For now that's Koza, one she
// made for fun: a specimen with a type tester, its characters and a download, then a note
// that more are on the way.

const KOZA_URL = '/fonts/KozaVF.ttf'

// Every character Koza draws. The font maps capitals (A, А–Ц) but they have
// no outlines yet, save Cyrillic А, so it's lower case only here.
const GLYPHS = [
  'abcdefghijklmnopqrstuvwxyz',
  'абвгдеёжзийклмнопрстуфхцчшщъыьюяє',
  '0123456789',
  '!"(),.?`',
]

// Koza's one axis. Figma's named styles sit at 0 and 50.
const STYLES = [
  { name: 'regular', width: 0 },
  { name: 'middle', width: 50 },
  { name: 'wide', width: 100 },
]

const WATERFALL = [
  { size: 96, text: 'hello, i am alisa' },
  { size: 64, text: 'привет, меня зовут алиса' },
  { size: 40, text: 'the quick brown fox jumps over the lazy dog' },
  { size: 24, text: 'and hopefully you will enjoy exploring my maze' },
]

const koza = (width: number) => ({
  'font-variation-settings': `"wdth" ${width}`,
})

export const NewTypographyPage: Component = () => {
  // Phones start smaller, so the sample fits on a line or two.
  const [size, setSize] = createSignal(
    window.matchMedia('(min-width: 768px)').matches ? 64 : 40,
  )
  const [width, setWidth] = createSignal(0)

  return (
    <main class={styles.main}>
      <h1 class={styles.title}>typography</h1>

      <section class={styles.card} aria-labelledby="koza">
        <header class={styles.cardHeader}>
          <div>
            <h2 id="koza" class={styles.fontName}>
              koza
            </h2>
            <p class={styles.meta}>
              a font i designed for fun · variable width 0–100 · latin &amp;
              cyrillic
            </p>
          </div>
          <a href={KOZA_URL} download="Koza.ttf" class={styles.download}>
            download koza
            <span class={styles.fileInfo}>.ttf · 10 KB</span>
          </a>
        </header>

        <div class={styles.controls}>
          <div class={styles.presets} role="group" aria-label="Style">
            <For each={STYLES}>
              {s => (
                <button
                  type="button"
                  class={styles.preset}
                  aria-pressed={width() === s.width}
                  onClick={() => setWidth(s.width)}
                >
                  {s.name}
                </button>
              )}
            </For>
          </div>
          <label class={styles.slider}>
            <span class={styles.sliderHead}>
              width <output>{width()}</output>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={width()}
              onInput={e => setWidth(e.currentTarget.valueAsNumber)}
            />
          </label>
          <label class={styles.slider}>
            <span class={styles.sliderHead}>
              size <output>{size()}px</output>
            </span>
            <input
              type="range"
              min="16"
              max="160"
              value={size()}
              onInput={e => setSize(e.currentTarget.valueAsNumber)}
            />
          </label>
        </div>

        {/* Uncontrolled, so typing keeps the caret where it is. */}
        <div
          class={styles.tester}
          contentEditable
          spellcheck={false}
          role="textbox"
          aria-multiline="true"
          aria-label="Type to try Koza"
          style={{ 'font-size': `${size()}px`, ...koza(width()) }}
        >
          type here to try koza
        </div>

        <h3 class={styles.subheading}>characters</h3>
        <div class={styles.glyphs} style={koza(width())}>
          <For each={GLYPHS}>
            {row => (
              <For each={[...row]}>
                {char => <span class={styles.glyph}>{char}</span>}
              </For>
            )}
          </For>
        </div>

        <h3 class={styles.subheading}>sizes</h3>
        <div class={styles.waterfall} style={koza(width())}>
          <For each={WATERFALL}>
            {line => (
              <p class={styles.waterfallLine}>
                <span class={styles.waterfallSize}>{line.size}</span>
                {/* Smaller on phones, so a line wraps once at most. */}
                <span
                  style={{
                    'font-size': `min(${line.size}px, ${line.size / 5}vw)`,
                  }}
                >
                  {line.text}
                </span>
              </p>
            )}
          </For>
        </div>
      </section>

      <section class={styles.soon} aria-label="More fonts">
        <p class={styles.soonText}>more fonts coming soon</p>
        <p class={styles.soonNote}>i’m drawing them now</p>
      </section>

      <BackButton />
    </main>
  )
}

const red = '#FF0000'

const styles = {
  main: css({
    animation: 'newFadeIn 0.6s ease both',
    // Clear of the fixed back button at the bottom.
    padding: '0 16px 110px',
    md: { padding: '0 26px 110px' },
    display: 'flex',
    flexDirection: 'column',
    gap: '32px',
    maxWidth: '1200px',
  }),
  // As on art and craft and mentoring.
  title: css({
    marginTop: '12px',
    fontFamily: 'Koza, cursive',
    fontVariationSettings: '"wdth" 0',
    fontWeight: 400,
    lineHeight: 'normal',
    color: red,
    fontSize: 'min(36px, 8.4vw)',
    lg: { fontSize: '66.909px', marginTop: '19px' },
  }),
  card: css({
    background: 'white',
    boxShadow: `8px 8px 0 0 ${red}`,
    padding: '16px',
    md: { padding: '28px' },
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  }),
  cardHeader: css({
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: '20px',
  }),
  fontName: css({
    fontFamily: 'Koza, cursive',
    fontVariationSettings: '"wdth" 0',
    fontWeight: 400,
    fontSize: '56px',
    lineHeight: 1,
    color: red,
    md: { fontSize: '96px' },
  }),
  meta: css({
    marginTop: '6px',
    fontSize: '14px',
    fontWeight: 500,
  }),
  download: css({
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: '10px',
    padding: '10px 16px',
    background: red,
    color: 'white',
    fontSize: '16px',
    fontWeight: 700,
    boxShadow: '4px 4px 0 0 black',
    transition: 'transform 0.1s, box-shadow 0.1s',
    _hover: {
      transform: 'translate(-2px, -2px)',
      boxShadow: '6px 6px 0 0 black',
    },
    _active: { transform: 'translate(4px, 4px)', boxShadow: '0 0 0 0 black' },
    _focusVisible: { outline: '2px solid black', outlineOffset: '4px' },
  }),
  fileInfo: css({
    fontSize: '14px',
    fontWeight: 500,
    opacity: 0.8,
  }),
  // A compact toolbar: on phones the styles on top and the two sliders side
  // by side under them; from md up, all on one line.
  controls: css({
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    alignItems: 'end',
    gap: '10px 16px',
    paddingBlock: '10px',
    borderBlock: '1px solid black',
    md: {
      display: 'flex',
      gap: '24px',
    },
  }),
  presets: css({
    gridColumn: '1 / -1',
    display: 'flex',
    gap: '6px',
  }),
  preset: css({
    flex: 1,
    padding: '4px 10px',
    border: '1px solid black',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    background: 'white',
    md: { flex: 'none' },
    '&[aria-pressed=true]': { background: 'black', color: 'white' },
    _focusVisible: { outline: `2px solid ${red}`, outlineOffset: '2px' },
  }),
  slider: css({
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
    '& input': {
      width: '100%',
      margin: 0,
      accentColor: red,
      md: { width: '140px' },
    },
  }),
  sliderHead: css({
    display: 'flex',
    justifyContent: 'space-between',
    gap: '8px',
    fontSize: '12px',
    fontWeight: 500,
    '& output': { color: '#888', fontVariantNumeric: 'tabular-nums' },
  }),
  tester: css({
    fontFamily: 'Koza, cursive',
    fontWeight: 400,
    lineHeight: 1.1,
    minHeight: '1.2em',
    overflowWrap: 'anywhere',
    outline: 'none',
    cursor: 'text',
    _focusVisible: { boxShadow: `inset 0 -2px 0 ${red}` },
  }),
  subheading: css({
    fontSize: '14px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  }),
  glyphs: css({
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(40px, 1fr))',
    md: { gridTemplateColumns: 'repeat(auto-fill, minmax(56px, 1fr))' },
    borderTop: '1px solid black',
    borderLeft: '1px solid black',
  }),
  glyph: css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    aspectRatio: '1',
    borderRight: '1px solid black',
    borderBottom: '1px solid black',
    fontFamily: 'Koza, cursive',
    fontSize: '24px',
    md: { fontSize: '32px' },
    lineHeight: 1,
    transition: 'background 0.1s, color 0.1s',
    _hover: { background: red, color: 'white' },
  }),
  waterfall: css({
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  }),
  waterfallLine: css({
    display: 'flex',
    alignItems: 'baseline',
    gap: '16px',
    fontFamily: 'Koza, cursive',
    lineHeight: 1.1,
    overflowWrap: 'anywhere',
  }),
  waterfallSize: css({
    flex: 'none',
    width: '28px',
    fontFamily: 'Inter, sans-serif',
    fontSize: '12px',
    fontWeight: 500,
    color: '#888',
  }),
  soon: css({
    border: '2px dashed black',
    background: 'rgba(255, 255, 255, 0.7)',
    padding: '40px 20px',
    textAlign: 'center',
  }),
  soonText: css({
    fontFamily: 'Koza, cursive',
    fontVariationSettings: '"wdth" 50',
    fontSize: '48px',
    lineHeight: 1.1,
    color: red,
    md: { fontSize: '72px' },
  }),
  soonNote: css({
    marginTop: '8px',
    fontSize: '16px',
    fontWeight: 500,
  }),
}
