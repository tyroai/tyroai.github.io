/**
 * DEMO: aynı seferler, başka sektörün yükü. TAMAMEN KURGU. Başlıktaki veri seti seçici bütün tyro uygulamalarında ortaktır
 * (`@tyro/world/datasets.js`); burada yükün, alıcının ve satıcının adı, geminin yükü ve günlük demurajı değişir. Limanlar,
 * tarihler, gemiler ve ton başına bedeller aynı kalır; tahliye hızı yükle birlikte büyür, yani bütün süreler her sette tutar.
 */
import { datasetId } from "@tyro/world/datasets.js"

const SET = datasetId()
const SLOTS = ["SODA ASH", "KAOLIN", "BENTONITE", "TALC", "BARITE", "FELDSPAR", "ILMENITE", "ZIRCON SAND", "WHITE CEMENT", "CLINKER", "WOOD PELLETS", "GLAZE FRIT", "CERAMIC PIGMENT", "COBALT OXIDE"]

/** Her yuva: [ad, Türkçesi, açık ad, aile, rengi] · alıcı ve satıcıların işi (kök ad ve şirket türü sabit) */
const SETS = {
  "beyaz-esya": {
    goods: [
      ["SHREDDED SCRAP", "Parçalanmış hurda", "Steel scrap, shredded", "Metals", "#8f949d"], ["ENAMEL CLAY", "Emaye kili", "Enamel clay, washed", "Enamel", "#efe3d0"],
      ["GLASS CULLET", "Cam kırığı", "Glass cullet, clear", "Glass", "#cfe6e2"], ["CALCITE FILLER", "Kalsit dolgu", "Calcite filler, micronised", "Plastics", "#eef0ee"],
      ["IRON ORE PELLETS", "Demir cevheri peleti", "Iron ore pellets", "Metals", "#9b6a5b"], ["PERLITE", "Perlit", "Perlite, expanded grade", "Insulation", "#e9e7df"],
      ["SPONGE IRON", "Sünger demir", "Sponge iron, briquetted", "Metals", "#6f737d"], ["COPPER CONCENTRATE", "Bakır konsantresi", "Copper concentrate", "Metals", "#b9855c"],
      ["RECYCLED BOARD", "Geri kazanılmış karton", "Recycled board, baled", "Packaging", "#cdb08a"], ["SILICA SAND", "Silis kumu", "Silica sand", "Glass", "#eadfc3"],
      ["PALLET TIMBER", "Palet kerestesi", "Pallet timber, dried", "Packaging", "#c79a68"],
      ["ENAMEL FRIT", "Emaye friti", "Enamel frit, white", "Enamel", "#cfdcd8"], ["COMPRESSOR PARTS", "Kompresör parçası", "Compressor parts, crated", "Parts", "#8a97a8"],
      ["CONTROL BOARDS", "Kontrol kartı", "Control boards, boxed", "Electronics", "#3f8f6b"],
    ],
    buyers: ["APPLIANCE WORKS", "COOLER & RANGE", "HOME APPLIANCE", "COLDROOM", "BEYAZ ESYA", "WASHER PARTS", "RANGE COOKER", "COMPRESSOR WORKS", "LINEA BLANCA", "HORNOS", "DISHWASHER", "FRIDGE & FREEZER"],
    sellers: ["METAL RECOVERY", "ENAMEL CLAY", "IRON & REDUCTION", "SILICA", "BOARD RECOVERY", "ORE & FIBRE", "GLASS & FILLER", "TIMBER", "COPPER", "PERLIT MADENCILIK"],
  },
  teknoloji: {
    goods: [
      ["BORAX", "Boraks", "Borax, technical", "Glass", "#eef1f4"], ["MANGANESE ORE", "Manganez cevheri", "Manganese ore, battery grade", "Battery", "#5f5a63"],
      ["FIBRE SAND", "Fiber kumu", "Fibre sand, high purity", "Optics", "#efe6cf"], ["GRAPHITE FINES", "Grafit tozu", "Graphite fines", "Battery", "#4d5059"],
      ["PHOSPHATE ROCK", "Fosfat kayası", "Phosphate rock, battery feed", "Battery", "#cbb894"], ["LITHIUM CLAY", "Lityum kili", "Lithium clay", "Battery", "#dcd3c4"],
      ["CHROME ORE", "Krom cevheri", "Chrome ore, lumpy", "Metals", "#6a6e7a"], ["SPODUMENE", "Spodümen", "Spodumene concentrate", "Battery", "#d8e0cf"],
      ["ANHYDRITE", "Anhidrit", "Anhydrite, screened", "Data centre floors", "#e6e4e1"], ["BAUXITE", "Boksit", "Bauxite, washed", "Metals", "#bf7f5e"],
      ["CRATE TIMBER", "Sandık kerestesi", "Crate timber, dried", "Packaging", "#c79a68"],
      ["DISPLAY GLASS", "Ekran camı", "Display glass, sheets", "Glass", "#bcd8e6"], ["BATTERY FOIL", "Batarya folyosu", "Battery foil, rolls", "Battery", "#c98a55"],
      ["MEMORY MODULES", "Bellek modülü", "Memory modules, trays", "Electronics", "#3f8f6b"],
    ],
    buyers: ["CIRCUIT WORKS", "BATTERY CELL", "DISPLAY GLASS", "DATA HALL", "TEKNOLOJI", "FIBRE OPTICS", "SERVER RACKS", "SEMI MATERIALS", "ELECTRONICA", "PANTALLAS", "CLOUD CAMPUS", "CABLE & CELL"],
    sellers: ["BORON WORKS", "MANGANESE", "CHROME", "BAUXITE", "ANHYDRITE", "PHOSPHATE", "GRAPHITE & SAND", "TIMBER", "LITHIUM", "LITYUM MADENCILIK"],
  },
  tarim: {
    goods: [
      ["COMPOUND FERTILISER", "Kompoze gübre", "Compound fertiliser, granular", "Fertiliser", "#d7dbe0"], ["SOYBEAN HULLS", "Soya kabuğu", "Soybean hull pellets", "Feed", "#cfae78"],
      ["CASTOR MEAL", "Hint yağı küspesi", "Castor meal, organic", "Fertiliser", "#9a8064"], ["SESAME MEAL", "Susam küspesi", "Sesame meal", "Feed", "#d6c19a"],
      ["PHOSPHATE ROCK", "Fosfat kayası", "Phosphate rock", "Fertiliser", "#cbb894"], ["FIELD GYPSUM", "Tarla alçısı", "Field gypsum", "Soil", "#ecebe6"],
      ["WHITE CORN", "Beyaz mısır", "White corn, grade 1", "Grain", "#f0e2b6"], ["SEED BARLEY", "Tohumluk arpa", "Seed barley, certified", "Seed", "#dcb984"],
      ["AMMONIUM SULPHATE", "Amonyum sülfat", "Ammonium sulphate", "Fertiliser", "#eef0f2"], ["FIELD LIME", "Tarım kireci", "Field lime", "Soil", "#dcdcd8"],
      ["STRAW PELLETS", "Saman peleti", "Straw pellets", "Feed", "#d1a95f"],
      ["DRIP PIPE", "Damla sulama borusu", "Drip pipe, coils", "Irrigation", "#5d6470"], ["MICRO NUTRIENTS", "Mikro besin", "Micro nutrients, bags", "Fertiliser", "#7fae5f"],
      ["VEGETABLE SEED", "Sebze tohumu", "Vegetable seed, tins", "Seed", "#d98f4e"],
    ],
    buyers: ["GROWERS UNION", "FEED MILLS", "FARM INPUTS", "DRYLAND FARMS", "TARIM", "FIELD & FEED", "GRAIN MERCHANTS", "PLANTATION SUPPLY", "AGRICOLA", "CAMPOS", "PASTURES", "GRAIN & VINE"],
    sellers: ["FERTILISER", "SOY PROCESSING", "GRAIN", "FIELD LIME", "NUTRIENTS", "PHOSPHATE", "MEAL & SEED", "STRAW", "SEED", "TARIM URUNLERI"],
  },
  otomotiv: {
    goods: [
      ["STEEL SCRAP", "Çelik hurdası", "Steel scrap, heavy", "Metals", "#8f949d"], ["FOUNDRY CLAY", "Döküm kili", "Foundry clay", "Foundry", "#e2d2ba"],
      ["FOUNDRY BENTONITE", "Döküm bentoniti", "Bentonite, foundry grade", "Foundry", "#cfb188"], ["TYRE TALC", "Lastik talkı", "Talc, tyre grade", "Tyres", "#e2eadf"],
      ["FRICTION BARITE", "Balata bariti", "Barite, friction grade", "Brakes", "#d9cbb6"], ["GLASS SAND", "Cam kumu", "Glass sand, low iron", "Glass", "#eadfc3"],
      ["CHROME ORE", "Krom cevheri", "Chrome ore, lumpy", "Metals", "#6a6e7a"], ["SYNTHETIC RUBBER", "Sentetik kauçuk", "Synthetic rubber, baled", "Tyres", "#57534f"],
      ["MILL SCALE", "Tufal", "Mill scale", "Metals", "#70747c"], ["FOUNDRY SAND", "Döküm kumu", "Foundry sand", "Foundry", "#d8c6a0"],
      ["CRATE TIMBER", "Sandık kerestesi", "Crate timber, dried", "Packaging", "#c79a68"],
      ["BRAKE DISCS", "Fren diski", "Brake discs, pallets", "Brakes", "#8f949d"], ["WIRING HARNESS", "Kablo demeti", "Wiring harness, crates", "Electrics", "#c9793d"],
      ["SENSOR KITS", "Sensör seti", "Sensor kits, boxed", "Electronics", "#3f8f6b"],
    ],
    buyers: ["AXLE WORKS", "ENGINE CASTINGS", "TYRE", "BRAKE & CLUTCH", "OTOMOTIV", "GEARBOX", "BODY PANELS", "WHEEL & TYRE", "AUTOPARTES", "FRENOS", "CHASSIS", "TRUCK PARTS"],
    sellers: ["METAL RECOVERY", "FOUNDRY CLAY", "CHROME", "FOUNDRY SAND", "MILL SUPPLY", "BARITE & SCALE", "FOUNDRY MINERALS", "TIMBER", "ELASTOMER", "KUM MADENCILIK"],
  },
  "gida-icecek": {
    goods: [
      ["MILLING WHEAT", "Değirmenlik buğday", "Milling wheat, 12.5%", "Grain", "#dfb873"], ["CORN GLUTEN FEED", "Mısır gluteni", "Corn gluten feed", "Feed", "#d8a94c"],
      ["ROCK SALT", "Kaya tuzu", "Rock salt, food grade", "Salt", "#f1f2f4"], ["BROKEN RICE", "Kırık pirinç", "Broken rice", "Grain", "#f3eedf"],
      ["CAROB PULP", "Keçiboynuzu", "Carob pulp, kibbled", "Ingredients", "#7d5638"], ["SEA SALT", "Deniz tuzu", "Sea salt, coarse", "Salt", "#eef2f5"],
      ["WHITE CORN", "Beyaz mısır", "White corn, grade 1", "Grain", "#f0e2b6"], ["SULTANAS", "Kuru üzüm", "Sultanas, cartons", "Dried fruit", "#8a5a34"],
      ["MALTING BARLEY", "Maltlık arpa", "Malting barley", "Grain", "#dcb984"], ["CASSAVA PULP", "Manyok posası", "Cassava pulp, dried", "Feed", "#e8ddc6"],
      ["OAT PELLETS", "Yulaf peleti", "Oat hull pellets", "Feed", "#c9a368"],
      ["GLASS JARS", "Cam kavanoz", "Glass jars, pallets", "Packaging", "#c4dfdb"], ["COCOA BUTTER", "Kakao yağı", "Cocoa butter, cartons", "Ingredients", "#e3c27c"],
      ["VANILLA BEANS", "Vanilya", "Vanilla beans, tins", "Ingredients", "#5b4032"],
    ],
    buyers: ["BREAD & NOODLE", "FLOUR MILLS", "SNACK FOODS", "BREWING", "GIDA", "MALT & GRAIN", "OATS", "BISCUIT", "MOLINOS", "CONFITERIA", "CREAMERY", "BOTTLING"],
    sellers: ["GRAIN", "CORN REFINING", "GRAIN", "CASSAVA", "MALT", "CAROB & BARLEY", "SALT & RICE", "OAT", "DRIED FRUIT", "TUZ SANAYI"],
  },
  saglik: {
    goods: [
      ["SODIUM BICARBONATE", "Sodyum bikarbonat", "Sodium bicarbonate, pharma", "Excipients", "#f2f4f6"], ["PHARMA KAOLIN", "İlaç kaolini", "Kaolin, pharma grade", "Excipients", "#efe6d8"],
      ["MEDICAL SALT", "Medikal tuz", "Medical salt", "Solutions", "#f1f2f4"], ["PHARMA TALC", "İlaç talkı", "Talc, pharma grade", "Excipients", "#e2eadf"],
      ["CALCIUM PHOSPHATE", "Kalsiyum fosfat", "Calcium phosphate", "Excipients", "#ece8df"], ["VIAL SAND", "Flakon kumu", "Vial glass sand", "Glass", "#eadfc3"],
      ["CORN STARCH", "Mısır nişastası", "Corn starch, pharma", "Excipients", "#f6f3ea"], ["LACTOSE", "Laktoz", "Lactose, milled", "Excipients", "#f4efe2"],
      ["MEDICAL GYPSUM", "Medikal alçı", "Medical gypsum", "Orthopaedics", "#eceae6"], ["GLASS SAND", "Cam kumu", "Glass sand, low iron", "Glass", "#e4d6b4"],
      ["FLUFF PULP", "Hijyen selülozu", "Fluff pulp, bales", "Hygiene", "#f3f1ec"],
      ["GLASS VIALS", "Cam flakon", "Glass vials, trays", "Glass", "#c9e0e6"], ["SYRINGE PARTS", "Şırınga parçası", "Syringe parts, sterile", "Devices", "#8fb3cf"],
      ["DIAGNOSTIC KITS", "Tanı kiti", "Diagnostic kits, chilled", "Diagnostics", "#8a6fc4"],
    ],
    buyers: ["TABLET WORKS", "VIAL & AMPOULE", "HYGIENE", "ORTHOPAEDIC", "SAGLIK", "BANDAGE", "WARD SUPPLIES", "GLOVE & VIAL", "FARMACEUTICA", "LABORATORIOS", "SALINE", "CLINIC SUPPLY"],
    sellers: ["SODIUM WORKS", "PHARMA KAOLIN", "STARCH", "GLASS SAND", "GYPSUM", "PHOSPHATE & GYPSUM", "TALC & SALT", "PULP", "LACTOSE", "CAM KUMU"],
  },
}
const now = SETS[SET]

