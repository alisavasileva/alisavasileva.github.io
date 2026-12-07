import { Component, createSignal } from 'solid-js'
import { css } from '@style/css'
import { BackButton } from '@/components/new/BackButton'
import { Photos } from '@/data/photography'
import { PhotoViewer } from '@/components/ui/PhotoViewer'

// /new/photography: the old site's photo viewer, filling the space under the
// fixed header. Its light tone frosts the washed-out background canvas
// instead of darkening it. The back button is the standard one, bottom left;
// the photo count sits bottom right.
export const NewPhotographyPage: Component = () => {
  const [index, setIndex] = createSignal(0)

  return (
    <>
      <PhotoViewer tone="light" class={styles.viewer} onChange={setIndex}>
        <span class={styles.count}>
          {index() + 1} / {Photos.length}
        </span>
      </PhotoViewer>
      <BackButton />
    </>
  )
}

const styles = {
  viewer: css({
    animation: 'newFadeIn 0.6s ease both',
    width: '100%',
    height: 'calc(100dvh - 42px)',
    overflow: 'hidden',
  }),
  count: css({
    position: 'absolute',
    zIndex: 4,
    right: '26px',
    bottom: '24px',
    padding: '6px 12px',
    borderRadius: '6px',
    background: 'rgba(255, 255, 255, 0.85)',
    fontSize: '14px',
    fontVariantNumeric: 'tabular-nums',
  }),
}
