// Sends the Depot e-mails through Resend (secret RESEND_API_KEY; optional MAIL_FROM, SITE_URL).
// The caller's own session decides what they may trigger:
//   order_created   — the buyer of the order: "request received" to the buyer, "new request" to the depot managers
//   order_cancelled — the buyer of the order: notice to the depot managers
//   order_decided   — a manager of the order's depot: accepted (with the PDF) or rejected, to the buyer
//   manual_sale     — the seller of the document: the PDF to the buyer
// The PDF is built in the browser and sent here as base64; it is only attached when the caller may read that document.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type L = "ca" | "en" | "it" | "fr" | "de";
const T: Record<string, Record<L, string>> = {
  hello: { ca: "Hola", en: "Hello", it: "Ciao", fr: "Bonjour", de: "Hallo" },
  s_received: { ca: "Hem rebut la teva sol·licitud {n}", en: "We have received your request {n}", it: "Abbiamo ricevuto la tua richiesta {n}", fr: "Nous avons reçu votre demande {n}", de: "Wir haben Ihre Anfrage {n} erhalten" },
  b_received: { ca: "El dipòsit {d} ha rebut la teva sol·licitud. El responsable la revisarà i et confirmarà el total amb l'enviament. Encara no has de pagar res.", en: "The {d} depot has received your request. The manager will review it and confirm the total including shipping. You do not need to pay anything yet.", it: "Il deposito {d} ha ricevuto la tua richiesta. Il responsabile la esaminerà e confermerà il totale con la spedizione. Per ora non devi pagare nulla.", fr: "Le dépôt {d} a reçu votre demande. Le responsable va l'examiner et confirmer le total avec la livraison. Vous n'avez encore rien à payer.", de: "Das Depot {d} hat Ihre Anfrage erhalten. Der Verantwortliche prüft sie und bestätigt den Gesamtbetrag mit Versand. Sie müssen noch nichts bezahlen." },
  s_new: { ca: "Nova sol·licitud {n} al dipòsit {d}", en: "New request {n} for the {d} depot", it: "Nuova richiesta {n} per il deposito {d}", fr: "Nouvelle demande {n} pour le dépôt {d}", de: "Neue Anfrage {n} für das Depot {d}" },
  b_new: { ca: "{b} ha enviat una sol·licitud. Respon-la des de «El meu dipòsit › Comandes» abans del {x}.", en: "{b} has sent a request. Answer it from “My depot › Orders” before {x}.", it: "{b} ha inviato una richiesta. Rispondi da «Il mio deposito › Ordini» entro il {x}.", fr: "{b} a envoyé une demande. Répondez-y depuis « Mon dépôt › Commandes » avant le {x}.", de: "{b} hat eine Anfrage gesendet. Beantworten Sie sie unter „Mein Depot › Bestellungen“ bis {x}." },
  s_cancel: { ca: "Sol·licitud {n} cancel·lada", en: "Request {n} cancelled", it: "Richiesta {n} annullata", fr: "Demande {n} annulée", de: "Anfrage {n} storniert" },
  b_cancel: { ca: "{b} ha cancel·lat la sol·licitud.", en: "{b} has cancelled the request.", it: "{b} ha annullato la richiesta.", fr: "{b} a annulé la demande.", de: "{b} hat die Anfrage storniert." },
  s_accepted: { ca: "Comanda {n} acceptada", en: "Order {n} accepted", it: "Ordine {n} accettato", fr: "Commande {n} acceptée", de: "Bestellung {n} angenommen" },
  b_accepted: { ca: "El dipòsit {d} ha acceptat la teva comanda. T'adjuntem el document {k} amb el total i les dades per pagar.", en: "The {d} depot has accepted your order. Attached is document {k} with the total and the payment details.", it: "Il deposito {d} ha accettato il tuo ordine. In allegato il documento {k} con il totale e i dati per il pagamento.", fr: "Le dépôt {d} a accepté votre commande. Vous trouverez ci-joint le document {k} avec le total et les informations de paiement.", de: "Das Depot {d} hat Ihre Bestellung angenommen. Anbei das Dokument {k} mit dem Betrag und den Zahlungsdaten." },
  s_rejected: { ca: "Sol·licitud {n} no acceptada", en: "Request {n} not accepted", it: "Richiesta {n} non accettata", fr: "Demande {n} non acceptée", de: "Anfrage {n} nicht angenommen" },
  b_rejected: { ca: "El dipòsit {d} no ha pogut acceptar la teva sol·licitud.", en: "The {d} depot could not accept your request.", it: "Il deposito {d} non ha potuto accettare la tua richiesta.", fr: "Le dépôt {d} n'a pas pu accepter votre demande.", de: "Das Depot {d} konnte Ihre Anfrage nicht annehmen." },
  s_sale: { ca: "El teu document {k} — dipòsit {d}", en: "Your document {k} — {d} depot", it: "Il tuo documento {k} — deposito {d}", fr: "Votre document {k} — dépôt {d}", de: "Ihr Dokument {k} — Depot {d}" },
  b_sale: { ca: "T'adjuntem el document {k} de la teva compra al dipòsit {d}, amb el total i les dades per pagar.", en: "Attached is document {k} for your purchase from the {d} depot, with the total and the payment details.", it: "In allegato il documento {k} del tuo acquisto presso il deposito {d}, con il totale e i dati per il pagamento.", fr: "Vous trouverez ci-joint le document {k} de votre achat au dépôt {d}, avec le total et les informations de paiement.", de: "Anbei das Dokument {k} zu Ihrem Kauf beim Depot {d} mit Betrag und Zahlungsdaten." },
  reply: { ca: "Missatge del responsable", en: "Message from the manager", it: "Messaggio del responsabile", fr: "Message du responsable", de: "Nachricht des Verantwortlichen" },
  note: { ca: "Nota", en: "Note", it: "Nota", fr: "Note", de: "Hinweis" },
  pref: { ca: "Preferència de lliurament", en: "Delivery preference", it: "Preferenza di consegna", fr: "Préférence de remise", de: "Lieferwunsch" },
  hand: { ca: "En mà", en: "By hand", it: "A mano", fr: "En main propre", de: "Persönlich" },
  ship: { ca: "Enviament per correu", en: "Shipped by post", it: "Spedizione postale", fr: "Envoi postal", de: "Versand per Post" },
  total: { ca: "Total", en: "Total", it: "Totale", fr: "Total", de: "Gesamt" },
  open: { ca: "Obre-ho a la web", en: "Open it on the site", it: "Apri sul sito", fr: "Ouvrir sur le site", de: "Auf der Website öffnen" },
  foot: { ca: "Correu automàtic del Dipòsit del 9e Léger. Pots respondre aquest correu per escriure a l'altra persona.", en: "Automatic e-mail from the 9e Léger Depot. You can reply to this e-mail to write to the other person.", it: "E-mail automatica del Deposito del 9e Léger. Puoi rispondere a questa e-mail per scrivere all'altra persona.", fr: "E-mail automatique du Dépôt du 9e Léger. Vous pouvez répondre à cet e-mail pour écrire à l'autre personne.", de: "Automatische E-Mail des Depots des 9e Léger. Sie können auf diese E-Mail antworten, um der anderen Person zu schreiben." },
};
const tr = (k: string, lang: string, v: Record<string, string> = {}) => {
  const l = (["ca", "en", "it", "fr", "de"].includes(lang) ? lang : "en") as L;
  return Object.keys(v).reduce((s, x) => s.split("{" + x + "}").join(v[x]), T[k][l]);
};
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const money = (n: unknown, lang: string) => {
  try { return new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(Number(n) || 0); } catch { return (Number(n) || 0).toFixed(2) + " €"; }
};
const day = (d: string, lang: string) => { try { return new Date(d).toLocaleDateString(lang, { day: "2-digit", month: "2-digit", year: "numeric" }); } catch { return d.slice(0, 10); } };
type Line = { desc: string; qty: number; price: number };
function linesHtml(lines: Line[], lang: string, total?: number) {
  const rows = (lines || []).map((l) =>
    `<tr><td style="padding:6px 8px;border-bottom:1px solid #e3e1d8">${esc(l.desc)}</td><td style="padding:6px 8px;border-bottom:1px solid #e3e1d8;text-align:right">× ${esc(l.qty)}</td><td style="padding:6px 8px;border-bottom:1px solid #e3e1d8;text-align:right">${esc(money((Number(l.qty) || 0) * (Number(l.price) || 0), lang))}</td></tr>`).join("");
  const tot = total == null ? "" : `<tr><td colspan="2" style="padding:8px;text-align:right;font-weight:bold">${esc(tr("total", lang))}</td><td style="padding:8px;text-align:right;font-weight:bold">${esc(money(total, lang))}</td></tr>`;
  return `<table style="border-collapse:collapse;width:100%;font-size:14px;margin:12px 0">${rows}${tot}</table>`;
}
function page(lang: string, title: string, body: string, link: string) {
  return `<!doctype html><html><body style="margin:0;background:#f5f4ef;font-family:Georgia,serif;color:#1b2233">
<div style="max-width:560px;margin:0 auto;padding:24px"><div style="height:5px;background:linear-gradient(90deg,#1f3a78 33%,#fff 33% 66%,#b3261e 66%)"></div>
<div style="background:#fff;border:1px solid #d9d8cf;padding:24px"><p style="margin:0 0 4px;color:#1f3a78;font-weight:bold">9e Léger · Dépôt</p>
<h1 style="font-size:20px;margin:0 0 16px;color:#1f3a78">${esc(title)}</h1>${body}
<p style="margin:24px 0 0"><a href="${esc(link)}" style="background:#1f3a78;color:#fff;padding:10px 16px;text-decoration:none;border-radius:3px">${esc(tr("open", lang))}</a></p></div>
<p style="font-size:12px;color:#5a6275">${esc(tr("foot", lang))}</p></div></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  try {
    const key = Deno.env.get("RESEND_API_KEY");
    if (!key) return json({ error: "RESEND_API_KEY is not set" }, 503);
    const from = Deno.env.get("MAIL_FROM") ?? "Dépôt 9e Léger <depot@9e-legere.com>";
    const site = Deno.env.get("SITE_URL") ?? "https://9e-legere.com";
    const url = Deno.env.get("SUPABASE_URL")!;
    const auth = req.headers.get("Authorization") ?? "";
    const user = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") ?? "", { global: { headers: { Authorization: auth } } });
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: u } = await user.auth.getUser();
    const me = u?.user?.id;
    if (!me) return json({ error: "not signed in" }, 401);

    const { event, order_id, doc_id, pdf } = await req.json();
    // reading through the caller's session applies the row-level rules: a row comes back only if they may see it
    const send = async (to: string[], subject: string, html: string, replyTo?: string, attach?: { name: string; b64: string }) => {
      const list = to.filter((x) => x && /@/.test(x));
      if (!list.length) return 0;
      const body: Record<string, unknown> = { from, to: list, subject, html };
      if (replyTo && /@/.test(replyTo)) body.reply_to = replyTo;
      if (attach && attach.b64) body.attachments = [{ filename: attach.name, content: attach.b64 }];
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error("Resend " + r.status + ": " + (await r.text()).slice(0, 300));
      return list.length;
    };
    const keeperMails = async (depot: string) => {
      const { data: ks } = await admin.from("depot_keepers").select("profile_id").eq("depot_id", depot);
      const ids = (ks ?? []).map((k: { profile_id: string }) => k.profile_id);
      if (!ids.length) return [] as string[];
      const { data: ps } = await admin.from("profiles").select("email").in("id", ids);
      return (ps ?? []).map((p: { email: string }) => p.email).filter(Boolean);
    };
    const pdfName = (n: string) => String(n).replace(/[^\w.-]+/g, "_") + ".pdf";
    let sent = 0;

    if (event === "order_created" || event === "order_cancelled" || event === "order_decided") {
      const { data: o } = await user.from("depot_orders").select("*").eq("id", order_id).maybeSingle();
      if (!o) return json({ error: "order not found" }, 404);
      const lang = o.lang || "en", b = o.buyer || {}, bName = [b.name, b.nom_guerre ? `« ${b.nom_guerre} »` : ""].filter(Boolean).join(" ");
      const total = (o.lines || []).reduce((s: number, l: Line) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0);
      const extra = (o.note ? `<p><b>${esc(tr("note", lang))}:</b> ${esc(o.note)}</p>` : "") +
        `<p><b>${esc(tr("pref", lang))}:</b> ${esc(tr(o.pref_delivery === "ship" ? "ship" : "hand", lang))}${o.address ? " · " + esc(o.address) : ""}</p>`;
      if (event === "order_created") {
        if (o.buyer_id !== me) return json({ error: "forbidden" }, 403);
        sent += await send([b.email], tr("s_received", lang, { n: o.number }),
          page(lang, tr("s_received", lang, { n: o.number }), `<p>${esc(tr("hello", lang))} ${esc(b.name || "")},</p><p>${esc(tr("b_received", lang, { d: o.depot_name }))}</p>${linesHtml(o.lines, lang, total)}${extra}`, site + "/#depot-comandes"));
        sent += await send(await keeperMails(o.depot_id), tr("s_new", lang, { n: o.number, d: o.depot_name }),
          page(lang, tr("s_new", lang, { n: o.number, d: o.depot_name }), `<p>${esc(tr("b_new", lang, { b: bName, x: day(o.expires_at, lang) }))}</p>${linesHtml(o.lines, lang, total)}${extra}`, site + "/#depot-ordres"), b.email);
      } else if (event === "order_cancelled") {
        if (o.buyer_id !== me || o.status !== "cancelled") return json({ error: "forbidden" }, 403);
        sent += await send(await keeperMails(o.depot_id), tr("s_cancel", lang, { n: o.number }),
          page(lang, tr("s_cancel", lang, { n: o.number }), `<p>${esc(tr("b_cancel", lang, { b: bName }))}</p>${linesHtml(o.lines, lang)}`, site + "/#depot-ordres"), b.email);
      } else {
        const { data: canDecide } = await user.rpc("is_keeper", { d: o.depot_id });
        const { data: isAdm } = await user.rpc("is_admin");
        if (!canDecide && !isAdm) return json({ error: "forbidden" }, 403);
        const reply = o.reply ? `<p style="border-left:3px solid #1f3a78;padding-left:10px"><b>${esc(tr("reply", lang))}:</b> ${esc(o.reply)}</p>` : "";
        if (o.status === "accepted") {
          const { data: doc } = await user.from("depot_docs").select("*").eq("id", o.doc_id).maybeSingle();
          if (!doc) return json({ error: "document not found" }, 404);
          sent += await send([b.email], tr("s_accepted", lang, { n: o.number }),
            page(lang, tr("s_accepted", lang, { n: o.number }), `<p>${esc(tr("hello", lang))} ${esc(b.name || "")},</p><p>${esc(tr("b_accepted", lang, { d: o.depot_name, k: doc.number }))}</p>${linesHtml(doc.lines, lang, Number(doc.total))}${reply}`, site + "/#depot-comandes"),
            (doc.seller || {}).email || u.user.email, pdf ? { name: pdfName(doc.number), b64: pdf } : undefined);
        } else if (o.status === "rejected") {
          sent += await send([b.email], tr("s_rejected", lang, { n: o.number }),
            page(lang, tr("s_rejected", lang, { n: o.number }), `<p>${esc(tr("hello", lang))} ${esc(b.name || "")},</p><p>${esc(tr("b_rejected", lang, { d: o.depot_name }))}</p>${reply}${linesHtml(o.lines, lang)}`, site + "/#depot-comandes"), u.user.email);
        }
      }
    } else if (event === "manual_sale") {
      const { data: doc } = await user.from("depot_docs").select("*").eq("id", doc_id).maybeSingle();
      if (!doc || doc.seller_id !== me) return json({ error: "forbidden" }, 403);
      const lang = doc.lang || "en", b = doc.buyer || {};
      sent += await send([b.email], tr("s_sale", lang, { k: doc.number, d: doc.depot_name }),
        page(lang, tr("s_sale", lang, { k: doc.number, d: doc.depot_name }), `<p>${esc(tr("hello", lang))} ${esc(b.name || "")},</p><p>${esc(tr("b_sale", lang, { k: doc.number, d: doc.depot_name }))}</p>${linesHtml(doc.lines, lang, Number(doc.total))}`, site + "/#depot-comandes"),
        (doc.seller || {}).email || u.user.email, pdf ? { name: pdfName(doc.number), b64: pdf } : undefined);
    } else return json({ error: "unknown event" }, 400);

    return json({ sent });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
