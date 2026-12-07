import { Component } from 'solid-js'
import { RouteSectionProps, useNavigate } from '@solidjs/router'
import { css } from '@style/css'
import { PageNavigation } from '@/components/ui/PageNavigation'
import { PhotoViewer } from '@/components/ui/PhotoViewer'

export const PhotographyPage: Component<RouteSectionProps> = () => {
  let headerRef = undefined as HTMLElement | undefined
  const navigate = useNavigate()

  return (
    <div class={styles.page}>
      <div class={styles.header}>
        <PageNavigation
          back={() => navigate('/old/life')}
          next={() => navigate('/old/dog')}
          backText="Back"
          nextText="Dog"
          ref={headerRef}
          width="full"
          title="PHOTOGRAPHY"
        />
      </div>
      <PhotoViewer tone="dark" class={styles.viewer} />
    </div>
  )
}

const styles = {
  page: css({
    height: '100dvh',
    width: '100vw',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  }),
  header: css({
    background: 'mist',
    top: 0,
    left: 0,
    right: 0,
    py: 'spacing-8',
    backdropFilter: 'blur(5px)',
  }),
  viewer: css({
    width: '100vw',
    flexGrow: 1,
  }),
}
