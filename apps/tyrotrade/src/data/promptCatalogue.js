/**
 * Hazır istem İÇERİĞİ. Mantık `src/data/prompts.js`'te.
 *
 * TR ve EN yazılır; RU/AR İngilizceye düşer (freight anahtarlarındaki kararın
 * aynısı — denizcilik/D365 jargonunda makine çevirisi anlamsız çıkıyor).
 *
 * Her istem, o asistanın GERÇEKTEN yapabileceği bir şey olmalı:
 *   • TYRO Office kiracıda lisanslı — posta, takvim, SharePoint dokümanı.
 *   • TYRO Trader'ın konusu freight sayfalarının verisi — sefer, proje,
 *     gider, bütçe, ödeme durumu.
 *   • Genel asistanın aracı yok; yazar, çevirir, açıklar, karşılaştırır.
 *
 * `[köşeli parantez]` doldurulacak yerdir; arayüz ilkini seçili bırakır.
 *
 * ⚠️ HIZ SÖZLEŞMESİ (2026-09-18, istek üzerine — "hızlıca yanıt alınabilecek
 * sorular olsun"). Bir kartın maliyeti isteğin sayısı DEĞİL, KONUŞMA TURUdur:
 * ölçüldü (canlı Copilot Studio) — araç çağıran tur medyan 19,6 sn, MCP
 * başlatması o tura düşerse 27,9 sn. Tool içinde 1 istek yerine 3 istek olması
 * saniyenin altında fark eder. Yani:
 *
 *   OKUMA istemi  →  tek soru · tek kaynak · sabit ve küçük kapsam · 0-1 yer
 *                    tutucu. Yasak: "ve" ile ikinci soru (bileşik cümle iki
 *                    tool'a sapar), kişi/öğe başına arama ("katılımcılarıyla",
 *                    "her biri için"), posta × takvim × doküman birleştirmesi,
 *                    açık uçlu pencere ("bu yıl", "son üç ay" — bu araçlarda
 *                    sunucu tarafı tarih filtresi YOK, istemci süzüyor).
 *
 *   YAZMA istemi  →  tool'un ZORUNLU alanlarının HEPSİ istemde olmalı; eksik
 *                    her alan asistanın soracağı bir tur, yani ~20 sn. Bu
 *                    yüzden yazma istemlerinde "en fazla iki yer tutucu"
 *                    kuralı GEÇERSİZ (bugün 3-4 taşıyorlar) — dolu bir kart,
 *                    dört turluk bir diyalogdan iyidir. Okuma istemlerinde
 *                    kural aynen duruyor.
 */
