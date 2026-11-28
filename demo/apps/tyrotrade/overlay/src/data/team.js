/**
 * EKİBİMİZ — demo: kurgusal ekip (girişteki "Ekibimiz" sayfası, `/team`).
 * Ad ve fotoğraf veri; unvan ve tanıtım `strings.public.js`te. Fotoğraflar soyut, kişi değil.
 */
const BASE = import.meta.env.BASE_URL

export const TEAM = [
  {
    id: "deniz",
    name: "Deniz Arslan",
    photo: `${BASE}images/team/deniz-arslan.jpg`,
    company: "tyrotech",
    contacts: {},
    skills: ["enterpriseAi", "aiAgents", "aiAutomation", "aiErp"],
  },
  {
    id: "elif",
    name: "Elif Kaya",
    photo: `${BASE}images/team/elif-kaya.jpg`,
    company: "tyrotech",
    contacts: {},
    skills: ["aiSoftware", "computerEngineering", "aiMsc"],
  },
]
