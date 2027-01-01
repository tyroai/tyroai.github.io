import { KIND_ORDER, hasIdIn, latestIdIn, sinceIn, visibleIn } from "./changelogRules.js"

export const CHANGELOG = [
  {
    "id": "2027-01-01-aile",
    "date": "2027-01-01",
    "kind": "feature",
    "audience": "all",
    "route": "/myspace",
    "apps": [
      "forecast",
      "sign",
      "project",
      "franchise",
      "trade"
    ],
    "title": {
      "tr": "tyro ailesi yenilendi",
      "en": "The tyro family, redrawn"
    },
    "body": {
      "tr": "Forecast, Sign ve Project baştan çizildi, Franchise aileye katıldı, Trade'de gemiler denizde.",
      "en": "Forecast, Sign and Project are redrawn, Franchise joins the family, and Trade's ships are at sea."
    }
  },
  {
    "id": "2027-01-01-onaylarim",
    "date": "2027-01-01",
    "kind": "feature",
    "audience": "all",
    "route": "/approvals",
    "title": {
      "tr": "Onaylarım",
      "en": "My approvals"
    },
    "body": {
      "tr": "Ekibinin izin, masraf, avans ve rol talepleri tek sayfada. Onayla, reddet, başkasına yönlendir ya da birkaçını birlikte onayla.",
      "en": "Your team's leave, expense, advance and role requests on one page. Approve, reject, delegate, or approve several at once."
    },
    "points": [
      {
        "tr": "Süresi geçenler ve en uzun bekleyenler öne çıkar",
        "en": "Overdue and longest-waiting requests stand out"
      },
      {
        "tr": "Her talebin kimden geçtiği adım adım görünür",
        "en": "See step by step who has handled each request"
      }
    ]
  },
  {
    "id": "2027-01-01-ticket-raporu",
    "date": "2027-01-01",
    "kind": "feature",
    "audience": "all",
    "route": "/tyro-ticket",
    "title": {
      "tr": "BT talep raporu",
      "en": "IT ticket report"
    },
    "body": {
      "tr": "BT taleplerinin özeti, dönem karşılaştırması, konuları, departmanları, ekipleri ve kök nedenleri. Sunumu başlat düğmesi raporu slaytlara çevirir.",
      "en": "Overview, period comparison, topics, departments, teams and root causes of IT requests. Start presentation turns the report into slides."
    }
  },
  {
    "id": "2027-01-01-self-servis-taslak",
    "date": "2027-01-01",
    "kind": "improvement",
    "audience": "all",
    "route": "/self-service",
    "title": {
      "tr": "Self Servis taslakları",
      "en": "Self-service drafts"
    },
    "body": {
      "tr": "İzin, masraf ve avansı önce kaydet, hazır olunca gönder. Kayıtta talebin kimde beklediği ve geçmişi görünür.",
      "en": "Save leave, expenses and advances first, submit when ready. Each record shows who it is waiting on and its history."
    }
  },
  {
    "id": "2026-11-28-ai-cozumleri",
    "date": "2026-11-28",
    "kind": "feature",
    "audience": "all",
    "route": "/myspace",
    "title": {
      "tr": "AI çözümleri",
      "en": "AI solutions"
    },
    "body": {
      "tr": "tyro Forecast, Stock, Sign, Trade, Project ve Franchise aynı adreste. Logonun sağındaki düğmeyle uygulamalar arasında geçilir.",
      "en": "tyro Forecast, Stock, Sign, Trade, Project and Franchise live at the same address. Use the button next to the logo to move between them."
    }
  },
  {
    "id": "2026-11-28-kadran-planlama",
    "date": "2026-11-28",
    "kind": "feature",
    "audience": "all",
    "route": "/plan",
    "title": {
      "tr": "Kadran ve Planlama",
      "en": "Dial and planning"
    },
    "body": {
      "tr": "Ana sayfa günü bir saat kadranında gösterir; Planlama toplantıları, görevleri ve TYRO önerilerini haftaya yerleştirir.",
      "en": "The home page shows your day on a clock dial; Planning places meetings, tasks and TYRO suggestions into the week."
    }
  },
  {
    "id": "2026-11-08-demo-yayinda",
    "date": "2026-11-08",
    "kind": "feature",
    "audience": "all",
    "route": "/myspace",
    "title": {
      "tr": "Demo yayında",
      "en": "Demo is live"
    },
    "body": {
      "tr": "Ömer Gümüş'ün satış yöneticisi çalışma alanı, tamamen kurgusal verilerle yayında. Başlıktaki veri seti simgesiyle sektörler arasında geçiş yapabilirsin.",
      "en": "Ömer Gümüş's sales manager workspace is live with fully fictional data. Use the dataset icon in the header to switch between industries."
    },
    "points": [
      {
        "tr": "Kişi, kurum ve rakamların hepsi uydurma; gerçek bir sisteme bağlı değil",
        "en": "People, companies and figures are all made up; nothing is connected to a real system"
      },
      {
        "tr": "Ana veri seti ve altı sektör: beyaz eşya, teknoloji, tarım, otomotiv, gıda ve içecek, sağlık",
        "en": "A main dataset plus six industries: appliances, technology, agriculture, automotive, food and beverage, healthcare"
      }
    ]
  },
  {
    "id": "2026-11-07-sektor-veri-setleri",
    "date": "2026-11-07",
    "kind": "feature",
    "audience": "all",
    "route": "/myspace",
    "title": {
      "tr": "Sektör veri setleri",
      "en": "Industry datasets"
    },
    "body": {
      "tr": "Takvim, posta, görevler, dosyalar ve Keşfet akışı seçtiğin sektöre göre değişir. Ad ve unvan her sette aynı kalır.",
      "en": "Calendar, mail, tasks, files and the Discover feed change with the industry you pick. Name and title stay the same in every set."
    }
  },
  {
    "id": "2026-11-05-asistan-sohbeti",
    "date": "2026-11-05",
    "kind": "improvement",
    "audience": "all",
    "route": "/chat",
    "title": {
      "tr": "Asistan sohbeti",
      "en": "Assistant chat"
    },
    "body": {
      "tr": "Asistanlar satış hedefi, fırsat durumu ve haftalık özet gibi sorulara hazır yanıtlarla cevap verir.",
      "en": "Assistants answer questions such as sales targets, deal status and the weekly summary with prepared replies."
    }
  },
  {
    "id": "2026-10-28-takvim",
    "date": "2026-10-28",
    "kind": "improvement",
    "audience": "all",
    "route": "/calendar",
    "title": {
      "tr": "Takvim görünümü",
      "en": "Calendar view"
    },
    "body": {
      "tr": "Toplantılar, görevler ve özel günler tek sayfada; bugünden başlayan hafta görünümü açılır.",
      "en": "Meetings, tasks and special days on one page, opening on the week that starts today."
    }
  },
  {
    "id": "2026-10-20-gorevler",
    "date": "2026-10-20",
    "kind": "improvement",
    "audience": "all",
    "route": "/todo",
    "title": {
      "tr": "Görev listeleri",
      "en": "Task lists"
    },
    "body": {
      "tr": "Görevleri listelere ayır, bugüne odaklan, tamamlananları gizle.",
      "en": "Split tasks into lists, focus on today and hide the completed ones."
    }
  }
]

export function latestEntryId(entries) {
  return latestIdIn(entries)
}

export function hasEntry(id) {
  return hasIdIn(CHANGELOG, id)
}

export { KIND_ORDER }

if (import.meta.env?.DEV) {
  const silent = CHANGELOG.filter((e) => e.notify && e.kind === "fix")
  if (silent.length) {
    console.warn(
      "[changelog] `notify` düzeltme kaydında etkisiz — pencere düzeltme göstermiyor:",
      silent.map((e) => e.id).join(", "),
    )
  }
}

export function visibleEntries(opts) {
  return visibleIn(CHANGELOG, opts)
}

export function entriesSince(seenId, entries) {
  return sinceIn(CHANGELOG, seenId, entries)
}
