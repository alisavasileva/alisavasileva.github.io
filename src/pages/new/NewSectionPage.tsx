import { Component } from 'solid-js'
import { RouteSectionProps } from '@solidjs/router'
import { css } from '@style/css'
import { BackButton } from '@/components/new/BackButton'
import { PageTitle } from '@/components/new/PageTitle'
import { NewNav } from '@/data/newNav'

// Placeholder for the pages the red dots lead to, until they are designed.
// Rendered inside NewLayout, over the washed-out background canvas.
export const NewSectionPage: Component<RouteSectionProps> = props => {
  const item = () => NewNav.find(n => n.slug === props.params.section)

  return (
    <main class={styles.main}>
      <PageTitle>{item()?.label ?? props.params.section}</PageTitle>
      <p class={styles.text}>Coming soon.</p>
      <BackButton />
    </main>
  )
}

const styles = {
  main: css({
    animation: 'newFadeIn 0.6s ease both',
  }),
  text: css({
    padding: '16px 26px 0',
  }),
}
