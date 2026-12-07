import { Component, For } from 'solid-js'
import { css } from '@style/css'
import { ScatterSettings } from './ScatterGallery'

interface ScatterSlidersProps {
  settings: ScatterSettings
  onChange: (key: keyof ScatterSettings, value: number) => void
}

const SLIDERS: {
  key: keyof ScatterSettings
  label: string
  min: number
  max: number
  step: number
}[] = [
  { key: 'spacing', label: 'spacing', min: -80, max: 140, step: 1 },
  { key: 'size', label: 'size', min: 110, max: 460, step: 1 },
  { key: 'density', label: 'density', min: 0.3, max: 1, step: 0.01 },
]

// The controls under a ScatterGallery, fixed to the bottom of the window in
// the same white box with a red shadow as the back button.
export const ScatterSliders: Component<ScatterSlidersProps> = props => (
  <div class={styles.panel} role="group" aria-label="Arrange the photos">
    <For each={SLIDERS}>
      {slider => (
        <label class={styles.slider}>
          <span>{slider.label}</span>
          <input
            type="range"
            min={slider.min}
            max={slider.max}
            step={slider.step}
            value={props.settings[slider.key]}
            onInput={event =>
              props.onChange(slider.key, event.currentTarget.valueAsNumber)
            }
            class={styles.range}
          />
        </label>
      )}
    </For>
  </div>
)

const styles = {
  panel: css({
    position: 'fixed',
    zIndex: 5,
    // Above the back button on narrow screens, beside it from md up.
    left: '26px',
    right: '26px',
    bottom: '84px',
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: '8px 24px',
    padding: '10px 18px',
    background: 'white',
    boxShadow: '4px 4px 0 0px #FF0000',
    fontSize: '14px',
    fontWeight: 500,
    md: {
      left: '50%',
      right: 'auto',
      bottom: '24px',
      translate: '-50% 0',
    },
  }),
  slider: css({
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    cursor: 'pointer',
  }),
  range: css({
    width: '120px',
    accentColor: '#FF0000',
    cursor: 'pointer',
  }),
}
