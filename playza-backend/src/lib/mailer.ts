import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export const MAIL_FROM = 'Playza <noreply@playza.games>'

/** Escape user-supplied text before putting it in an HTML email. */
export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Sends one email. Never throws — a mail failure must not break a payment flow. */
export async function sendMail(to: string | string[], subject: string, html: string): Promise<boolean> {
  try {
    const { error } = await resend.emails.send({
      from: MAIL_FROM,
      to,
      subject,
      html,
      text: html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    })
    if (error) {
      console.error('[mailer] Resend rejected email:', error)
      return false
    }
    return true
  } catch (err) {
    console.error('[mailer] send failed:', err)
    return false
  }
}