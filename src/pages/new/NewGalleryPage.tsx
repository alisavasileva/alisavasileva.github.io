import { Component } from 'solid-js'
import { createStore } from 'solid-js/store'
import { css } from '@style/css'
import { BackButton } from '@/components/new/BackButton'
import { PageTitle } from '@/components/new/PageTitle'
import {
  DefaultScatterSettings,
  ScatterGallery,
} from '@/components/new/ScatterGallery'
import { ScatterSliders } from '@/components/new/ScatterSliders'
import { Gallery, galleryItems } from '@/data/newGalleries'

// A page of the new portfolio showing one gallery (see newGalleries.ts) as
// scattered photos, with sliders to rearrange them.
export const NewGalleryPage: Component<{ gallery: Gallery }> = props => {
  const [settings, setSettings] = createStore({ ...DefaultScatterSettings })
  const items = galleryItems(props.gallery)

  return (
    <main class={styles.main}>
      <PageTitle>{props.gallery.title}</PageTitle>
      <ScatterGallery
        items={items}
        settings={settings}
        class={styles.gallery}
      />
      <ScatterSliders
        settings={settings}
        onChange={(key, value) => setSettings(key, value)}
      />
      <BackButton href={props.gallery.back} />
    </main>
  )
}

const styles = {
  main: css({
    animation: 'newFadeIn 0.6s ease both',
    // Photos tilted past the sides are cut off rather than widening the page.
    overflowX: 'clip',
    // Room at the bottom for the sliders and back button, which float.
    paddingBottom: '150px',
    md: { paddingBottom: '96px' },
  }),
  gallery: css({
    marginTop: '8px',
    paddingInline: '26px',
  }),
}
