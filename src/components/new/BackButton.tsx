import { Component } from 'solid-js'
import { A } from '@solidjs/router'
import { css } from '@style/css'

// The way back from a sub page (to /new unless given href): a white box with
// a solid red shadow, fixed to the bottom left of the window. A page can lift
// it, e.g. above a horizontal scrollbar, by setting --back-button-offset on
// an ancestor.
export const BackButton: Component<{ href?: string }> = props => (
  <A href={props.href ?? '/new'} class={styles.back}>
    <img src="/new/back-arrow.svg" alt="" width="34.9535" height="18.3056" />
    back
  </A>
)

const styles = {
  back: css({
    position: 'fixed',
    zIndex: 5,
    left: '26px',
    bottom: 'calc(24px + var(--back-button-offset, 0px))',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 14px',
    background: 'white',
    boxShadow: '4px 4px 0 0px #FF0000',
    fontSize: '16px',
    fontWeight: 500,
    color: 'black',
    transition: 'box-shadow 0.2s ease',
    '& img': { display: 'block', width: '28px', height: 'auto' },
    _focusVisible: { outline: '2px solid #FF0000', outlineOffset: '4px' },
  }),
}
