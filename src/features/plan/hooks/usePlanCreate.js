import { useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useUrlCommand } from "@/hooks/useUrlCommand"
import { parkNarrated, takeNarrated } from "@/lib/narrateHandoff"
import { localDayKey } from "@/lib/todo"

const dayOf = (key) => new Date(`${key}T00:00:00`)

/**
 * "Oluştur" grubunun eylemleri ve yeni toplantı/görev pencerelerinin hedefi. Her açılış taze form
 * (`seq`); `initial`: Anlat'ın doldurduğu alanlar. `?new=meeting|task` başka yerden (Denetim
 * Merkezi, karşılama çekmecesi, Kadran'ın "TYRO'ya anlat"ı) pencereyi açar; Anlat'tan gelince
 * değerler bellekten okunur (`lib/narrateHandoff`). İzin talebi Self Servis'te açılır.
 */
export function usePlanCreate({ day, today, addFocus, selfService }) {
  const navigate = useNavigate()
  const seq = useRef(0)
  const [meeting, setMeeting] = useState(null)
  const [task, setTask] = useState(null)
  const at = (d, minute = null, initial = null) => ({ day: d, minute, initial, seq: ++seq.current })

  useUrlCommand("new", "meeting", () =>
    setMeeting(at(today, null, takeNarrated("meeting")?.values ?? null)),
  )
  useUrlCommand("new", "task", () => setTask(at(today, null, takeNarrated("task")?.values ?? null)))

  const create = useMemo(
    () => ({
      meeting: () => setMeeting(at(day)),
      meetingAt: (key, minute) => setMeeting(at(dayOf(key), minute)),
      task: () => setTask(at(day)),
      taskAt: (key) => setTask(at(dayOf(key))),
      focus: addFocus,
      leave: selfService ? () => navigate(`/self-service?new=leave&day=${localDayKey(day)}`) : null,
      // Anlat (Takvim'inkiyle aynı kutu): cümleden toplantı/görev penceresi ya da izin formu dolu
      // açılır. İzin değerleri adrese değil belleğe.
      narrate: {
        target: { day, minute: null },
        kinds: { leave: Boolean(selfService), task: true },
        onOpen: (r) => {
          if (r.kind === "meeting") setMeeting(at(day, null, r.values))
          else if (r.kind === "task") setTask(at(day, null, r.values))
          else if (r.kind === "leave" && selfService) {
            parkNarrated("leave", { values: r.values, text: r.text })
            navigate("/self-service?new=leave")
          }
        },
      },
    }),
    [day, addFocus, selfService, navigate],
  )

  return {
    create,
    meeting,
    task,
    closeMeeting: () => setMeeting(null),
    closeTask: () => setTask(null),
  }
}
