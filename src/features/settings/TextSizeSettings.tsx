import {useEffect, useState} from 'react'
import {Type} from 'lucide-react'
import {RangeControl} from '../../shared/RangeControl'
import {useTextScaleStore} from '../../services/textScale'
import {
  TEXT_SCALE_MIN,
  TEXT_SCALE_SLIDER_MAX,
  textScaleFromInput,
  textScaleHint,
  textScaleLabel,
  textScaleShowsInput,
  textScaleSliderValue,
} from '../../domain/textScale'
import './text-size-settings.css'

/**
 * Slider + numeric input, shared by the standard settings card and the car
 * edition's setting row. The input appears at 150% and stays visible while it
 * is being edited, so lowering the value does not make it vanish mid-edit.
 */
export function TextSizeControl() {
  const scale = useTextScaleStore((state) => state.scale)
  const setScale = useTextScaleStore((state) => state.setScale)
  const [draft, setDraft] = useState(String(scale))
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    if (!editing) setDraft(String(scale))
  }, [scale, editing])
  const commit = () => {
    const next = textScaleFromInput(draft)
    if (next === undefined) setDraft(String(scale))
    else setScale(next)
    setEditing(false)
  }
  const hint = textScaleHint(scale)
  return (
    <div className="text-size-control">
      <div className="text-size-slider">
        <RangeControl
          aria-label="文字大小"
          aria-valuetext={textScaleLabel(scale)}
          min={TEXT_SCALE_MIN}
          max={TEXT_SCALE_SLIDER_MAX}
          step={1}
          value={textScaleSliderValue(scale)}
          onChange={(event) => setScale(Number(event.target.value))}
        />
        {(textScaleShowsInput(scale) || editing) && (
          <input
            className="text-size-number"
            type="number"
            inputMode="numeric"
            min={TEXT_SCALE_MIN}
            step={1}
            aria-label="文字大小百分比"
            value={draft}
            onFocus={() => setEditing(true)}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
            }}
          />
        )}
      </div>
      <div className="text-size-endpoints" aria-hidden="true">
        <span>50%</span>
        <span>150%</span>
      </div>
      {hint && <small className="text-size-hint">{hint}</small>}
    </div>
  )
}

/** Appearance card; the effect is immediate, like the theme buttons. */
export function TextSizeSettings() {
  const scale = useTextScaleStore((state) => state.scale)
  return (
    <section className="settings-card text-size-setting" aria-labelledby="settings-text-size">
      <div className="settings-icon">
        <Type />
      </div>
      <div>
        <strong id="settings-text-size">文字大小</strong>
        <small>调整界面文字；歌词、弹幕和视频字幕保持各自的字号</small>
      </div>
      <span className="text-size-value" aria-hidden="true">
        {textScaleLabel(scale)}
      </span>
      <TextSizeControl />
    </section>
  )
}
