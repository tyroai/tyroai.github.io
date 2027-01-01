const slots = new Map()

export function registerWidgetSlot(id, component) {
  slots.set(id, component)
}

export const widgetSlot = (id) => slots.get(id) ?? null
