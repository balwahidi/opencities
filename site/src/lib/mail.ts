import type { Text } from "./language.ts";
import { dirOf } from "./language.ts";

export const safe = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
// Mail programs drop style sheets, so every email is made of tables with its styles written on each part.
export const INK = "#14202b", MUTED = "#5b6672", BLUE = "#0059d1", SERIF = "Georgia,'Times New Roman',serif";
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
export const button = (go: string, says: string) => `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:999px;background:${BLUE}"><a href="${safe(go)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none">${safe(says)}</a></td></tr></table>`;
/** A picture across the whole email, with a link. */
export const wide = (go: string, src: string, alt: string) => `<tr><td><a href="${safe(go)}"><img src="${safe(src)}" width="600" alt="${safe(alt)}" style="display:block;width:100%;height:auto"></a></td></tr>`;
export const banner = ({ t }: Text, site: string) => wide(site, `${site}/brand/mail-banner.jpg`, t("tagline"));

/** What every email shares: the logo on top, and why it came and the way off the list at the end. Nothing in it reports whether it was opened. */
export function page({ t, language }: Text, { site, stop, preview, why, corner = "", rows }: { site: string; stop: string; /** What inboxes show beside the subject. */ preview: string; why: string; corner?: string; rows: string }) {
  const end = language === "ar" || language === "he" ? "left" : "right", quiet = (go: string, says: string) => `<a href="${safe(go)}" style="color:${MUTED}">${safe(says)}</a>`;
  return `<!doctype html><html lang="${language}" dir="${dirOf(language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#e4eef7"><div style="display:none;max-height:0;overflow:hidden">${safe(preview)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e4eef7;font-family:${SANS};color:${INK}"><tr><td align="center" style="padding:24px 10px"><table role="presentation" dir="${dirOf(language)}" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden"><tr><td style="padding:22px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="50"><a href="${safe(site)}"><img src="${safe(`${site}/brand/logo.png`)}" width="40" height="40" alt="" style="display:block;border-radius:9px"></a></td><td style="font-size:19px;font-weight:600;color:${INK}">OpenCities</td><td align="${end}" style="font-size:14px;color:${MUTED}">${safe(corner)}</td></tr></table></td></tr>${rows}<tr><td align="center" style="padding:24px 28px 30px;border-top:1px solid #e6e9ed;font-size:13px;line-height:1.7;color:${MUTED}">${why && `${safe(why)}<br>`}${quiet(stop, t("mail.stop"))} &nbsp;·&nbsp; ${quiet(`${site}/privacy`, t("privacy"))} &nbsp;·&nbsp; ${quiet(site, new URL(site).host)}</td></tr></table></td></tr></table></body></html>`;
}

/** The two short emails in the visitor's language: one that asks to confirm, and one on the day the city is live, with its picture. `place` is the city's id on the map. */
export function letter(words: Text, kind: "confirm" | "live", city: string, { go, stop, site, place }: { go: string; stop: string; site: string; place?: string }) {
  const { t } = words, live = kind === "live", title = t(`mail.${kind}.subject`, { city }), says = t(`mail.${kind}.text`, { city }), press = t(`mail.${kind}.button`, { city }), wish = live ? t("mail.live.wish") : "", once = live ? t("mail.live.once", { city }) : "", build = `${site}/contribute`;
  const rows = `${live && place ? wide(go, `${site}/places/${place}/preview.jpg`, city) : banner(words, site)}<tr><td align="center" style="padding:36px 28px ${live ? 12 : 38}px">${wish && `<p style="margin:0 0 8px;font-size:15px;font-weight:600;color:${MUTED}">${safe(wish)}</p>`}<h1 style="margin:0 0 14px;font:400 ${live ? 42 : 32}px/1.15 ${SERIF};color:${INK}">${safe(title)}</h1><p style="margin:0 auto 26px;max-width:430px;font-size:17px;line-height:1.55;color:${INK}">${safe(says)}</p>${button(go, press)}</td></tr>${live ? `<tr><td align="center" style="padding:22px 28px 34px;font-size:15px;line-height:1.6;color:${MUTED}">${safe(t("mail.live.more"))} <a href="${safe(build)}" style="color:${BLUE}">${safe(t("search.build"))}</a></td></tr>${place ? banner(words, site) : ""}` : ""}`;
  return {
    subject: wish ? `${wish}: ${title}` : title,
    text: [says, `${press}: ${go}`, live && `${t("mail.live.more")} ${t("search.build")}: ${build}`, [once, `${t("mail.stop")}: ${stop}`].filter(Boolean).join("\n"), "OpenCities"].filter(Boolean).join("\n\n") + "\n",
    html: page(words, { site, stop, preview: says, why: once, rows }),
  };
}