/** Kararlar her sette ayrı durur */
export const setKey = (key) => (now ? `${key}.${SET}` : key)
/** Yuvadaki yükün bu setteki adı */
export const good = (slot) => now?.goods[SLOTS.indexOf(slot)]?.[0] ?? slot
/** Ürün tablosu: bedel aralığı ve kayıt kodu yuvanın, adı setin */
export const dressGoods = (table) => (now ? Object.fromEntries(Object.entries(table).map(([slot, p]) => { const [name, , full, family] = now.goods[SLOTS.indexOf(slot)]; return [name, { ...p, name: full, l1: "Cargo", l2: family, l3: full.split(",")[0] }] })) : table)
/** "Shredded Scrap" → { tr, tone }: anasayfanın sözlüğü ve ambarın rengi */
const title = (s) => s.toLowerCase().replace(/(^|\s)\w/g, (c) => c.toUpperCase())
export const CARGO = Object.fromEntries((now?.goods ?? []).map(([name, tr, , , tone]) => [title(name), { tr, tone }]))

const BUYER = [["HALCYON", "INC."], ["PALAWAN", "CO."], ["SIAM LANTERN", "LTD"], ["NAMIB", "(PTY) LTD"], ["TYRO", "SANAYI A.S."], ["TIDEMARK", "SP. Z O.O."], ["MERSEY HEARTH", "LTD"], ["STRAITS", "SDN BHD"], ["CORDILLERA", "S.A.C."], ["AZAHAR", "S.L."], ["LOUGHVALE", "LTD"], ["KAROO", "(PTY) LTD"]]
const SELLER = [["SALTFLAT", "CO."], ["WHITECLAY RIVER", "LLC"], ["DUNE SANDS", "(PTY) LTD"], ["RED DELTA", "JSC"], ["NORDSTRAND", "A/S"], ["ATLAS", "SARL"], ["INDUS", "LTD"], ["BOREAL", "SIA"], ["SWANSHORE", "PTY LTD"], ["MERCAN", "A.S."], ["KESTANE", "A.S."], ["HANBIT", "CO."], ["QINLING", "LTD"]]
const join = (heads, mid) => heads.map(([a, b], i) => `${a} ${mid[i]} ${b}`)
export const dressBuyers = (list) => (now ? join(BUYER, now.buyers) : list)
/** Son üç satıcının işi, gemi dışı yüklerin adıdır */
export const dressSellers = (list) => (now ? join(SELLER, [...now.sellers, ...now.goods.slice(-3).map((g) => g[0])]) : list)
/** Yükü bölünen seferlerin ikinci alıcısı: aynı ülkenin alıcısıyla aynı iş */
export const second = (name) => (now ? { MINDORO: `MINDORO ${now.buyers[1]} CORP.`, VISTULA: `VISTULA ${now.buyers[5]} SP. Z O.O.`, "CHAO LAYAN": `CHAO LAYAN ${now.buyers[2]} LTD` }[["MINDORO", "VISTULA", "CHAO LAYAN"].find((k) => name.startsWith(k))] ?? name : name)
/** Çimento adını taşıyan pazar öteki setlerde "Bulk" olur */
export const market = (name) => (now ? name.replace("Cement", "Bulk") : name)
export const marketKeys = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [market(k), v]))

/** Setin ölçeği: [gemi yükü, günlük demuraj]. Gemiden gemiye birkaç puan oynar; aynı geminin iki partisi aynı çarpanı alır. */
const SCALE = { "beyaz-esya": [0.86, 1.12], teknoloji: [0.58, 1.31], tarim: [1.18, 0.94], otomotiv: [0.92, 1.21], "gida-icecek": [1.07, 0.88], saglik: [0.43, 1.17] }[SET]
const swing = (name) => 1 + (([...`${SET}${name}`].reduce((a, c) => a + c.charCodeAt(0), 0) % 9) - 4) * 0.015
export const loaded = (name, tons) => (SCALE ? Math.round(tons * SCALE[0] * swing(name) * 10) / 10 : tons)
export const callOf = (name, call) => (SCALE && call ? { ...call, ...(call.perDay && { perDay: Math.round(call.perDay * SCALE[0] * swing(name)) }), ...(call.rate && { rate: Math.round((call.rate * SCALE[1] * swing(name)) / 50) * 50 }) } : call)
