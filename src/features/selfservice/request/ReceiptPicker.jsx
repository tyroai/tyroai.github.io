export function ReceiptInputs({ cameraRef, pickRef, onChange, ids = null }) {
  return (
    <>
      <input
        ref={cameraRef}
        id={ids?.camera}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onChange}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
      />
      <input
        ref={pickRef}
        id={ids?.pick}
        type="file"
        accept="image/*,application/pdf"
        multiple
        onChange={onChange}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
      />
    </>
  )
}
