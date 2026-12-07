import { JSX, ParentComponent } from 'solid-js'
import { css } from '@style/css'

// The title at the top left of a /new sub page, under the header.
// Pair with <BackButton /> for the way back to /new.
export const PageTitle: ParentComponent = props => (
  <h1 class={styles.title}>{props.children as JSX.Element}</h1>
)

const styles = {
  title: css({
    padding: '32px 26px 0',
    fontSize: '32px',
    fontWeight: 700,
  }),
}
