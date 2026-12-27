import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

const TIMEOUT_MS = 5_000

const transport = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: env.EMAIL_USER, pass: env.EMAIL_APP_PASSWORD },
  // The user waits for the email, so a slow mail server must give up soon.
  connectionTimeout: TIMEOUT_MS,
  greetingTimeout: TIMEOUT_MS,
  socketTimeout: TIMEOUT_MS,
})

/**
 * Sends one email: `{ to, subject, html, text }`. It never throws, because the change it tells about
 * is already saved. Await it before the answer: Vercel can stop work that is still running afterwards.
 */
export async function sendEmail({ to, subject, html, text }) {
  if (!env.EMAIL_USER || !env.EMAIL_APP_PASSWORD) {
    console.error('Email not sent: EMAIL_USER or EMAIL_APP_PASSWORD is missing')
    return
  }
  try {
    await transport.sendMail({ from: { name: 'CaterPro', address: env.EMAIL_USER }, to, subject, html, text })
  } catch (error) {
    // Only the codes. The full error can hold addresses.
    console.error(`Email "${subject}" not sent: ${error?.code ?? 'UNKNOWN'} ${error?.responseCode ?? ''}`.trim())
  }
}
