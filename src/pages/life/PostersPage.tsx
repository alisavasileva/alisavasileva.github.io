import { Component } from 'solid-js'
import { RouteSectionProps, useNavigate } from '@solidjs/router'
import { css } from '@style/css'
import { PageNavigation } from '@/components/ui/PageNavigation'
import { PosterWall } from '@/components/ui/PosterWall'

export const PostersPage: Component<RouteSectionProps> = () => {
  let headerRef: HTMLElement | undefined = undefined as HTMLElement | undefined
  const navigate = useNavigate()

  return (
    <>
      <div class={styles.header}>
        <PageNavigation
          back={() => navigate('/old/life')}
          next={() => navigate('/old/photography')}
          backText="Back"
          nextText="Photography"
          ref={headerRef}
          width="full"
          title="POSTERS"
        />
      </div>
      <PosterWall
        tabsTop="40px"
        scrollOffset={() =>
          headerRef ? headerRef.getBoundingClientRect().height : 0
        }
      />
    </>
  )
}

const styles = {
  header: css({
    position: 'sticky',
    zIndex: 10,
    background: 'mist',
    top: 0,
    left: 0,
    right: 0,
    py: 'spacing-8',
    backdropFilter: 'blur(5px)',
  }),
}
