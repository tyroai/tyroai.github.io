
export function reorderColumns(
  discovered: string[],
  priority: readonly string[]
): string[] {
  const setDiscovered = new Set(discovered);
  const priorityPresent = priority.filter((k) => setDiscovered.has(k));
  const priorityKnown = new Set(priorityPresent);
  const rest = discovered.filter((k) => !priorityKnown.has(k));
  return [...priorityPresent, ...rest];
}


export const PROJECT_COLUMNS = [
  "mserp_projid",
  "mserp_projname",
  "mserp_projgroupid",
  "mserp_contractdate",
  "mserp_executionperiod",
  "mserp_status",
  "mserp_tryprojectsegment",
  "mserp_tryexpenseprojecttype",
  "mserp_traderid",
  "mserp_maintraderid",
  "mserp_currencycode",
  "mserp_dlvmode",
  "mserp_dlvterm",
  "mserp_vendaccount",
] as const;

export const SUB_PROJECT_COLUMNS = [
  "mserp_subprojectid",
  "mserp_projid",
  "mserp_trylinenum",
  "mserp_description",
  "mserp_tryexpenseprojecttype",
  "mserp_dlvmodeid",
  "mserp_dlvtermid",
  "mserp_startdate",
  "mserp_enddate",
  "mserp_vendaccount",
  "mserp_custaccount",
  "mserp_segmentid",
  "mserp_subsegmentid",
  "mserp_inventsiteid",
  "mserp_etgcustchainbranchcode",
  "mserp_etgtmsrouteid",
  "mserp_portreceipt",
  "mserp_portissue",
] as const;

export const SUB_PROJECT_DETAIL_COLUMNS = [
  "mserp_subprojectdetailsid",
  "mserp_subprojectid",
  "mserp_trylinenum",
  "mserp_description",
  "mserp_tryexpenseprojecttype",
  "mserp_dlvmodeid",
  "mserp_dlvtermid",
  "mserp_startdate",
  "mserp_enddate",
  "mserp_vendaccount",
  "mserp_custaccount",
  "mserp_segmentid",
  "mserp_subsegmentid",
  "mserp_inventsiteid",
  "mserp_etgcustchainbranchcode",
  "mserp_etgtmsrouteid",
  "mserp_portreceipt",
  "mserp_portissue",
] as const;

export const PROJECT_LINE_COLUMNS = [
  "mserp_projid",
  "mserp_itemid",
  "mserp_qty",
  "mserp_unitid",
  "mserp_unitprice",
  "mserp_currencycode",
  "mserp_salesprice",
  "mserp_priceunit",
  "mserp_etgproductlevel01",
  "mserp_etgproductlevel02",
  "mserp_etgproductlevel03",
  "mserp_qualitycategoryid",
  "mserp_startdate",
  "mserp_enddate",
] as const;

export const PROJECT_LINE_DISPLAY_COLUMNS = [
  "mserp_itemid",
  "mserp_qty",
  "mserp_unitid",
  "mserp_unitprice",
  "mserp_salesprice",
  "mserp_currencycode",
] as const;

export const PROJECT_LINE_NUMBER_COLUMNS = [
  "mserp_qty",
  "mserp_unitprice",
  "mserp_salesprice",
] as const;

export const VESSEL_TABLE_COLUMNS = [
  "mserp_vesseltable_recid",
  "mserp_vesselname",
  "mserp_imonumber",
] as const;

export const SHIP_COLUMNS = [
  "mserp_tryshipprojid",
  "mserp_assignmentid",
  "mserp_vessel",
  "mserp_imonumber",
  "mserp_vesselvoyagenumber",
  "mserp_voyagestatus",
  "mserp_tryshipmentstatus",
  "mserp_trycargogoods",
  "mserp_cargoquantity",
  "mserp_outturnquantity",
  "mserp_purchqty",
  "mserp_netfreightamount",
  "mserp_tryloadingport",
  "mserp_loadingcountryregionid",
  "mserp_trydischargeport",
  "mserp_dischargecountryregionid",
  "mserp_tryestimatedtimeofdeparture",
  "mserp_tryloadstartdate",
  "mserp_tryloadenddate",
  "mserp_trydeparturedatebl",
  "mserp_tryestimatedtimeofarrival",
  "mserp_arrivaldate",
  "mserp_tryarrivalconfirmdate",
  "mserp_trynoraccepteddate",
  "mserp_trydischargestartdate",
  "mserp_trydischargeenddate",
  "mserp_laycanfrom",
  "mserp_bookingdate",
  "mserp_charterepartyname",
  "mserp_charterer",
  "mserp_dlvmodeid",
  "mserp_dlvtermid",
  "mserp_paymtermid",
  "mserp_trybuyer",
  "mserp_tryseller",
  "mserp_companyid",
  "mserp_tryprojectsegment",
  "mserp_trydescription",
  "mserp_trypaymentstatus",
  "mserp_trydemurragereasondesc",
  "mserp_trydischargedemurragedesc",
  "mserp_loadingtime",
  "mserp_transittime",
  "mserp_evacuationtime",
  "mserp_transfertime",
  "mserp_voyageouttype",
  "mserp_tryexpenseprojecttype",
  "mserp_tryassignmentid",
  "mserp_trylinenum",
  "mserp_paymentsched",
  "mserp_primaryfield",
  "mserp_loadingport",
  "mserp_loadingport_bigint",
  "mserp_dischargeporting",
  "mserp_dischargeporting_bigint",
  "mserp_vessel",
  "mserp_vessel_bigint",
  "mserp_shipoperator",
  "mserp_shipoperator_bigint",
  "mserp_cargogood",
  "mserp_cargogood_bigint",
  "mserp_chartererpartys",
  "mserp_chartererpartys_bigint",
  "mserp_tradedesk",
  "mserp_tradedesk_bigint",
  "mserp_buyerrec",
  "mserp_buyerrec_bigint",
  "mserp_sellerrec",
  "mserp_sellerrec_bigint",
  "mserp_tryaiprojectshiprelationentityid",
] as const;

