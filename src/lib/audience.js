

const norm = (v) =>
  String(v ?? "")
    .trim()
    .toLowerCase()

export function audienceAllows(audience, { upn, isAppAdmin } = {}) {
  if (audience === "*") return true
  if (audience === "admins" || audience === "appAdmins") return isAppAdmin === true
  if (Array.isArray(audience)) {
    if (listsAdmins(audience) && isAppAdmin === true) return true
    const me = norm(upn)
    return me !== "" && audience.some((a) => !isAdminWord(a) && norm(a) === me)
  }
  return false
}

const isAdminWord = (a) => a === "admins" || a === "appAdmins"
const listsAdmins = (list) => list.some(isAdminWord)

export function audiencePending(audience, { upn, isAppAdmin } = {}) {
  if (isAppAdmin !== undefined) return false
  if (audience === "admins" || audience === "appAdmins") return true
  return Array.isArray(audience) && listsAdmins(audience) && !audienceAllows(audience, { upn })
}
