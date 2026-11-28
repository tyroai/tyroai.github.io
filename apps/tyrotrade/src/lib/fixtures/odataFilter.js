/**
 * Örnek veri modu için küçük bir OData `$filter` değerlendiricisi.
 *
 * Uygulamanın gerçekten kullandığı kalıpları kapsar: `eq ne gt ge lt le`,
 * `and or not`, parantez, `contains/startswith/endswith`, `null`,
 * `Microsoft.Dynamics.CRM.In(PropertyName='f',PropertyValues=[...])`.
 * Tanımadığı bir şeyde `UnsupportedFilter` atar; çağıran o zaman satırları
 * süzmeden döner ve uyarı yazar. Belge: docs/testing.md → "Örnek veri modu".
 */

export class UnsupportedFilter extends Error {}

function tokenize(src) {
  const tokens = []
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (/\s/.test(c)) {
      i++
    } else if (c === "'") {
      let s = ""
      i++
      while (i < src.length) {
        if (src[i] === "'" && src[i + 1] === "'") {
          s += "'"
          i += 2
        } else if (src[i] === "'") {
          i++
          break
        } else {
          s += src[i++]
        }
      }
      tokens.push({ t: "str", v: s })
    } else if ("(),[]=".includes(c)) {
      tokens.push({ t: c })
      i++
    } else {
      let w = ""
      while (i < src.length && !/[\s(),[\]=']/.test(src[i])) w += src[i++]
      tokens.push({ t: "word", v: w })
    }
  }
  return tokens
}

const COMPARE = new Set(["eq", "ne", "gt", "ge", "lt", "le"])
const FUNCS = new Set(["contains", "startswith", "endswith"])

function literal(word) {
  if (word === "null") return null
  if (word === "true") return true
  if (word === "false") return false
  if (/^-?\d+(\.\d+)?$/.test(word)) return Number(word)
  // Tırnaksız tarih, tarih-saat ve GUID olduğu gibi metin kalır.
  return word
}

/** `$filter` metnini satır → boolean işlevine çevirir. */
export function compileFilter(src) {
  const tokens = tokenize(src)
  let p = 0
  const peek = () => tokens[p]
  const next = () => tokens[p++]
  const expect = (t) => {
    const tok = next()
    if (!tok || tok.t !== t) throw new UnsupportedFilter(`beklenen ${t}: ${src}`)
    return tok
  }
  const isWord = (v) => peek()?.t === "word" && peek().v.toLowerCase() === v

  function value() {
    const tok = next()
    if (!tok) throw new UnsupportedFilter(src)
    if (tok.t === "str") return { lit: tok.v }
    if (tok.t === "word") {
      const lit = literal(tok.v)
      const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tok.v)
      if (lit !== tok.v || guid || /^[\d-]/.test(tok.v)) return { lit }
      return { field: tok.v }
    }
    throw new UnsupportedFilter(src)
  }

  function primary() {
    const tok = peek()
    if (!tok) throw new UnsupportedFilter(src)
    if (tok.t === "(") {
      next()
      const e = orExpr()
      expect(")")
      return e
    }
    if (isWord("not")) {
      next()
      const e = primary()
      return (row) => !e(row)
    }
    if (tok.t === "word" && FUNCS.has(tok.v.toLowerCase())) {
      const fn = next().v.toLowerCase()
      expect("(")
      const a = value()
      expect(",")
      const b = value()
      expect(")")
      return (row) => {
        const x = String(resolve(a, row) ?? "").toLowerCase()
        const y = String(resolve(b, row) ?? "").toLowerCase()
        if (fn === "contains") return x.includes(y)
        if (fn === "startswith") return x.startsWith(y)
        return x.endsWith(y)
      }
    }
    if (tok.t === "word" && /^Microsoft\.Dynamics\.CRM\.In$/i.test(tok.v)) {
      next()
      expect("(")
      let field = null
      let values = []
      while (peek() && peek().t !== ")") {
        const key = expect("word").v
        expect("=")
        if (key === "PropertyName") field = expect("str").v
        else if (key === "PropertyValues") {
          expect("[")
          while (peek() && peek().t !== "]") {
            const v = next()
            if (v.t === "str") values.push(v.v)
            else if (v.t === "word") values.push(literal(v.v))
            if (peek()?.t === ",") next()
          }
          expect("]")
        } else throw new UnsupportedFilter(src)
        if (peek()?.t === ",") next()
      }
      expect(")")
      const set = new Set(values.map((v) => String(v).toLowerCase()))
      return (row) => set.has(String(row[field] ?? "").toLowerCase())
    }
    const left = value()
    const op = next()
    if (!op || op.t !== "word" || !COMPARE.has(op.v.toLowerCase())) throw new UnsupportedFilter(src)
    const right = value()
    const o = op.v.toLowerCase()
    return (row) => compare(resolve(left, row), o, resolve(right, row))
  }

  function andExpr() {
    let e = primary()
    while (isWord("and")) {
      next()
      const a = e
      const b = primary()
      e = (row) => a(row) && b(row)
    }
    return e
  }

  function orExpr() {
    let e = andExpr()
    while (isWord("or")) {
      next()
      const a = e
      const b = andExpr()
      e = (row) => a(row) || b(row)
    }
    return e
  }

  const fn = orExpr()
  if (p !== tokens.length) throw new UnsupportedFilter(src)
  return fn
}

function resolve(operand, row) {
  return "lit" in operand ? operand.lit : row[operand.field]
}

const DATE = /^\d{4}-\d{2}-\d{2}/

function compare(a, op, b) {
  if (op === "eq" || op === "ne") {
    const same =
      a === null || a === undefined || b === null || b === undefined
        ? (a ?? null) === (b ?? null)
        : DATE.test(String(a)) && DATE.test(String(b))
          ? Date.parse(a) === Date.parse(b)
          : String(a).toLowerCase() === String(b).toLowerCase()
    return op === "eq" ? same : !same
  }
  if (a === null || a === undefined || b === null || b === undefined) return false
  let x = a
  let y = b
  if (DATE.test(String(a)) && DATE.test(String(b))) {
    x = Date.parse(a)
    y = Date.parse(b)
  } else if (typeof a === "number" || typeof b === "number") {
    x = Number(a)
    y = Number(b)
  }
  if (op === "gt") return x > y
  if (op === "ge") return x >= y
  if (op === "lt") return x < y
  return x <= y
}
