import { photoOf } from "@tyro/world/faces.js"

/**
 * EKİBİMİZ — demo için KURGUSAL ekip (girişteki "Ekibimiz" sayfası, `/team`).
 * Kişiler ve iletişim bilgileri uydurma; yüzler bütün tyro uygulamalarındakiyle aynı (packages/tyro-world/src/faces.js).
 */
export const TEAM = [
  {
    id: "deniz",
    name: "Deniz Arslan",
    photo: photoOf("Deniz Arslan"),
    company: "tyrotech",
    contacts: { email: "deniz.arslan@tyrotech.example" },
    skills: ["enterpriseAi", "aiAgents", "aiAutomation"],
  },
  {
    id: "elif",
    name: "Elif Kaya",
    photo: photoOf("Elif Kaya"),
    company: "tyrotech",
    contacts: { email: "elif.kaya@tyrotech.example" },
    skills: ["aiSoftware", "computerEngineering"],
  },
]
