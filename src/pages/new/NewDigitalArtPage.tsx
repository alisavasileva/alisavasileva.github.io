import { Component } from 'solid-js'
import { css } from '@style/css'
import { BackButton } from '@/components/new/BackButton'
import { PosterWall } from '@/components/ui/PosterWall'

// Height of NewHeader, which stays fixed over the page.
const HEADER = 42

// /new/digital-art: the old site's poster wall, with its colour tabs pinned
// just under the fixed header and the posters scrolling over the washed-out
// background canvas.
export const NewDigitalArtPage: Component = () => (
  <main class={styles.main}>
    <div class={styles.heading}>
      <h1 class={styles.title}>digital art</h1>
    </div>
    <PosterWall
      tabsTop={`${HEADER}px`}
      scrollOffset={() => HEADER + 8}
      activeOffset={HEADER + 50}
      class={styles.wall}
    />
    <BackButton />
  </main>
)

const styles = {
  main: css({
    animation: 'newFadeIn 0.6s ease both',
    // Room at the bottom for the back button, which floats over the page.
    paddingBottom: '104px',
  }),
  heading: css({
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: '16px',
    pl: 'calc(50px + var(--spacing-spacing-16) * 2)',
    pr: '26px',
    pt: 'spacing-16',
    pb: '24px',
  }),
  title: css({
    fontSize: '32px',
    fontWeight: 700,
  }),
  wall: css({
    pr: 'spacing-8',
  }),
}
