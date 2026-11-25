export function ResetSlot({ onReset }: { onReset?: () => void }) {
  return (
    <span className="flex justify-center">
      {onReset && (
        <button
          className="
            border-0 bg-transparent p-0 text-[14px] leading-none text-reset
          "
          title="Reset to default"
          onClick={onReset}
        >
          ↺
        </button>
      )}
    </span>
  )
}
