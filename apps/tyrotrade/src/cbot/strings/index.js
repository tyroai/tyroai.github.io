import { shell } from "./shell.js"
import { cot } from "./cot.js"
import { wasde } from "./wasde.js"
import { cropProgress } from "./cropProgress.js"
import { exportSales } from "./exportSales.js"
import { exportInspections } from "./exportInspections.js"
import { calendar } from "./calendar.js"
import { dashboard } from "./dashboard.js"
import { story } from "./story.js"
import { insight } from "./insight.js"
import { read } from "./read.js"
import { tip } from "./tip.js"
import { spark } from "./spark.js"

const parts = [shell, cot, wasde, cropProgress, exportSales, exportInspections, calendar, dashboard, story, insight, read, tip, spark]

/** Sözlüklere `...cbotStringsTr` / `...cbotStringsEn` olarak yayılır. */
export const cbotStringsTr = Object.assign({}, ...parts.map((p) => p.tr))
export const cbotStringsEn = Object.assign({}, ...parts.map((p) => p.en))
