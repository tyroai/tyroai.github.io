import { useState } from "react"
import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import Loading03Icon from "@hugeicons/core-free-icons/Loading03Icon"
import { ConfirmCard } from "./ConfirmCard"

/**
 * Notun eylemleri (bir ya da iki): uygulama içi bağlantı (`to`), dış adres (`href`) ya da iş
 * (`run`). İş yapan eylemde `confirm` varsa önce sorulur ("önce sor"): kart satırın altında açılır;
 * Onayla'dan sonra iş bitene dek düğme dönen simgeyle `busyLabel` der, ikinci basış olmaz.
 */
export function NoteActs({ x }) {
  const [asking, setAsking] = useState(null)
  const [busy, setBusy] = useState(null)

  const run = async (a) => {
    setAsking(null)
    setBusy(a.label)
    try {
      await a.run()
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <span className="kd-sl-acts">
        {x.acts.map((a) =>
          a.to ? (
            <Link key={a.label} to={a.to} className="kd-soft kd-press">
              {a.label}
            </Link>
          ) : a.href ? (
            <a
              key={a.label}
              href={a.href}
              target="_blank"
              rel="noreferrer"
              className="kd-soft kd-press"
            >
              {a.label}
            </a>
          ) : (
            <button
              key={a.label}
              type="button"
              className={a.primary ? "kd-primary kd-press" : "kd-soft kd-press"}
              disabled={busy != null}
              aria-busy={busy === a.label || undefined}
              aria-expanded={a.confirm ? asking === a : undefined}
              onClick={() => (a.confirm ? setAsking(asking === a ? null : a) : run(a))}
            >
              {busy === a.label && (
                <HugeiconsIcon
                  icon={Loading03Icon}
                  strokeWidth={2}
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              {busy === a.label ? (a.busyLabel ?? a.label) : a.label}
            </button>
          ),
        )}
      </span>
      {asking && (
        <ConfirmCard
          chip={{ id: `${x.id}-ask`, icon: asking.icon, confirm: asking.confirm }}
          onOk={() => run(asking)}
          onCancel={() => setAsking(null)}
        />
      )}
    </>
  )
}