export const PROMPT_CATALOGUE = {
  office: {
    starters: [
      {
        iconHint: "mail",
        titleTr: "Sabah özeti",
        titleEn: "Morning brief",
        textTr: "Sabah özetimi ver.",
        textEn: "Give me my morning brief."
      },
      {
        // İK konusundaki istemle BİREBİR aynı cümle — aynı kartın iki farklı
        // hâli olmasın. ⚠️ Starter'da YAZMA istemi OLMASIN diye bir tur
        // boşaltıldı, 2026-09-18'de İSTEK ÜZERİNE geri kondu: favori şeridi
        // en sık yapılan İŞLERİ taşıyor, yalnız en hızlı soruları değil.
        // Yazma kartları zorunlu alanlarını taşıdığı için tek turda gidiyor.
        iconHint: "people",
        titleTr: "İzin bakiyem",
        titleEn: "Leave balance",
        textTr: "Yıllık izin bakiyemi göster.",
        textEn: "Show my annual leave balance."
      },
      {
        iconHint: "people",
        titleTr: "Masraf oluştur",
        titleEn: "New expense claim",
        textTr: "Kendim için [tarih] tarihli [tutar] TRY [kategori] masrafı kaydet.",
        textEn: "File a [category] expense of [amount] TRY dated [date] for myself."
      },
      {
        iconHint: "people",
        titleTr: "Avans talebi",
        titleEn: "Request an advance",
        textTr: "[tarih] tarihli [tutar] TRY iş avansı: [şehir] seyahati, yansıtma [şirket].",
        textEn: "Business advance of [amount] TRY dated [date]: trip to [city], charged to [company]."
      },
      {
        iconHint: "calendar",
        titleTr: "Yarının ajandası",
        titleEn: "Tomorrow's agenda",
        textTr: "Yarınki toplantılarımı saatleriyle yaz.",
        textEn: "List tomorrow's meetings with their times."
      }
    ],
    topics: [
      {
        id: "ik",
        iconHint: "people",
        labelTr: "İK & Talepler",
        labelEn: "HR & Requests",
        blurbTr: "İzin, masraf, avans, onay devri ve İK dokümanları.",
        blurbEn: "Leave, expenses, advances, approval delegation and HR documents.",
        prompts: [
          {
            titleTr: "İzin talebi",
            titleEn: "Request leave",
            textTr: "[başlangıç] – [bitiş] yıllık izin talebi oluştur; onay devri istemiyorum.",
            textEn: "Create an annual leave request for [start] – [end]; no approval delegation."
          },
          {
            titleTr: "İzin bakiyem",
            titleEn: "Leave balance",
            textTr: "Yıllık izin bakiyemi göster.",
            textEn: "Show my annual leave balance."
          },
          {
            titleTr: "Avans talebi",
            titleEn: "Request an advance",
            textTr: "[tarih] tarihli [tutar] TRY iş avansı: [şehir] seyahati, yansıtma [şirket].",
            textEn: "Business advance of [amount] TRY dated [date]: trip to [city], charged to [company]."
          },
          {
            titleTr: "Masraf oluştur",
            titleEn: "New expense claim",
            textTr: "Kendim için [tarih] tarihli [tutar] TRY [kategori] masrafı kaydet.",
            textEn: "File a [category] expense of [amount] TRY dated [date] for myself."
          },
          {
            titleTr: "Masraflarım",
            titleEn: "My expenses",
            textTr: "Son masraflarımı onay durumuyla göster.",
            textEn: "Show my recent expenses with their approval status."
          },
          {
            titleTr: "Son izinlerim",
            titleEn: "Recent leave",
            textTr: "Son 5 iznimi tarih ve gün sayısıyla listele.",
            textEn: "List my last 5 leave records with date and number of days."
          },
          {
            titleTr: "Açık avanslarım",
            titleEn: "Open advances",
            textTr: "Açık avansım var mı?",
            textEn: "Do I have any open advances?"
          },
          {
            titleTr: "Onay temsilcisi",
            titleEn: "Delegate approvals",
            textTr: "[başlangıç] – [bitiş] arası onaylarımı [kişi maili] adresine devret.",
            textEn: "Delegate my approvals to [recipient mail] between [start] and [end]."
          },
          {
            titleTr: "Kimin adına girebilirim",
            titleEn: "Whose expenses can I file",
            textTr: "Kimin adına masraf girebiliyorum?",
            textEn: "Whose expenses am I allowed to file?"
          },
          {
            titleTr: "Devirlerim",
            titleEn: "My delegations",
            textTr: "Bana devredilen ve benim devrettiğim yetkileri listele.",
            textEn: "List the approvals delegated to me and the ones I delegated."
          }
        ]
      },
      {
        id: "posta-toplanti",
        iconHint: "mail",
        labelTr: "Posta & Toplantı",
        labelEn: "Mail & Meetings",
        blurbTr: "Gelen kutusu ve takvim: günü ve haftayı tek yerden gör.",
        blurbEn: "Inbox and calendar — the day and the week in one place.",
        prompts: [
          {
              titleTr: "Sabah özeti",
              titleEn: "Morning brief",
              textTr: "Sabah özetimi ver.",
              textEn: "Give me my morning brief."
            },
          {
              titleTr: "Bugünkü ajanda",
              titleEn: "Today's agenda",
              textTr: "Bugünkü toplantılarımı saatleriyle sırala.",
              textEn: "List today's meetings with their times."
            },
          {
              titleTr: "Sıradaki toplantım",
              titleEn: "My next meeting",
              textTr: "Sıradaki toplantım ne zaman ve kimler katılıyor?",
              textEn: "When is my next meeting and who is attending?"
            },
          {
              titleTr: "Bugün ne geldi",
              titleEn: "Today's inbox",
              textTr: "Bugün gelen postaları gönderen ve konu başlığıyla listele.",
              textEn: "List today's incoming mail with sender and subject."
            },
          {
              titleTr: "Kişiden gelen son posta",
              titleEn: "Latest from a person",
              textTr: "[kişi] kişisinden gelen son postayı özetle.",
              textEn: "Summarise the latest mail from [person]."
            },
          {
              titleTr: "Okunmamış kutusu",
              titleEn: "Unread count",
              textTr: "Kaç okunmamış postam var, en yenisi kimden?",
              textEn: "How many unread mails do I have, and who is the newest one from?"
            }
        ]
      },
      {
        id: "toparlanma",
        iconHint: "task",
        labelTr: "Toparlanma",
        labelEn: "Catch-up",
        blurbTr: "Kaçırdığını topla, haftayı kapat.",
        blurbEn: "Catch what you missed, close the week.",
        prompts: [
          {
            titleTr: "Yarının ajandası",
            titleEn: "Tomorrow's agenda",
            textTr: "Yarınki toplantılarımı saatleriyle yaz.",
            textEn: "List tomorrow's meetings with their times."
          },
          {
            titleTr: "Dün ne geldi",
            titleEn: "Yesterday's mail",
            textTr: "Dün gelen postaları gönderen ve konu başlığıyla listele.",
            textEn: "List yesterday's incoming mail with sender and subject."
          },
          {
            titleTr: "Bu haftaki toplantılar",
            titleEn: "This week's meetings",
            textTr: "Bu haftaki toplantılarımı güne göre listele.",
            textEn: "List this week's meetings by day."
          },
          {
            titleTr: "Son gönderdiğim",
            titleEn: "My last sent mail",
            textTr: "Son gönderdiğim postayı ve kime gittiğini göster.",
            textEn: "Show the last mail I sent and who it went to."
          },
          {
            titleTr: "Kimlerle toplantım var",
            titleEn: "Who am I meeting",
            textTr: "Bu hafta kimlerle toplantım var?",
            textEn: "Who am I meeting with this week?"
          },
          {
            titleTr: "Yöneticiye durum notu",
            titleEn: "Note to my manager",
            textTr: "Yöneticime haftalık durum notu yaz: üç başlık, her başlıkta en fazla üç madde.",
            textEn: "Write my manager a weekly status note: three headings, at most three bullets each."
          }
        ]
      },
      {
        id: "yazisma",
        // ⚠️ **YALNIZ LABORATUVARDA** (2026-09-14, istek üzerine: *"TYRO
        // Office'den chatteki Doküman ve Yazışma grubunu kaldır, fazlalık;
        // lab'da kalsın ama chat altında görmeye gerek yok"*). Şerit
        // bestecinin hemen altında ve her açılışta göz önünde; katalogda
        // kalması onu erişilemez yapmıyor, ampul düğmesi bir tık ötede.
        labOnly: true,
        iconHint: "note",
        labelTr: "Yazışma",
        labelEn: "Writing",
        blurbTr: "Yanıt, hatırlatma ve duyuru yaz.",
        blurbEn: "Replies, chasers and announcements.",
        prompts: [
          {
            titleTr: "Yanıt taslağı",
            titleEn: "Reply draft",
            textTr: "[gönderen] kişisinin son postasına kısa bir yanıt taslağı yaz.",
            textEn: "Draft a short reply to the latest mail from [sender]."
          },
          {
            titleTr: "İngilizce teyit",
            titleEn: "Confirmation in English",
            textTr: "[tedarikçi] firmasına İngilizce yaz: [gemi adı] yükleme tarihini teyit etsinler.",
            textEn: "Write to [supplier] in English asking them to confirm the loading date for [vessel name]."
          },
          {
            titleTr: "Nazik hatırlatma",
            titleEn: "Polite chaser",
            textTr: "[firma] firmasına [konu] için nazik bir hatırlatma yaz.",
            textEn: "Write a polite chaser to [company] about [subject]."
          },
          {
            titleTr: "Doküman gönder",
            titleEn: "Send a document",
            textTr: "Şu dokümanı [kişi maili] adresine ek olarak gönder: [doküman bağlantısı]",
            textEn: "Send this document as an attachment to [recipient mail]: [document link]"
          },
          {
            titleTr: "Ekibe duyuru",
            titleEn: "Tell the team",
            textTr: "[gemi adı] tahliye programını duyuran kısa bir mail yaz: [program]",
            textEn: "Write a short mail announcing the discharge schedule for [vessel name]: [schedule]"
          }
        ]
      },
      {
        id: "dokuman",
        // ⚠️ **YALNIZ LABORATUVARDA** (2026-09-14, istek üzerine: *"TYRO
        // Office'den chatteki Doküman ve Yazışma grubunu kaldır, fazlalık;
        // lab'da kalsın ama chat altında görmeye gerek yok"*). Şerit
        // bestecinin hemen altında ve her açılışta göz önünde; katalogda
        // kalması onu erişilemez yapmıyor, ampul düğmesi bir tık ötede.
        labOnly: true,
        iconHint: "document",
        labelTr: "Doküman",
        labelEn: "Documents",
        blurbTr: "Sözleşme, evrak ve ekleri okut.",
        blurbEn: "Get contracts, paperwork and attachments read.",
        prompts: [
          {
            titleTr: "Taraflar ve tutar",
            titleEn: "Parties and amount",
            textTr: "Şu sözleşmenin taraflarını, miktarını ve fiyatını yaz: [doküman bağlantısı]",
            textEn: "Give me the parties, quantity and price of this contract: [document link]"
          },
          {
            titleTr: "Demuraj maddesi",
            titleEn: "Demurrage clause",
            textTr: "Bu sözleşmedeki demuraj maddesini bul ve sade dille açıkla: [doküman bağlantısı]",
            textEn: "Find the demurrage clause in this contract and explain it in plain language: [document link]"
          },
          {
            titleTr: "Vade ve teslim",
            titleEn: "Payment and delivery",
            textTr: "Bu sözleşmede vade ve teslim şekli ne? [doküman bağlantısı]",
            textEn: "What are the payment term and delivery terms in this contract? [document link]"
          },
          {
            titleTr: "Ekteki dosyayı özetle",
            titleEn: "Summarise the attachment",
            textTr: "[tedarikçi] firmasından gelen son postanın ekini yarım sayfada özetle.",
            textEn: "Summarise the attachment on the latest mail from [supplier] in half a page."
          },
          {
            titleTr: "Evrak listesi",
            titleEn: "Paperwork list",
            textTr: "[gemi adı] için postayla gelen evrakları listele.",
            textEn: "List the paperwork that arrived by mail for [vessel name]."
          }
        ]
      }
    ]
  },
  trader: {
    starters: [
      {
        iconHint: "ship",
        titleTr: "Yoldaki gemiler",
        titleEn: "Vessels at sea",
        textTr: "Şu an yolda olan seferleri ve tahliye tarihlerini özetle.",
        textEn: "Summarise the voyages currently at sea and their discharge dates."
      },
      {
        iconHint: "alert",
        titleTr: "Bekleyen ödemeler",
        titleEn: "Pending payments",
        textTr: "Ödemesi bekleyen seferleri bakiyesi en yüksekten listele.",
        textEn: "List the voyages with pending payments, largest balance first."
      },
      {
        iconHint: "money",
        titleTr: "Proje marjı",
        titleEn: "Project margin",
        textTr: "[proje no] projesinin tahmini ve gerçekleşen kârını karşılaştır.",
        textEn: "Compare estimated and realised profit on project [project no]."
      },
      {
        iconHint: "file",
        titleTr: "Bu ayın giderleri",
        titleEn: "This month's costs",
        textTr: "Bu ayın sabit giderlerini şirket ve kategori kırılımıyla özetle.",
        textEn: "Summarise this month's fixed costs by company and category."
      }
    ],
    topics: [
      {
        id: "sefer-takibi",
        iconHint: "ship",
        labelTr: "Sefer Takibi",
        labelEn: "Voyages",
        blurbTr: "Gemiler, milestone tarihleri ve sefer durumu.",
        blurbEn: "Vessels, milestone dates and voyage status.",
        prompts: [
          {
            titleTr: "Gemi nerede",
            titleEn: "Where is the vessel",
            textTr: "[proje no] projesinin gemisi şu an hangi aşamada? Son girilen milestone tarihini de yaz.",
            textEn: "What stage is the vessel on project [project no] at right now? Include the last milestone date entered."
          },
          {
            titleTr: "Yaklaşan tahliyeler",
            titleEn: "Upcoming discharges",
            textTr: "Önümüzdeki 15 gün içinde tahliye limanına varması beklenen seferleri DP-ETA'ya göre sırala.",
            textEn: "Sort the voyages due at the discharge port in the next 15 days by DP-ETA."
          },
          {
            titleTr: "Eksik tarihler",
            titleEn: "Missing dates",
            textTr: "[proje no] seferinde LP-ETA'dan DP-ED'ye kadar hangi milestone tarihleri boş kalmış?",
            textEn: "On voyage [project no], which milestone dates between LP-ETA and DP-ED are still empty?"
          },
          {
            titleTr: "Yüklemedeki gemiler",
            titleEn: "Loading now",
            textTr: "Şu an yüklemede olan seferleri göster: gemi, liman, tonaj ve yükleme başlangıç tarihi.",
            textEn: "Show the voyages currently loading: vessel, port, tonnage and loading start date."
          },
          {
            titleTr: "Demuraj notları",
            titleEn: "Demurrage notes",
            textTr: "Bu ay tahliyesi biten seferlerden demuraj notu girilmiş olanları çıkar, notları da yaz.",
            textEn: "List the voyages that finished discharging this month with demurrage notes, and quote the notes."
          }
        ]
      },
      {
        id: "proje-marj",
        iconHint: "money",
        labelTr: "Proje & Marj",
        labelEn: "Project Margin",
        blurbTr: "Proje marjı, satış-alış fiyatı ve tonaj.",
        blurbEn: "Project margin, sales vs purchase price, tonnage.",
        prompts: [
          {
            titleTr: "Proje özeti",
            titleEn: "Project summary",
            textTr: "[proje no] projesini özetle: ürün, tonaj, satış ve alış birim fiyatı, tahmini kâr.",
            textEn: "Summarise project [project no]: product, tonnage, sales and purchase unit price, estimated profit."
          },
          {
            titleTr: "Tahmini marj",
            titleEn: "Estimated margin",
            textTr: "[proje no] için tahmini satış, alım ve giderden marjı hesapla; ton başına kârı da yaz.",
            textEn: "Work out the margin on [project no] from estimated sales, purchase and expense, and give profit per ton."
          },
          {
            titleTr: "Tahmini × gerçekleşen",
            titleEn: "Estimate vs actual",
            textTr: "[proje no] projesinde tahmini kâr/zarar ile gerçekleşeni karşılaştır, farkı hangi kalemin yarattığını söyle.",
            textEn: "Compare estimated and realised P&L on project [project no] and tell me which line created the gap."
          },
          {
            titleTr: "Zarardaki projeler",
            titleEn: "Loss-making projects",
            textTr: "[mali yıl] döneminde gerçekleşen kâr/zararı eksi olan projeleri en büyük zarardan başlayarak listele.",
            textEn: "List the projects with negative realised P&L in [fiscal year], biggest loss first."
          },
          {
            titleTr: "Segment tonajı",
            titleEn: "Segment tonnage",
            textTr: "[segment] segmentindeki açık projelerin toplam tonajını ve tahmini kârını ver.",
            textEn: "Give the total tonnage and estimated profit of the open projects in the [segment] segment."
          }
        ]
      },
      {
        id: "odeme-takibi",
        iconHint: "alert",
        labelTr: "Ödeme",
        labelEn: "Payments",
        blurbTr: "Bekleyen ödemeler, kalan bakiye ve evrak tarihi.",
        blurbEn: "Pending payments, outstanding balance and document dates.",
        prompts: [
          {
            titleTr: "Bekleyen ödemeler",
            titleEn: "Pending payments",
            textTr: "Ödemesi bekleyen seferleri kalan bakiyesi en yüksekten başlayarak listele.",
            textEn: "List the voyages with a pending payment, largest outstanding balance first."
          },
          {
            titleTr: "Bakiye girilmemiş",
            titleEn: "No balance entered",
            textTr: "Ödeme durumu bekliyor görünen ama kalan bakiyesi hiç girilmemiş seferleri çıkar.",
            textEn: "Pull the voyages marked pending where no outstanding balance has been entered."
          },
          {
            titleTr: "Evrak tarihi geçmiş",
            titleEn: "Overdue document date",
            textTr: "Ödeme evrak tarihi bugünü geçmiş ve hâlâ bekleyen seferleri göster.",
            textEn: "Show the voyages still pending whose payment document date is already past."
          },
          {
            titleTr: "Toplam açık bakiye",
            titleEn: "Total outstanding",
            textTr: "Şu an bekleyen ödemelerin toplam bakiyesi ne kadar, kaç sefere yayılmış?",
            textEn: "How much is outstanding across pending payments right now, and over how many voyages?"
          },
          {
            titleTr: "Projenin ödemesi",
            titleEn: "Payment on a project",
            textTr: "[proje no] projesinin ödeme durumu, kalan bakiyesi ve evrak tarihi ne?",
            textEn: "What is the payment status, outstanding balance and document date on project [project no]?"
          }
        ]
      },
      {
        id: "sabit-giderler",
        iconHint: "file",
        labelTr: "Sabit Giderler",
        labelEn: "Fixed Costs",
        blurbTr: "Fiş hareketleri: şirket, hesap, maliyet merkezi, cari.",
        blurbEn: "Voucher transactions by company, account, cost center and party.",
        prompts: [
          {
            titleTr: "Ayın toplamı",
            titleEn: "Month total",
            textTr: "[ay] ayının sabit gider toplamı ne kadar, şirket bazında dağılımı nasıl?",
            textEn: "What is the fixed-cost total for [month], and how does it split by company?"
          },
          {
            titleTr: "Kategori kırılımı",
            titleEn: "By category",
            textTr: "[ay] ayındaki giderleri kategoriye göre ayır — danışmanlık, seyahat, tanıtım, temsil ve ağırlama.",
            textEn: "Split [month]'s spend by category — consultancy, travel, marketing, entertainment."
          },
          {
            titleTr: "En yüksek fişler",
            titleEn: "Largest vouchers",
            textTr: "[ay] ayının en yüksek tutarlı 10 fiş hareketini şirket, hesap ve cari adıyla ver.",
            textEn: "Give the 10 largest voucher transactions in [month] with company, account and party name."
          },
          {
            titleTr: "Maliyet merkezi",
            titleEn: "By cost center",
            textTr: "[şirket] şirketinin [ay] ayındaki giderlerini maliyet merkezine göre grupla.",
            textEn: "Group [company]'s spend in [month] by cost center."
          },
          {
            titleTr: "Aya göre değişim",
            titleEn: "Month on month",
            textTr: "[ay] ile bir önceki ayın sabit giderlerini karşılaştır, en çok artan kategoriyi söyle.",
            textEn: "Compare fixed costs in [month] with the month before and name the category that grew most."
          }
        ]
      },
      {
        id: "gider-karsilastirma",
        iconHint: "chart",
        labelTr: "Gider Karşılaştırma",
        labelEn: "Cost Variance",
        blurbTr: "Tahmini gideri gerçekleşenin yanına koy.",
        blurbEn: "Estimated expense next to what actually landed.",
        prompts: [
          {
            titleTr: "Kalem kalem fark",
            titleEn: "Line-by-line variance",
            textTr: "[proje no] projesinde tahmini gider ile gerçekleşeni kalem kalem karşılaştır, sapması en büyük üç kalemi işaretle.",
            textEn: "Compare estimated and realised expense line by line on project [project no] and flag the three biggest gaps."
          },
          {
            titleTr: "Bütçeyi aşanlar",
            titleEn: "Over budget",
            textTr: "Gerçekleşen gideri tahmini gideri %20'den fazla aşan projeleri listele.",
            textEn: "List the projects whose realised expense exceeds the estimate by more than 20%."
          },
          {
            titleTr: "Navlun kontrolü",
            titleEn: "Freight check",
            textTr: "[proje no] için ton başına tahmini navlunu ver ve gerçekleşen navlun kayıtlarıyla karşılaştır.",
            textEn: "Give the estimated freight per ton on [project no] and compare it with the realised freight records."
          },
          {
            titleTr: "Gider kırılımı",
            titleEn: "Expense breakdown",
            textTr: "[proje no] tahmini giderini navlun, sigorta, gümrük ve diğer olarak ayır.",
            textEn: "Split the estimated expense of [project no] into freight, insurance, duties and other."
          },
          {
            titleTr: "Tahmin girilmemiş",
            titleEn: "No estimate entered",
            textTr: "Gemi planı olan ama hiç tahmini gider kalemi girilmemiş projeleri çıkar.",
            textEn: "Pull the projects that have a ship plan but no estimated expense lines at all."
          }
        ]
      },
      {
        id: "p-l-butce",
        iconHint: "document",
        labelTr: "P&L & Bütçe",
        labelEn: "P&L & Budget",
        blurbTr: "Mali yıl bazında gerçekleşen ve bütçe.",
        blurbEn: "Realised and budget P&L by fiscal year.",
        prompts: [
          {
            titleTr: "Yılın seyri",
            titleEn: "How the year ran",
            textTr: "[mali yıl] mali yılının gerçekleşen P&L'ini ay ay özetle; en iyi ve en kötü ayı söyle.",
            textEn: "Summarise realised P&L month by month for fiscal year [fiscal year], and name the best and worst month."
          },
          {
            titleTr: "Bütçe farkı",
            titleEn: "Budget variance",
            textTr: "[mali yıl] bütçelenen net P&L ile gerçekleşeni ay ay karşılaştır, sapmanın en büyük olduğu ayı yaz.",
            textEn: "Compare budgeted net P&L with realised month by month for [fiscal year] and name the month with the biggest gap."
          },
          {
            titleTr: "Ciro ve miktar",
            titleEn: "Revenue and volume",
            textTr: "[mali yıl] döneminde aylık ciro ve miktarı ver, ton başına ciroyu da hesapla.",
            textEn: "Give monthly revenue and volume for [fiscal year], and work out revenue per ton."
          },
          {
            titleTr: "EBITDA",
            titleEn: "EBITDA",
            textTr: "[mali yıl] için EBITDA'yı aylık göster ve sabit giderin P&L'i ne kadar aşındırdığını yaz.",
            textEn: "Show monthly EBITDA for [fiscal year] and how much fixed cost ate into P&L."
          },
          {
            titleTr: "İki yılı karşılaştır",
            titleEn: "Compare two years",
            textTr: "24-25 ile 25-26 mali yıllarını P&L, ciro ve miktar olarak karşılaştır.",
            textEn: "Compare fiscal years 24-25 and 25-26 on P&L, revenue and volume."
          }
        ]
      }
    ]
  },
  general: {
    starters: [
      {
        iconHint: "mail",
        titleTr: "Tedarikçiye mail",
        titleEn: "Mail to supplier",
        textTr: "Tedarikçiye [ürün] yüklemesinin geciktiğini bildiren kısa bir İngilizce mail yaz.",
        textEn: "Write a short English mail telling the supplier the [product] shipment is delayed."
      },
      {
        iconHint: "document",
        titleTr: "Maddeyi çevir",
        titleEn: "Translate a clause",
        textTr: "Şu charter party maddesini Türkçeye çevir ve riskli kısmını işaretle: [madde]",
        textEn: "Translate this charter party clause into Turkish and flag the risky part: [clause]"
      },
      {
        iconHint: "search",
        titleTr: "FOB mu CIF mi",
        titleEn: "FOB or CIF",
        textTr: "FOB ile CIF farkını navlun, sigorta ve risk devri üzerinden anlat.",
        textEn: "Explain the difference between FOB and CIF in terms of freight, insurance and risk transfer."
      },
      {
        iconHint: "people",
        titleTr: "Notları aksiyona",
        titleEn: "Notes to actions",
        textTr: "Şu toplantı notlarını karar ve aksiyon listesine çevir: [notlar]",
        textEn: "Turn these meeting notes into a decisions and actions list: [notes]"
      }
    ],
    topics: [
      {
        id: "yazisma",
        iconHint: "mail",
        labelTr: "Yazışma",
        labelEn: "Correspondence",
        blurbTr: "Tedarikçi, armatör, acente ve alıcıya giden mailleri yazdır.",
        blurbEn: "Draft the mails that go to suppliers, owners, agents and buyers.",
        prompts: [
          {
            titleTr: "Gecikme bildirimi",
            titleEn: "Delay notice",
            textTr: "Tedarikçiye [ürün] yüklemesinin [gün] gün geciktiğini bildiren kısa bir İngilizce mail yaz; ilişkiyi germeden yeni yükleme tarihi iste.",
            textEn: "Write a short English mail telling the supplier the [product] loading is [days] days late; ask for a new loading date without straining the relationship."
          },
          {
            titleTr: "Acenteye talimat",
            titleEn: "Instructions to agent",
            textTr: "Gemi acentesine [gemi adı] için yükleme talimatı maili yaz: liman, ürün, miktar ve bizden istenecek evrak listesi.",
            textEn: "Write a loading instruction mail to the agent for [vessel]: port, product, quantity and the list of documents they need from us."
          },
          {
            titleTr: "Varış bildirimi",
            titleEn: "Arrival notice",
            textTr: "Alıcıya [gemi adı] geminin [tarih] tahliye limanına varacağını bildiren, tahliye hazırlığını ve evrak durumunu soran bir mail yaz.",
            textEn: "Write a mail telling the buyer that [vessel] arrives at the discharge port on [date], asking about discharge readiness and document status."
          },
          {
            titleTr: "Teklif maili",
            titleEn: "Offer mail",
            textTr: "[ürün] için [ton] tonluk CIF teklifimizi ileten kısa bir mail yaz: fiyat, teslim dönemi, ödeme şekli ve teklifin geçerlilik süresi.",
            textEn: "Write a short mail conveying our CIF offer for [tonnes] mt of [product]: price, shipment period, payment terms and offer validity."
          }
        ]
      },
      {
        id: "ceviri",
        iconHint: "document",
        labelTr: "Çeviri",
        labelEn: "Translation",
        blurbTr: "Sözleşme, akreditif ve yazışma metinlerini diller arasında çevir.",
        blurbEn: "Move contract, LC and correspondence text between languages.",
        prompts: [
          {
            titleTr: "Charter party maddesi",
            titleEn: "Charter party clause",
            textTr: "Şu charter party maddesini Türkçeye çevir, altına bizim için riskli olan kısmı iki cümleyle yaz: [madde]",
            textEn: "Translate this charter party clause into Turkish, then add two sentences on what is risky for us: [clause]"
          },
          {
            titleTr: "Akreditif şartı",
            titleEn: "LC condition",
            textTr: "Bu akreditif şartını Türkçeye çevir ve hangi evrakın kimden isteneceğini madde madde çıkar: [metin]",
            textEn: "Translate this letter of credit condition into Turkish and list, item by item, which document is required from whom: [text]"
          },
          {
            titleTr: "Sözleşme TR→EN",
            titleEn: "Contract TR→EN",
            textTr: "Şu Türkçe sözleşme maddesini ticari İngilizceye çevir, anlamını ve bağlayıcılığını değiştirme: [madde]",
            textEn: "Translate this Turkish contract clause into commercial English without changing its meaning or its binding force: [clause]"
          },
          {
            titleTr: "Maili İngilizceye",
            titleEn: "Mail into English",
            textTr: "Bu maili İngilizceye çevir; ton resmi kalsın ama cümleler kısa olsun: [mail]",
            textEn: "Translate this mail into English; keep the tone formal but the sentences short: [mail]"
          }
        ]
      },
      {
        id: "ticaret-terimleri",
        iconHint: "search",
        labelTr: "Ticaret Terimleri",
        labelEn: "Trade Terms",
        blurbTr: "Incoterm, laytime, akreditif — terimi işimizin diliyle açıklat.",
        blurbEn: "Incoterms, laytime, LCs — explained in the language of our business.",
        prompts: [
          {
            titleTr: "FOB mu CIF mi",
            titleEn: "FOB or CIF",
            textTr: "FOB ile CIF farkını navlun, sigorta ve risk devri açısından anlat; [ürün] yüklememizde hangisi bizim lehimize olur?",
            textEn: "Explain the difference between FOB and CIF in terms of freight, insurance and risk transfer; which one works in our favour on a [product] shipment?"
          },
          {
            titleTr: "Laytime ve demuraj",
            titleEn: "Laytime and demurrage",
            textTr: "Laytime, demuraj ve despatch nasıl hesaplanır? [gün] günlük laytime üzerinden basit bir örnekle anlat.",
            textEn: "How are laytime, demurrage and despatch calculated? Walk through a simple example based on [days] days of laytime."
          },
          {
            titleTr: "NOR ne zaman",
            titleEn: "When NOR counts",
            textTr: "NOR ne zaman verilir, ne zaman kabul edilmiş sayılır? Kabul edilmezse laytime işlemeye başlar mı?",
            textEn: "When is NOR tendered and when is it deemed accepted? Does laytime start running if it is not accepted?"
          },
          {
            titleTr: "CAD mi akreditif mi",
            titleEn: "CAD or LC",
            textTr: "CAD ile akreditifi ödeme riski açısından karşılaştır; [ülke] alıcısı için hangisini önerirsin?",
            textEn: "Compare CAD and a letter of credit in terms of payment risk; which would you recommend for a buyer in [country]?"
          }
        ]
      },
      {
        id: "sozlesme-evrak",
        iconHint: "file",
        labelTr: "Sözleşme & Evrak",
        labelEn: "Contracts & Docs",
        blurbTr: "Sözleşme metni yazdır, taslağı okut, evrak listesi çıkart.",
        blurbEn: "Draft clauses, read a draft critically, list the paperwork.",
        prompts: [
          {
            titleTr: "Evrak listesi",
            titleEn: "Document list",
            textTr: "[ülke]'ye [ürün] yüklemesinde alıcıya gitmesi gereken evrak listesini çıkar; her evrakın kimden alındığını da yaz.",
            textEn: "List the documents the buyer needs for a [product] shipment to [country], noting who each one comes from."
          },
          {
            titleTr: "Taslağı denetle",
            titleEn: "Review the draft",
            textTr: "Şu satış sözleşmesi taslağını oku ve bizim aleyhimize olabilecek maddeleri gerekçesiyle listele: [metin]",
            textEn: "Read this sales contract draft and list the clauses that could work against us, with the reason for each: [text]"
          },
          {
            titleTr: "Mücbir sebep maddesi",
            titleEn: "Force majeure clause",
            textTr: "[ürün] satış sözleşmesi için mücbir sebep maddesi yaz; liman grevini ve ihracat yasağını da kapsasın.",
            textEn: "Write a force majeure clause for a [product] sales contract that also covers port strikes and export bans."
          },
          {
            titleTr: "Akreditif kontrolü",
            titleEn: "LC checklist",
            textTr: "Akreditif metnini bankaya göndermeden önce kontrol edeceğimiz maddelerden bir kontrol listesi hazırla.",
            textEn: "Build a checklist of what to verify in an LC text before we send it to the bank."
          }
        ]
      },
      {
        id: "rapor-ozet",
        iconHint: "chart",
        labelTr: "Rapor & Özet",
        labelEn: "Reports & Summaries",
        blurbTr: "Notu, mail zincirini ve rakamı yönetimin okuyacağı hâle getir.",
        blurbEn: "Turn notes, mail threads and figures into something management reads.",
        prompts: [
          {
            titleTr: "Yönetim özeti",
            titleEn: "Management summary",
            textTr: "Şu notlardan yönetime gidecek yarım sayfalık bir durum özeti yaz: [notlar]",
            textEn: "Write a half-page status summary for management from these notes: [notes]"
          },
          {
            titleTr: "Rapor iskeleti",
            titleEn: "Report skeleton",
            textTr: "Haftalık gemi operasyon raporu için başlık ve bölüm iskeleti çıkar; her bölümde hangi rakamın duracağını yaz.",
            textEn: "Draw up the headings and section skeleton for a weekly vessel operations report, noting which figure belongs in each section."
          },
          {
            titleTr: "Rakamları yorumla",
            titleEn: "Read the figures",
            textTr: "Şu rakamları operasyon diliyle üç maddede yorumla, tahmin yürütme: [rakamlar]",
            textEn: "Interpret these figures in operational language in three points; do not speculate: [figures]"
          },
          {
            titleTr: "Mail zincirini özetle",
            titleEn: "Summarise the thread",
            textTr: "Bu mail zincirini kimin ne söylediği belli olacak şekilde kronolojik bir özete çevir: [zincir]",
            textEn: "Turn this mail thread into a chronological summary that makes clear who said what: [thread]"
          }
        ]
      }
    ]
  }
}
