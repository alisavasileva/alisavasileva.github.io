import { Component, createMemo, createSignal, For, onCleanup } from 'solid-js'
import { css, cva, cx } from '@style/css'
import { Posters } from '@/data/posters'
import { ScrollTarget } from '@/components/ui/ScrollTarget'
import { activeTarget } from '@/utils'

// Poster wall shared by the posters pages: a grid of every poster, grouped by
// colour, with a fixed column of colour tabs on the left. Clicking a tab
// scrolls to that group; the tab of the group in view is highlighted.

interface PosterWallProps {
  /** How far below the top of the window the tab column sits. */
  tabsTop: string
  /** Space at the top to keep clear when scrolling to a group (px). */
  scrollOffset: () => number
  /** How far down the window a group counts as the current one (px). */
  activeOffset?: number
  class?: string
}

export const PosterWall: Component<PosterWallProps> = props => {
  const [scrollY, setScrollY] = createSignal<number>(window.scrollY)
  const activeTab = createMemo(() =>
    activeTarget(
      Posters.map(group => group.name),
      undefined,
      scrollY,
      props.activeOffset ?? 50,
    ),
  )
  const onScroll = () => setScrollY(Math.round(window.scrollY))
  window.addEventListener('scroll', onScroll)

  onCleanup(() => {
    window.removeEventListener('scroll', onScroll)
  })

  const handleTabChange = (tab: string) => {
    const targetElement = document.getElementById(tab)
    if (targetElement == null) return
    window.scrollTo({
      top:
        targetElement.getBoundingClientRect().top +
        window.scrollY -
        props.scrollOffset(),
      behavior: 'smooth',
    })
  }

  return (
    <div class={cx(styles.posters, props.class)}>
      <div class={styles.tabs} style={{ top: props.tabsTop }}>
        <For each={Posters}>
          {posterGroup => (
            <div
              class={styles.tab({ active: activeTab() === posterGroup.name })}
              style={{ background: posterGroup.color }}
              onClick={() => handleTabChange(posterGroup.name)}
            >
              <div />
            </div>
          )}
        </For>
      </div>
      <div class={styles.grid}>
        <For each={Posters}>
          {posterGroup => (
            <>
              <For each={posterGroup.posters}>
                {(poster, i) => (
                  <div>
                    {i() === 0 && (
                      <ScrollTarget
                        id={posterGroup.name}
                        headerRef={undefined}
                      />
                    )}
                    <img src={`/posters/${poster}`} class={styles.poster} />
                  </div>
                )}
              </For>
            </>
          )}
        </For>
      </div>
    </div>
  )
}

const styles = {
  posters: css({
    pl: 'calc(50px + var(--spacing-spacing-16) * 2)',
  }),
  tabs: css({
    left: 0,
    position: 'fixed',
    display: 'flex',
    flexDirection: 'column',
    gap: 'spacing-8',
    width: 'max-content',
    p: 'spacing-16',
  }),
  grid: css({
    display: 'grid',
    gridTemplateColumns: 'repeat(1, 1fr)',
    flexGrow: 1,
    gap: 'spacing-8',

    sm: { gridTemplateColumns: 'repeat(2, 1fr)' },
    md: { gridTemplateColumns: 'repeat(3, 1fr)' },
    lg: { gridTemplateColumns: 'repeat(4, 1fr)' },
  }),
  poster: css({
    width: '100%',
  }),
  tab: cva({
    base: {
      position: 'relative',
      width: '50px',
      height: '50px',
      borderRadius: '25px',
      boxShadow: '0 2px 6px 2px #00000026, 0px 1px 2px 0px #0000004D',
      cursor: 'pointer',

      '& > div': {
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width: '0',
        aspectRatio: '1',
        background: 'white',
        borderRadius: '50%',
        transition: 'all 0.2s ease-in-out',
      },

      _hover: {
        '& > div': {
          width: '5px',
        },
      },
    },
    variants: {
      active: {
        true: {
          '& > div': {
            width: '20px',
          },
          _hover: {
            '& > div': {
              width: '20px',
            },
          },
        },
      },
    },
  }),
}
