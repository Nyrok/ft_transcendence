import nodemailer from 'nodemailer'

export type Mail = { to: string; subject: string; text: string }

const FROM = process.env.MAIL_FROM ?? 'Gotham Check <no-reply@gothamcheck.local>'
const transport = process.env.SMTP_URL ? nodemailer.createTransport(process.env.SMTP_URL) : null

// Without SMTP_URL (local dev, tests) nothing is sent: mails are kept here and logged.
export const outbox: Mail[] = []

// A mail that cannot be sent never fails the operation it confirms.
export async function sendMail(mail: Mail) {
  if (!transport) {
    outbox.push(mail)
    return console.log(`mail to ${mail.to}: ${mail.subject}`)
  }
  await transport.sendMail({ from: FROM, ...mail }).catch(console.error)
}
