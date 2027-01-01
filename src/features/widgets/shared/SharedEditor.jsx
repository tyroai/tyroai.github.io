import { SharedCalendarBar } from "@/components/common/SharedCalendarBar"
import { useLocale } from "@/hooks/useLocale"
import { SuggestionList } from "./SuggestionList"

export default function SharedEditor({
  people,
  onChange,
  candidates,
  unreachable,
  suggestions,
  startOpen = false,
  hideList = false,
}) {
  const { t } = useLocale()
  return (
    <div className="flex flex-col gap-2 pb-3">
      {suggestions.length > 0 && (
        <div className="px-4 pt-1">
          <SuggestionList
            suggestions={suggestions}
            onAdd={(p) => onChange([...people, p])}
            label={t("widgets.shared.suggestHead")}
          />
        </div>
      )}
      <SharedCalendarBar
        people={people}
        candidates={candidates}
        unreachable={unreachable}
        onChange={onChange}
        startOpen={startOpen}
        hideList={hideList}
      />
    </div>
  )
}
