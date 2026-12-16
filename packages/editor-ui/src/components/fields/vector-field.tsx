import {
  structToVector,
  vectorToStruct,
} from '../../clipboard/vector-struct.ts'
import { usePropertyClipboard } from '../../hooks/use-property-clipboard.ts'
import type { Axis, Vector3 } from '../../types.ts'
import { cns } from '../../utils/classnames.ts'
import { decimalsOf } from '../../utils/numbers.ts'
import {
  sameVector,
  scaledUniformly,
  withAxisValue,
} from '../../utils/vectors.ts'
import { ResetSlot } from './reset-slot.tsx'
import { ScrubNumberField } from '../controls/scrub-number-field.tsx'
import { PadlockIcon } from './padlock-icon.tsx'

const AXES: Axis[] = ['x', 'y', 'z']

export type UniformLock = {
  locked: boolean
  onToggle: () => void
}

type VectorFieldProps = {
  label: string
  value: Vector3
  defaultValue: Vector3
  dragStepPerPixel: number
  unitSuffix?: string
  uniformLock?: UniformLock
  onChange: (value: Vector3) => void
}

export function VectorField({
  label,
  value,
  defaultValue,
  dragStepPerPixel,
  unitSuffix,
  uniformLock,
  onChange,
}: VectorFieldProps) {
  const decimals = decimalsOf(dragStepPerPixel)
  const scalesUniformly = uniformLock?.locked ?? false

  const changeAxis = (axisIndex: number, axisValue: number) =>
    onChange(
      scalesUniformly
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
    <div
      className="
        my-4 grid grid-cols-[78px_1fr_18px] items-center gap-6 rounded-sm
        transition-colors duration-150
        hover:bg-white/4
      "
      {...clipboard}
    >
      <span className="flex items-center justify-between text-muted">
        {label}
        {uniformLock && <UniformLockButton {...uniformLock} />}
      </span>
      <span className="grid grid-cols-3 gap-4">
        {AXES.map((axis, axisIndex) => (
          <ScrubNumberField
            key={axis}
            axis={axis}
            label={`${label} ${axis.toUpperCase()}`}
            value={value[axisIndex]!}
            dragStepPerPixel={dragStepPerPixel}
            unitSuffix={unitSuffix}
            onChange={(axisValue) => changeAxis(axisIndex, axisValue)}
          />
        ))}
      </span>
      <ResetSlot
        onReset={
          sameVector(value, defaultValue)
            ? undefined
            : () => onChange(defaultValue)
        }
      />
    </div>
  )
}

function UniformLockButton({ locked, onToggle }: UniformLock) {
  return (
    <button
      className={cns(
        'border-0 bg-transparent px-3 py-0 leading-0 text-muted',
        locked && 'text-accent',
      )}
      title={locked ? 'Unlock proportional scale' : 'Lock proportional scale'}
      onClick={onToggle}
    >
      <PadlockIcon locked={locked} />
    </button>
  )
}
