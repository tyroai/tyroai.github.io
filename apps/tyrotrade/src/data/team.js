/**
 * EKİBİMİZ — demo: kurgusal ekip (girişteki "Ekibimiz" sayfası, `/team`).
 * Ad ve fotoğraf veri; unvan ve tanıtım `strings.public.js`te. Yüzler ortak dünyadan: aynı kişi her uygulamada aynı.
 */
import { photoOf } from "@tyro/world/faces.js"

export const TEAM = [
  {
    id: "deniz",
    name: "Deniz Arslan",
    photo: photoOf("Deniz Arslan"),
    company: "tyrotech",
    contacts: {},
    skills: ["enterpriseAi", "aiAgents", "aiAutomation", "aiErp"],
  },
  {
    id: "elif",
    name: "Elif Kaya",
    photo: photoOf("Elif Kaya"),
    company: "tyrotech",
    contacts: {},
    skills: ["aiSoftware", "computerEngineering", "aiMsc"],
  },
]
