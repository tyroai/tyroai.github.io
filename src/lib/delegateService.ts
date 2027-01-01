import { call, oboAssertion } from "@/lib/leaveService"

export async function createDelegate(input: {
  delegate: string
  start: string
  end: string
}): Promise<void> {
  await call("delegate", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(input),
  })
}

export async function endDelegate(id: string): Promise<void> {
  const obo = await oboAssertion()
  await call("delegate-end", {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...(obo ? { "X-Tyro-Obo": obo } : {}),
    },
    body: JSON.stringify({ id }),
  })
}
