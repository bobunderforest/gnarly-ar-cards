import type { TransformFieldSpec } from '../../../../shared/card/components'
import type { Vector3Tuple } from '../../../../shared/card/schema'
import { decimalsOf, roundTo, ScrubNumberField } from './scrub-number-field'
import {
  structToVector,
  usePropertyClipboard,
  vectorToStruct,
} from './property-clipboard'

const AXES = ['x', 'y', 'z'] as const

const sameVector = (a: Vector3Tuple, b: Vector3Tuple) =>
  a.every((value, index) => value === b[index])

const withAxisValue = (
  vector: Vector3Tuple,
  axisIndex: number,
  axisValue: number,
): Vector3Tuple =>
  vector.map((value, index) =>
    index === axisIndex ? axisValue : value,
  ) as Vector3Tuple

const scaledUniformly = (
  vector: Vector3Tuple,
  axisIndex: number,
  axisValue: number,
  decimals: number,
): Vector3Tuple => {
  const previous = vector[axisIndex]!
  if (previous === 0) return [axisValue, axisValue, axisValue]
  const ratio = axisValue / previous
  return vector.map((value, index) =>
    index === axisIndex ? axisValue : roundTo(value * ratio, decimals),
  ) as Vector3Tuple
}

type TransformRowProps = {
  field: TransformFieldSpec
  value: Vector3Tuple
  defaultValue: Vector3Tuple
  uniformLocked: boolean
  onToggleUniformLock: () => void
  onChange: (value: Vector3Tuple) => void
}

export function TransformRow({
  field,
  value,
  defaultValue,
  uniformLocked,
  onToggleUniformLock,
  onChange,
}: TransformRowProps) {
  const decimals = decimalsOf(field.dragStepPerPixel)
  const isUniform = field.supportsUniformLock && uniformLocked

  const changeAxis = (axisIndex: number, axisValue: number) =>
    onChange(
      isUniform
        ? scaledUniformly(value, axisIndex, axisValue, decimals)
        : withAxisValue(value, axisIndex, axisValue),
    )

  const clipboard = usePropertyClipboard({
    copy: () => vectorToStruct(value),
    paste: (pasted) => {
      const vector = structToVector(pasted)
      if (vector) onChange(vector)
      return vector !== null
    },
  })

  return (
    <div className="transform-row" {...clipboard}>
      <span className="transform-label">
        {field.label}
        {field.supportsUniformLock && (
          <button
            className={`lock-button ${uniformLocked ? 'locked' : ''}`}
            title={
              uniformLocked
                ? 'Unlock proportional scale'
                : 'Lock proportional scale'
            }
            onClick={onToggleUniformLock}
          >
            <PadlockIcon locked={uniformLocked} />
          </button>
        )}
      </span>
      <span className="transform-axes">
        {AXES.map((axis, axisIndex) => (
          <ScrubNumberField
            key={axis}
            accentClassName={`axis-${axis}`}
            label={`${field.label} ${axis.toUpperCase()}`}
            value={value[axisIndex]!}
            dragStepPerPixel={field.dragStepPerPixel}
            unitSuffix={field.unitSuffix}
            onChange={(axisValue) => changeAxis(axisIndex, axisValue)}
          />
        ))}
      </span>
      <span className="reset-slot">
        {!sameVector(value, defaultValue) && (
          <button
            className="reset-button"
            title="Reset to default"
            onClick={() => onChange(defaultValue)}
          >
            ↺
          </button>
        )}
      </span>
    </div>
  )
}

function PadlockIcon({ locked }: { locked: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d={
          locked
            ? 'M3.5 5.5V4a2.5 2.5 0 0 1 5 0v1.5'
            : 'M3.5 5.5V4a2.5 2.5 0 0 1 5 0'
        }
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <rect x="2" y="5.5" width="8" height="5.5" rx="1" fill="currentColor" />
    </svg>
  )
}
