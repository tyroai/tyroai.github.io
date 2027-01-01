
export function extOf(name) {
  const i = (name ?? "").lastIndexOf(".")
  return i > 0 ? name.slice(i + 1).toLowerCase() : ""
}

export function normaliseDriveItem(r) {
  const t = r.remoteItem ?? null
  const folder = r.folder ?? t?.folder ?? null
  const isFolder = Boolean(folder)
  const name = r.name ?? t?.name ?? ""
  const parent = t?.parentReference ?? r.parentReference ?? null
  const by = r.lastModifiedBy ?? t?.lastModifiedBy ?? null
  const cby = r.createdBy ?? t?.createdBy ?? null
  return {
    id: r.id,
    kind: isFolder ? "folder" : "file",
    name,
    ext: isFolder ? "" : extOf(name),
    size: r.size ?? t?.size ?? null,
    childCount: isFolder ? (folder.childCount ?? null) : null,
    modified: r.lastModifiedDateTime ?? t?.lastModifiedDateTime ?? null,
    modifiedBy: by?.user?.displayName ?? "",
    webUrl: t?.webUrl ?? r.webUrl ?? "",
    driveId: parent?.driveId ?? null,
    driveType: parent?.driveType ?? "",
    itemId: t?.id ?? r.id,
    created: r.createdDateTime ?? t?.createdDateTime ?? null,
    createdBy: cby?.user?.displayName ?? "",
    createdById: cby?.user?.id ?? "",
    createdByEmail: cby?.user?.email ?? "",
    modifiedById: by?.user?.id ?? "",
    modifiedByEmail: by?.user?.email ?? "",
    parentId: parent?.id ?? null,
    parentPath: parent?.path ?? "",
    siteId: parent?.siteId ?? null,
    remote: Boolean(t),
    packageType: r.package?.type ?? t?.package?.type ?? "",
  }
}

export function normaliseSite(r) {
  return {
    id: r.id,
    kind: "site",
    name: r.displayName || r.name || r.webUrl || "",
    subtitle: r.webUrl ?? "",
    webUrl: r.webUrl ?? "",
    siteId: r.id,
  }
}

export function normaliseDrive(r) {
  return {
    id: r.id,
    kind: "drive",
    name: r.name ?? "",
    subtitle: r.description ?? "",
    webUrl: r.webUrl ?? "",
    driveId: r.id,
    driveType: r.driveType ?? "",
  }
}

export function normaliseGroup(r) {
  return {
    id: `group:${r.id}`,
    kind: "group",
    name: r.displayName ?? "",
    subtitle: r.description ?? "",
    webUrl: "",
    groupId: r.id,
  }
}
