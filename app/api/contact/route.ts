import { Resend } from 'resend'
import { NextResponse } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { COUNTRIES, DESTINATIONS, HONEYPOT_FIELD, SERVICES } from '@/lib/contact'
import { escapeHtml } from '@/lib/html'
import { PUBLIC_EMAIL } from '@/lib/site'
import { clientIp, rateLimit } from '@/lib/rate-limit'

// C0/C1 control characters plus the Unicode line and paragraph separators
const CONTROL_CHARS = /[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g
// Same, but keeps tab (\u0009) and newline (\u000A) for multi-line text
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u2028\u2029]/g

// Single-line field: only strings, control characters removed, whitespace collapsed, length capped
const line = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(CONTROL_CHARS, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''

// Multi-line field: newlines normalised to \n, other control characters removed
const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(CONTROL_CHARS_MULTILINE, '').trim().slice(0, max) : ''

// Same rule as the email field's built-in browser check (WHATWG), with a dot in the domain
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/

// "+" and 7 to 15 digits once spaces are removed (E.164 length)
const PHONE_RE = /^\+\d{7,15}$/

const oneOf = <T extends string>(list: readonly T[], value: string) => (list as readonly string[]).includes(value)

// Characters that would start a query or fragment if left raw in a mailto: address
const mailtoAddress = (email: string) => email.replace(/[?&#%]/g, (c) => encodeURIComponent(c))

function buildReplyBody(
  fullName: string,
  email: string,
  phone: string,
  nationality: string,
  currentResidence: string,
  destinationCountry: string,
  service: string,
  message: string
) {
  const lines = [
    `Hi ${fullName.split(' ')[0]},`,
    '',
    'Thank you for reaching out to Avilo Immigration!',
    '',
    'Here is a summary of your request:',
    `  • Nationality: ${nationality}`,
    `  • Moving from: ${currentResidence} → ${destinationCountry}`,
    `  • Service: ${service}`,
    phone ? `  • Phone: ${phone}` : '',
    '',
    `Your message: "${message}"`,
    '',
    '---',
    '',
    '[Your response here]',
    '',
    'Best regards,',
    'Avilo Immigration Team',
    PUBLIC_EMAIL,
  ].filter((l) => l !== undefined)

  return encodeURIComponent(lines.join('\n'))
}

function buildEmailHtml(
  fullName: string,
  email: string,
  phone: string,
  nationality: string,
  currentResidence: string,
  destinationCountry: string,
  service: string,
  message: string
) {
  const replyBody = buildReplyBody(fullName, email, phone, nationality, currentResidence, destinationCountry, service, message)
  const replySubject = encodeURIComponent(`Re: Your consultation request | Avilo Immigration`)
  const mailtoHref = `mailto:${mailtoAddress(email)}?subject=${replySubject}&body=${replyBody}`

  const row = (label: string, value: string) => `
    <tr>
      <td style="padding: 12px 0; border-bottom: 1px solid #e3e2dd;">
        <p style="margin: 0; font-size: 11px; color: #5b5f69; text-transform: uppercase; letter-spacing: 0.06em; font-family: Arial, sans-serif;">${label}</p>
        <p style="margin: 4px 0 0; font-size: 15px; color: #14161f; font-weight: 600; font-family: Arial, sans-serif;">${value}</p>
      </td>
    </tr>`

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#e6e8f2;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#e6e8f2;padding:40px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#2f3a7a;padding:32px 40px;border-radius:12px 12px 0 0;text-align:center;">
          <p style="margin:0 0 6px;font-size:12px;color:rgba(255,255,255,0.8);letter-spacing:0.1em;text-transform:uppercase;font-family:Arial,sans-serif;">Avilo Immigration</p>
          <h1 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;font-family:Arial,sans-serif;">New Consultation Request</h1>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:36px 40px;border-radius:0 0 12px 12px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            ${row('Full Name', escapeHtml(fullName))}
            ${row('Email', `<a href="${escapeHtml(`mailto:${email}`)}" style="color:#2f3a7a;text-decoration:none;">${escapeHtml(email)}</a>`)}
            ${phone ? row('Phone', escapeHtml(phone)) : ''}
            ${row('Nationality', escapeHtml(nationality))}
            ${row('Current Residence → Destination', `${escapeHtml(currentResidence)} &rarr; ${escapeHtml(destinationCountry)}`)}
            ${row('Service Needed', escapeHtml(service))}

            <!-- Message -->
            <tr><td style="padding-top:20px;">
              <p style="margin:0 0 8px;font-size:11px;color:#5b5f69;text-transform:uppercase;letter-spacing:0.06em;font-family:Arial,sans-serif;">Message</p>
              <div style="background-color:#e6e8f2;border-radius:6px;padding:16px 20px;">
                <p style="margin:0;font-size:15px;color:#14161f;line-height:1.65;font-family:Arial,sans-serif;">${escapeHtml(message).replace(/\n/g, '<br>')}</p>
              </div>
            </td></tr>
          </table>

          <!-- Reply button -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:32px;">
            <tr><td align="center">
              <a href="${escapeHtml(mailtoHref)}"
                 style="display:inline-block;background-color:#2f3a7a;color:#ffffff;font-size:15px;font-weight:700;padding:14px 36px;border-radius:6px;text-decoration:none;font-family:Arial,sans-serif;">
                ↩&nbsp; Reply to ${escapeHtml(fullName.split(' ')[0])}
              </a>
            </td></tr>
            <tr><td align="center" style="padding-top:10px;">
              <p style="margin:0;font-size:12px;color:#5b5f69;font-family:Arial,sans-serif;">
                Opens a pre-filled email to <strong>${escapeHtml(email)}</strong>
              </p>
            </td></tr>
          </table>
        </td></tr>

        <!-- Footer -->
        <tr><td style="text-align:center;padding:24px 0 8px;">
          <p style="margin:0;font-size:11px;color:#9ca3af;font-family:Arial,sans-serif;">
            Avilo Immigration &middot; ${PUBLIC_EMAIL}
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    body = {}
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) body = {}

  // Errors go back in the visitor's language; the details stay in the server log
  const locale = routing.locales.includes(body.locale as never) ? (body.locale as string) : routing.defaultLocale
  const t = await getTranslations({ locale, namespace: 'contact' })
  const fail = (status: number, message = t('errorMessage')) => NextResponse.json({ error: message }, { status })

  if (!rateLimit('contact', clientIp(req), 5, 10 * 60 * 1000)) return fail(429)

  // Honeypot filled: pretend it worked and send nothing
  if (line(body[HONEYPOT_FIELD], 200)) return NextResponse.json({ ok: true })

  const fullName = line(body.fullName, 200)
  const email = line(body.email, 320)
  // Spaces removed; the phone widget sends only the country code when left empty
  const phone = line(body.phone, 40).replace(/\s/g, '').replace(/^\+\d{1,4}$/, '')
  const nationality = line(body.nationality, 100)
  const currentResidence = line(body.currentResidence, 100)
  const destinationCountry = line(body.destinationCountry, 100)
  const service = line(body.service, 200)
  const message = text(body.message, 5000)

  // Required on the form: name, email, nationality, residence, message, consent.
  // Phone, destination and service are optional, so empty passes.
  const invalid =
    (!fullName && 'name') ||
    (!EMAIL_RE.test(email) && 'email') ||
    (phone && !PHONE_RE.test(phone) && 'phone') ||
    (!oneOf(COUNTRIES, nationality) && 'nationality') ||
    (!oneOf(COUNTRIES, currentResidence) && 'currentResidence') ||
    (destinationCountry && !oneOf(DESTINATIONS, destinationCountry) && 'destinationCountry') ||
    (service && !oneOf(SERVICES, service) && 'service') ||
    (!message && 'message') ||
    (body.consent !== true && 'consent')
  if (invalid) {
    console.warn('[contact] rejected: invalid', invalid)
    return fail(400, invalid === 'email' ? t('invalidEmail') : undefined)
  }

  const to = process.env.CONTACT_EMAIL
  if (!to || !process.env.RESEND_API_KEY) {
    console.error('[contact] CONTACT_EMAIL or RESEND_API_KEY is not set')
    return fail(500)
  }

  const html = buildEmailHtml(fullName, email, phone, nationality, currentResidence, destinationCountry, service, message)

  const resend = new Resend(process.env.RESEND_API_KEY)
  const { error } = await resend.emails.send({
    from: 'Avilo Contact Form <form-sender@aviloimmigration.com>',
    to,
    replyTo: email,
    subject: `New consultation request from ${fullName}`,
    html,
  })

  if (error) {
    console.error('[contact] Resend error', error)
    return fail(500)
  }

  return NextResponse.json({ ok: true })
}
