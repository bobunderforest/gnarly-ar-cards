import type { ReactNode } from 'react'
import type { AnyFieldSpec } from '../../../../shared/card/components'
import { CARD_CENTER_TARGET } from '../../../../shared/card/schema'
import { AssetSlot } from './asset-slot'
import { useEditorState } from './editor-store'
import {
  Checkbox,
  ColorInput,
  FieldRow,
  NumberSlider,
  Select,
} from './field-inputs'
import {
  fieldsFromStruct,
  fieldsToStruct,
  fieldValueFrom,
  usePropertyClipboard,
  type PropertyValue,
} from './property-clipboard'

type FieldValues = Record<string, unknown>

type PropertyFieldsProps = {
  fields: AnyFieldSpec[]
  values: FieldValues
  defaults: FieldValues
  ownerId?: string
  onChange: (key: string, value: unknown) => void
}

export function PropertyFields({
  fields,
  values,
  defaults,
  ownerId,
  onChange,
}: PropertyFieldsProps) {
  return fields.map((field) => (
    <PropertyFieldRow
      key={field.key}
      field={field}
      value={values[field.key]}
      defaultValue={defaults[field.key]}
      ownerId={ownerId}
      onChange={(value) => onChange(field.key, value)}
    />
  ))
}

type PropertyFieldRowProps = {
  field: AnyFieldSpec
  value: unknown
  defaultValue: unknown
  ownerId?: string
  onChange: (value: unknown) => void
}

const useKnownReferences = (field: AnyFieldSpec, ownerId?: string) => {
  const objects = useEditorState((state) => state.card.objects)
  const assets = useEditorState((state) => state.assets)
  if (field.kind === 'asset')
    return new Set(assets[field.assetKind].map((asset) => asset.file))
  if (field.kind === 'objectRef')
    return new Set([
      ...(field.includeCardCenter ? [CARD_CENTER_TARGET] : []),
      ...objects
        .filter((other) => other.id !== ownerId)
        .map((other) => other.id),
    ])
  return null
}

const isKnownReference = (value: unknown, known: Set<string> | null) =>
  known === null || value === null || known.has(value as string)

export function PropertyFieldRow({
  field,
  value,
  defaultValue,
  ownerId,
  onChange,
}: PropertyFieldRowProps) {
  const knownReferences = useKnownReferences(field, ownerId)
  const clipboard = usePropertyClipboard({
    copy: () => value as PropertyValue,
    paste: (pasted) => {
      const result = fieldValueFrom(field, pasted)
      const accepted =
        result.accepted && isKnownReference(result.value, knownReferences)
      if (accepted) onChange(result.value)
      return accepted
    },
  })

  return (
    <FieldRow
      label={field.label}
      rowProps={clipboard}
      onReset={
        value === defaultValue ? undefined : () => onChange(defaultValue)
      }
    >
      <FieldInput
        field={field}
        value={value}
        ownerId={ownerId}
        onChange={onChange}
      />
    </FieldRow>
  )
}

type ClipboardFieldRowProps = {
  label: string
  children: ReactNode
  copy: () => PropertyValue
  paste?: (value: PropertyValue) => boolean
  pasteText?: (text: string) => boolean
}

export function ClipboardFieldRow({
  label,
  children,
  copy,
  paste,
  pasteText,
}: ClipboardFieldRowProps) {
  const clipboard = usePropertyClipboard({ copy, paste, pasteText })
  return (
    <FieldRow label={label} rowProps={clipboard}>
      {children}
    </FieldRow>
  )
}

type SectionHeaderProps = {
  title: string
  fields: AnyFieldSpec[]
  values: FieldValues
  onPaste: (patch: FieldValues) => void
  actions?: ReactNode
}

export function PropertySectionHeader({
  title,
  fields,
  values,
  onPaste,
  actions,
}: SectionHeaderProps) {
  const clipboard = usePropertyClipboard({
    copy: () => fieldsToStruct(fields, values),
    paste: (pasted) => {
      const patch = fieldsFromStruct(fields, pasted)
      if (patch) onPaste(patch)
      return patch !== null
    },
  })
  return (
    <h3 className="component-header" {...clipboard}>
      {title}
      {actions}
    </h3>
  )
}

type FieldInputProps = {
  field: AnyFieldSpec
  value: unknown
  ownerId?: string
  onChange: (value: unknown) => void
}

function FieldInput({ field, value, ownerId, onChange }: FieldInputProps) {
  switch (field.kind) {
    case 'number':
      return (
        <NumberSlider
          label={field.label}
          min={field.min}
          max={field.max}
          step={field.step}
          value={value as number}
          onChange={onChange}
        />
      )
    case 'color':
      return <ColorInput value={value as string} onChange={onChange} />
    case 'boolean':
      return <Checkbox value={value as boolean} onChange={onChange} />
    case 'select':
      return (
        <Select
          value={String(value)}
          options={field.options.map((option) => ({
            value: String(option.value),
            label: option.label,
          }))}
          onChange={(chosen) =>
            onChange(
              field.options.find((option) => String(option.value) === chosen)
                ?.value,
            )
          }
        />
      )
    case 'objectRef':
      return (
        <ObjectRefSelect
          value={value as string | null}
          excludeId={ownerId}
          noneLabel={field.noneLabel}
          includeCardCenter={field.includeCardCenter}
          onChange={onChange}
        />
      )
    case 'asset':
      return (
        <AssetSlot
          kind={field.assetKind}
          value={value as string | null}
          onChange={onChange}
        />
      )
  }
}

function ObjectRefSelect({
  value,
  excludeId,
  noneLabel,
  includeCardCenter,
  onChange,
}: {
  value: string | null
  excludeId?: string
  noneLabel: string
  includeCardCenter: boolean
  onChange: (value: string | null) => void
}) {
  const objects = useEditorState((state) => state.card.objects)
  const options = [
    ...(includeCardCenter
      ? [{ value: CARD_CENTER_TARGET, label: 'Card center' }]
      : []),
    ...objects
      .filter((other) => other.id !== excludeId)
      .map((other) => ({ value: other.id, label: other.name })),
  ]
  return (
    <Select
      value={value}
      options={options}
      noneLabel={noneLabel}
      onChange={onChange}
    />
  )
}
