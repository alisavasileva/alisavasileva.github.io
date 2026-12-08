import { Component, createSignal, For } from 'solid-js'
import { A } from '@solidjs/router'
import { css } from '@style/css'
import { Eye } from '@/components/new/Eye'
import { GlitchDot } from '@/components/new/GlitchDot'
import { NewNav } from '@/data/newNav'
import { setScribbleAnchor } from '@/components/new/scribbleAnchor'

// Figma frame is 1440px wide; the stage fills the viewport below the fixed
// 42px header, over the background canvas in NewLayout. From md up, overlays
// are laid out in design pixels × var(--u) (set by NewLayout), so they scale
// like the prototype; on narrow, tall screens the artboard pans sideways.
// On phones (below md) the page has its own layout instead: the box on top
// and the dots zigzagging down the screen (NewNav's `mobile` places, in %).
const HEADER = 42
const u = (n: number) => `calc(${n} * var(--u))`

export const NewHomePage: Component = () => (
  <main class={styles.stage}>
    <div class={styles.artboard}>
      {/* The scribbles are drawn by the background canvas, so they warp with
          it; this empty box only tells it where they go. */}
      <div ref={setScribbleAnchor} class={styles.scribbles} aria-hidden />

      <Eye size="var(--eye-size)" class={styles.eyeTop} />
      <Eye size="var(--eye-size)" class={styles.eyeBottom} />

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
                href={item.href ?? `/${item.slug}`}
                class={styles.dot}
                style={{
                  '--x': u(item.x + 49),
                  '--y': u(item.y - HEADER),
                  '--mobile-x': `${item.mobile.x}%`,
                  '--mobile-y': `${item.mobile.y}%`,
                }}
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
    overflow: 'hidden',
    scrollbarWidth: 'none',
    height: 'calc(100dvh - 42px)',
    md: {
      overflowX: 'auto',
      // Short, wide windows (a phone on its side) scroll down to the dots.
      overflowY: 'auto',
    },
  }),
  artboard: css({
    position: 'relative',
    overflow: 'hidden',
    width: '100%',
    height: '100%',
    md: {
      width: 'calc(1440 * var(--u))',
      // Room for the lowest dot.
      height: 'max(100%, calc(740 * var(--u)))',
    },
  }),
  scribbles: css({
    position: 'absolute',
    // On phones the maze is stretched over the whole page.
    left: '-12%',
    top: '-2%',
    width: '124%',
    height: '104%',
    maxWidth: 'none',
    pointerEvents: 'none',
    md: {
      // Group 710:35887 sits at (-16, 42); the SVG adds 1.5px of stroke
      // overflow.
      left: 'calc(-17.5 * var(--u))',
      top: 'calc(-1.5 * var(--u))',
      width: 'calc(1474.69 * var(--u))',
      height: 'calc(1926.57 * var(--u))',
    },
  }),
  eyeTop: css({
    position: 'absolute!',
    '--eye-size': '64px',
    left: '64%',
    top: '19%',
    md: {
      '--eye-size': 'calc(106 * var(--u))',
      left: 'calc(570 * var(--u))',
      top: 'calc(195 * var(--u))',
    },
  }),
  eyeBottom: css({
    position: 'absolute!',
    '--eye-size': '64px',
    left: '64%',
    top: '81%',
    md: {
      '--eye-size': 'calc(106 * var(--u))',
      left: 'calc(928 * var(--u))',
      top: 'calc(582 * var(--u))',
    },
  }),
  box: css({
    position: 'absolute',
    left: '16px',
    right: '16px',
    top: '3%',
    background: 'white',
    display: 'flex',
    alignItems: 'center',
    padding: '14px 18px',
    fontSize: '18px',
    fontWeight: 500,
    lineHeight: 1.3,
    color: 'black',
    md: {
      left: 'calc(471 * var(--u))',
      right: 'auto',
      top: 'calc(420 * var(--u))',
      width: 'calc(492 * var(--u))',
      height: 'calc(121 * var(--u))',
      padding: 'calc(16 * var(--u)) calc(28 * var(--u))',
      fontSize: 'calc(24 * var(--u))',
    },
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
    left: 'var(--mobile-x)',
    top: 'var(--mobile-y)',
    md: { left: 'var(--x)', top: 'var(--y)' },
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
