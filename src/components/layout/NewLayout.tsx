import { Component } from 'solid-js'
import { createStore } from 'solid-js/store'
import { RouteSectionProps, useLocation } from '@solidjs/router'
import { css } from '@style/css'
import '@/styles/new.css'
import { NewHeader } from '@/components/new/NewHeader'
import { BackgroundCanvas } from '@/components/new/BackgroundCanvas'
import { BackgroundSettings } from '@/components/new/backgroundShader'
import { BackgroundDevPanel } from '@/components/new/BackgroundDevPanel'
import { scribbleAnchor } from '@/components/new/scribbleAnchor'

/**
 * Shared shell for the /new redesign: the fixed header and the animated
 * background canvas stay mounted across pages. On the home page the canvas is
 * full colour and follows the mouse; on any sub page it washes out to a pale
 * monochrome and stops reacting to the pointer.
 */
export const NewLayout: Component<RouteSectionProps> = props => {
  const location = useLocation()
  const onHome = () => location.pathname.replace(/\/+$/, '') === '/new'

  const [background, setBackground] = createStore<BackgroundSettings>({
    vibrance: true,
    threshold: true,
    gradientMap: true,
    shift: 8,
    warp: true,
    warpAmount: 1,
    defect: true,
    defectWidth: 160,
    defectLoop: 10,
    defectStrength: 1,
    defectFollow: true,
    washContrast: 1.6,
    washVignette: 1,
    breathe: true,
    breatheAmount: 0.2,
    scribbles: true,
  })

  return (
    <div class={styles.layout}>
      <NewHeader />
      <BackgroundCanvas
        src="/new/background.jpg"
        settings={background}
        washed={!onHome()}
        scribbles={{ src: '/new/scribbles.svg', anchor: scribbleAnchor }}
        class={styles.background}
      />
      <div class={styles.content}>{props.children}</div>
      <BackgroundDevPanel settings={background} setSettings={setBackground} />
    </div>
  )
}

const styles = {
  layout: css({
    // Design px → screen: 1/1440 of the width, floored on narrow, tall
    // screens so the home page's dots stay usable (its artboard then pans).
    '--u': 'max(calc(100vw / 1440), calc((100dvh - 42px) / 1850))',
    minHeight: '100dvh',
    fontFamily: 'Inter, sans-serif',
  }),
  background: css({
    position: 'fixed!',
    top: '42px',
    left: 0,
    width: '100%',
    height: 'calc(100dvh - 42px)!',
    zIndex: 0,
  }),
  content: css({
    position: 'relative',
    zIndex: 1,
  }),
}
