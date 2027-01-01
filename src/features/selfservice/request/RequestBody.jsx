import { MotionConfig } from "motion/react"
import { AdvanceForm } from "./advance/AdvanceForm"
import { ExpenseBody } from "./expense/ExpenseBody"
import { LeaveForm } from "./LeaveForm"
import { RequestDataContext } from "./requestData"
import { RequestNote } from "./RequestNote"
import { DimensionNote } from "./erp/DimensionNote"

export function RequestBody({
  kind,
  form,
  flow,
  idBase,
  formRef,
  formId,
  title,
  onSubmit,
  onKeyDown,
  records,
  desk,
  origin,
  onRestart,
  step,
  owners,
  columns,
  table,
  balance,
  teamEnabled,
  via = "chat",
  blocked = null,
}) {
  return (
    <MotionConfig reducedMotion="user">
      <RequestDataContext value={records}>
        <form
          id={formId}
          ref={formRef}
          noValidate
          onSubmit={onSubmit}
          onKeyDown={onKeyDown}
          aria-label={title}
          className="req-form @container/form"
        >
          {step !== "summary" && (
            <RequestNote origin={origin} onRestart={origin?.type === "draft" ? onRestart : null} />
          )}
          <DimensionNote blocked={blocked} />
          {kind === "expense" ? (
            <ExpenseBody
              form={form}
              flow={flow}
              idBase={idBase}
              owners={owners}
              columns={columns}
              table={table}
              via={via}
            />
          ) : kind === "leave" ? (
            <LeaveForm
              form={form}
              idBase={idBase}
              balance={balance}
              leaves={records.leaves}
              teamEnabled={teamEnabled}
              step={step && (step === "form" ? "dates" : "summary")}
            />
          ) : (
            <AdvanceForm
              form={form}
              idBase={idBase}
              desk={desk}
              step={step && (step === "form" ? "fields" : "summary")}
            />
          )}
        </form>
      </RequestDataContext>
    </MotionConfig>
  )
}
