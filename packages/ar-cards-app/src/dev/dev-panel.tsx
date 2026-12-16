import { changeDevSetting, useDevSettings } from './dev-settings.ts'

type ToggleProps = {
  label: string
  isOn: boolean
  onToggle: () => void
}

function Toggle({ label, isOn, onToggle }: ToggleProps) {
  return (
    <button
      type="button"
      className={isOn ? 'dev-toggle on' : 'dev-toggle'}
      onClick={onToggle}
    >
      {label}: {isOn ? 'on' : 'off'}
    </button>
  )
}

export function DevPanel() {
  const { worldTracking, debugOverlay } = useDevSettings()

  return (
    <div className="dev-panel">
      <Toggle
        label="SLAM"
        isOn={worldTracking}
        onToggle={() => changeDevSetting('worldTracking', !worldTracking)}
      />
      <Toggle
        label="Debug"
        isOn={debugOverlay}
        onToggle={() => changeDevSetting('debugOverlay', !debugOverlay)}
      />
    </div>
  )
}
