import { Component, createSignal, For } from 'solid-js'
import { A } from '@solidjs/router'
import { css } from '@style/css'
import { Eye } from '@/components/new/Eye'
import { GlitchDot } from '@/components/new/GlitchDot'
import { NewNav } from '@/data/newNav'
import { setScribbleAnchor } from '@/components/new/scribbleAnchor'

// Figma frame is 1440px wide; the stage fills the viewport below the fixed
// 42px header, over the background canvas in NewLayout. Overlays are laid
// out in design pixels × var(--u) (set by NewLayout), so they scale like the
// prototype; on narrow, tall screens the artboard pans sideways.
const HEADER = 42
const u = (n: number) => `calc(${n} * var(--u))`

export const NewHomePage: Component = () => (
  <main class={styles.stage}>
    <div class={styles.artboard}>
      {/* The scribbles are drawn by the background canvas, so they warp with
          it; this empty box only tells it where they go. */}
      <div ref={setScribbleAnchor} class={styles.scribbles} aria-hidden />

      <Eye size={u(106)} class={styles.eyeTop} />
      <Eye size={u(106)} class={styles.eyeBottom} />

      <div class={styles.box}>
        {/* One element, so the flex box centres the text as a whole. */}
        <p>
          hello, i am <span class={styles.name}>alisa</span> and hopefully you
          will enjoy exploring my maze
        </p>
      </div>

      <nav aria-label="Sections">
        <For each={NewNav}>
          {item => {
            const [hovered, setHovered] = createSignal(false)
            return (
              <A
                href={item.href ?? `/new/${item.slug}`}
                class={styles.dot}
                style={{ left: u(item.x + 49), top: u(item.y - HEADER) }}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                onFocus={() => setHovered(true)}
                onBlur={() => setHovered(false)}
              >
                <span>{item.label}</span>
                <GlitchDot hovered={hovered()} />
              </A>
            )
          }}
        </For>
      </nav>
    </div>
  </main>
)

const styles = {
  stage: css({
    animation: 'newFadeIn 0.6s ease both',
    overflowX: 'auto',
    overflowY: 'hidden',
    scrollbarWidth: 'none',
    height: 'calc(100dvh - 42px)',
  }),
  artboard: css({
    position: 'relative',
    overflow: 'hidden',
    width: 'calc(1440 * var(--u))',
    height: '100%',
  }),
  scribbles: css({
    position: 'absolute',
    // Group 710:35887 sits at (-16, 42); the SVG adds 1.5px of stroke overflow.
    left: 'calc(-17.5 * var(--u))',
    top: 'calc(-1.5 * var(--u))',
    width: 'calc(1474.69 * var(--u))',
    height: 'calc(1926.57 * var(--u))',
    maxWidth: 'none',
    pointerEvents: 'none',
  }),
  eyeTop: css({
    position: 'absolute!',
    left: 'calc(570 * var(--u))',
    top: 'calc(195 * var(--u))',
  }),
  eyeBottom: css({
    position: 'absolute!',
    left: 'calc(928 * var(--u))',
    top: 'calc(582 * var(--u))',
  }),
  box: css({
    position: 'absolute',
    left: 'calc(471 * var(--u))',
    top: 'calc(420 * var(--u))',
    width: 'calc(492 * var(--u))',
    height: 'calc(121 * var(--u))',
    background: 'white',
    display: 'flex',
    alignItems: 'center',
    padding: 'calc(16 * var(--u)) calc(28 * var(--u))',
    fontSize: 'calc(24 * var(--u))',
    fontWeight: 500,
    lineHeight: 1.3,
    color: 'black',
  }),
  name: css({
    // Same handwriting as the name in NewHeader; Figma's "Regular" is wdth 0.
    fontFamily: 'Koza, cursive',
    fontVariationSettings: '"wdth" 0',
    fontSize: '1.4em',
    fontWeight: 400,
    lineHeight: 1,
    color: '#FF0000',
  }),
  dot: css({
    position: 'absolute',
    translate: '-50% 0',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    color: 'white',
    fontSize: '16px',
    fontWeight: 700,
    lineHeight: 'normal',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    textShadow: '3px 3px 0 black',
    _focusVisible: {
      outline: '2px solid white',
      outlineOffset: '4px',
      borderRadius: '4px',
    },
  }),
}
