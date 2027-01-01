import { HugeiconsIcon } from "@hugeicons/react";
import Layers01Icon from "@hugeicons/core-free-icons/Layers01Icon";
import { MultiSelectCombobox } from "@/freight/components/ui/multi-select-combobox";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";

export function EmBiSegmentPicker({
  options,
  selected,
  onChange,
  className,
}: {
  options: string[];
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  className?: string;
}) {
  const { t } = useLocale();
  const accent = useBrandAccent();
  if (options.length === 0) return null;
  return (
    <MultiSelectCombobox
      options={options}
      selected={selected}
      onChange={onChange}
      placeholder={t("dash.rplBi.allSegments")}
      searchPlaceholder={t("proj.list.segmentSearch")}
      emptyText={t("dash.rplBi.segmentEmpty")}
      accent={accent}
      compact
      leadingIcon={<HugeiconsIcon icon={Layers01Icon} size={16} strokeWidth={1.8} aria-hidden />}
      className={className}
    />
  );
}
