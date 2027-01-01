import { HugeiconsIcon } from '@hugeicons/react';
import {
  Home03Icon, Radar01Icon, AiIdeaIcon, Table01Icon, Database01Icon, File01Icon, ChartBarLineIcon, WarehouseIcon, SidebarLeft01Icon, Search01Icon, FilterHorizontalIcon, RefreshIcon, Cancel01Icon, Tick02Icon,
  ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon, UserCircleIcon, Settings01Icon, PaintBoardIcon, Logout03Icon, InformationCircleIcon, Download04Icon, Upload04Icon, Pdf01Icon, Xls01Icon, Delete02Icon, PencilEdit02Icon,
  PlusSignIcon, MinusSignIcon, CenterFocusIcon, File02Icon, PackageIcon, DollarCircleIcon, Factory01Icon, Layers01Icon, Clock01Icon, Alert02Icon, GlobalIcon, MapsLocation01Icon,
  ArrowUpRight01Icon, ArrowDownRight01Icon, Building03Icon, Target02Icon, CheckmarkCircle02Icon, AnalyticsUpIcon, DatabaseSync01Icon, ArrowUpDownIcon, Csv01Icon, HelpCircleIcon, Moon02Icon, Sun03Icon, UserSettings01Icon,
} from '@hugeicons/core-free-icons';

const SET = {
  home: Home03Icon, radar: Radar01Icon, idea: AiIdeaIcon, table: Table01Icon, database: Database01Icon, raw: File01Icon, breakdown: ChartBarLineIcon, warehouse: WarehouseIcon, sidebar: SidebarLeft01Icon, search: Search01Icon, filter: FilterHorizontalIcon,
  refresh: RefreshIcon, close: Cancel01Icon, check: Tick02Icon, down: ArrowDown01Icon, left: ArrowLeft01Icon, right: ArrowRight01Icon, user: UserCircleIcon, gear: Settings01Icon, palette: PaintBoardIcon, logout: Logout03Icon,
  info: InformationCircleIcon, download: Download04Icon, upload: Upload04Icon, pdf: Pdf01Icon, xls: Xls01Icon, csv: Csv01Icon, trash: Delete02Icon, edit: PencilEdit02Icon, plus: PlusSignIcon, minus: MinusSignIcon, center: CenterFocusIcon,
  report: File02Icon, package: PackageIcon, dollar: DollarCircleIcon, factory: Factory01Icon, layers: Layers01Icon, clock: Clock01Icon, alert: Alert02Icon, globe: GlobalIcon, map: MapsLocation01Icon,
  up: ArrowUpRight01Icon, dn: ArrowDownRight01Icon, building: Building03Icon, target: Target02Icon, ok: CheckmarkCircle02Icon, trend: AnalyticsUpIcon, sync: DatabaseSync01Icon, sort: ArrowUpDownIcon, help: HelpCircleIcon, moon: Moon02Icon, sun: Sun03Icon, shield: UserSettings01Icon,
};
export const Icon = ({ name, size = 18, w = 1.6 }) => <span aria-hidden="true" className="ts-ico"><HugeiconsIcon icon={SET[name]} size={size} strokeWidth={w} /></span>;