export const SHIP_DISPLAY_COLUMNS = [
  "mserp_tryshipprojid",
  "mserp_vesselname",
  "mserp_imonumber",
  ...SHIP_COLUMNS.slice(1),
] as const;

export const SHIP_HIDDEN_COLUMNS = [
  "mserp_loadingport",
  "mserp_loadingport_bigint",
  "mserp_dischargeporting",
  "mserp_dischargeporting_bigint",
  "mserp_vessel",
  "mserp_vessel_bigint",
  "mserp_shipoperator",
  "mserp_shipoperator_bigint",
  "mserp_cargogood",
  "mserp_cargogood_bigint",
  "mserp_chartererpartys",
  "mserp_chartererpartys_bigint",
  "mserp_tradedesk",
  "mserp_tradedesk_bigint",
  "mserp_buyerrec",
  "mserp_buyerrec_bigint",
  "mserp_sellerrec",
  "mserp_sellerrec_bigint",
  "mserp_primaryfield",
  "mserp_tryaiprojectshiprelationentityid",
  "mserp_trylinenum",
  "mserp_tryexpenseprojecttype",
  "mserp_tryshipprojid",
] as const;

export const EXPENSE_COLUMNS = [
  "mserp_etgtryprojid",
  "mserp_tryplanprojectid",
  "mserp_tryexpensetype",
  "mserp_expamountusdd",
] as const;

export const SALES_COLUMNS = [
  "mserp_etgtryprojid",
  "mserp_etgtraderid",
  "mserp_invoiceid",
  "mserp_invoicedate",
  "mserp_salesid",
  "mserp_salesname",
  "mserp_itemid",
  "mserp_name",
  "mserp_qty",
  "mserp_salesprice",
  "mserp_lineamount",
  "mserp_currencycode",
  "mserp_dlvdate",
] as const;

export const SALES_NUMBER_COLUMNS = [
  "mserp_qty",
  "mserp_salesprice",
  "mserp_lineamount",
] as const;

export const PURCHASE_NUMBER_COLUMNS = [
  "mserp_qty",
  "mserp_purchprice",
  "mserp_lineamount",
] as const;

export const EXPENSE_NUMBER_COLUMNS = ["mserp_expamountusdd"] as const;

export const EXPENSE_LINE_NUMBER_COLUMNS = ["mserp_amountcur"] as const;

export const CHILD_PROJECT_ID_COLUMNS = [
  "mserp_etgtryprojid",
  "mserp_tryplanprojectid",
  "mserp_purchtable_etgtryprojid",
  "mserp_projectnum",
] as const;

export const BUDGET_COLUMNS = [
  "mserp_segment",
  "mserp_year",
  "mserp_projectexpenseid",
  "mserp_amount",
  "mserp_qty",
] as const;

export const ACTUAL_EXPENSE_COLUMNS = [
  "mserp_etgtryprojid",
  "mserp_datefinancial",
  "mserp_expensenum",
  "mserp_dataareaid",
  "mserp_expenseid",
  "mserp_qty",
  "mserp_lineamount",
  "mserp_currencycode",
  "mserp_etgtraderid",
  "mserp_itemname",
] as const;

export const EXPENSE_LINE_COLUMNS = [
  "mserp_expensenum",
  "mserp_expenseid",
  "mserp_description",
  "mserp_amountcur",
  "mserp_projectnum",
  "mserp_defaultdimensiondisplayvalue",
] as const;

export const PURCHASE_COLUMNS = [
  "mserp_purchtable_etgtryprojid",
  "mserp_purchid",
  "mserp_purchtable_etgtraderid",
  "mserp_purchtable_etgmaintraderid",
  "mserp_invoicedate",
  "mserp_purchtable_purchname",
  "mserp_itemid",
  "mserp_name",
  "mserp_qty",
  "mserp_purchprice",
  "mserp_lineamount",
  "mserp_currencycode",
] as const;
