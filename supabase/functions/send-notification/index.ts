import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Secrets configured in Supabase Edge Function Secrets
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_EMAIL = Deno.env.get('RESEND_FROM_EMAIL') || 'Jesus Is With Us <onboarding@resend.dev>'
const REPLY_TO_EMAIL = Deno.env.get('REPLY_TO_EMAIL') || 'jiwcministry033@gmail.com'
const SITE_URL = (Deno.env.get('SITE_URL') || 'https://jesusiswithuschurch.vercel.app').replace(/\/$/, '')

const SOCIAL_LINKS = {
  facebook: 'https://www.facebook.com/share/1BqSmZKf3S/',
  instagram: 'https://www.instagram.com/jiwuchurchofficial?avpt=MXBqN2U3cHdrOWZjZg==',
  youtube: 'https://www.youtube.com/@jesusiswithusministries/featured',
  sharechat: 'https://sharechat.com/profile/jesusiswithusministry1997?d=n',
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function stripMarkers(value: unknown): string {
  return String(value ?? '')
    .replace(/<!--HIDDEN-->/g, '')
    .replace(/<!--NO_DETAILS-->/g, '')
    .trim()
}

function safeUrl(url: unknown): string {
  const s = String(url ?? '').trim()
  if (!s) return ''
  return /^https?:\/\//i.test(s) ? s : ''
}

function formatDate(dateStr: unknown): string {
  const s = String(dateStr ?? '').trim()
  if (!s) return 'TBA'
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`) : new Date(s)
  if (Number.isNaN(parsed.getTime())) return s
  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function buildFooterHtml(year: number): string {
  return `
    <!-- Footer Card -->
    <div style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 24px; padding: 32px 24px; text-align: center;">
      <h3 style="font-size: 22px; margin: 0 0 8px 0; font-weight: 700; color: #ffffff;">Stay Connected With Us</h3>
      <p style="color: #cbd5e1; font-size: 15px; margin: 0 0 22px 0;">Let's continue to pray, grow, and serve together.</p>

      <!-- Social Links -->
      <table cellpadding="0" cellspacing="0" style="margin: 0 auto 28px auto;">
        <tr>
          <td style="padding: 0 8px;">
            <a href="${SOCIAL_LINKS.facebook}" target="_blank" style="display: inline-block; padding: 8px 14px; border-radius: 999px; background: rgba(59,89,152,0.25); border: 1px solid rgba(96,165,250,0.4); color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 600;">Facebook</a>
          </td>
          <td style="padding: 0 8px;">
            <a href="${SOCIAL_LINKS.instagram}" target="_blank" style="display: inline-block; padding: 8px 14px; border-radius: 999px; background: rgba(220,39,67,0.22); border: 1px solid rgba(244,63,94,0.4); color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 600;">Instagram</a>
          </td>
          <td style="padding: 0 8px;">
            <a href="${SOCIAL_LINKS.youtube}" target="_blank" style="display: inline-block; padding: 8px 14px; border-radius: 999px; background: rgba(239,68,68,0.22); border: 1px solid rgba(248,113,113,0.4); color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 600;">YouTube</a>
          </td>
          <td style="padding: 0 8px;">
            <a href="${SOCIAL_LINKS.sharechat}" target="_blank" style="display: inline-block; padding: 8px 14px; border-radius: 999px; background: rgba(245,158,11,0.2); border: 1px solid rgba(251,191,36,0.4); color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 600;">ShareChat</a>
          </td>
        </tr>
      </table>

      <!-- Contact Info -->
      <div style="border-top: 1px solid rgba(255,255,255,0.12); padding-top: 24px; border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 24px; text-align: center;">
        <div style="color: #ffec1f; font-size: 18px; font-weight: bold; margin-bottom: 12px;">Jesus Is With Us Ministries</div>
        <div style="font-size: 14px; color: #f1f5f9; line-height: 1.9;">
          <div style="margin-bottom: 6px;">இயேசு நம்மோடு இருக்கிறார் ஊழியங்கள், கொல்லப்பட்டி, சேலம் - 636030</div>
          <div style="margin-bottom: 6px;">Prayer Support: +91 95977 54872 &middot; 0427-2382872</div>
          <div><a href="mailto:${REPLY_TO_EMAIL}" style="color: #93c5fd; text-decoration: none;">${REPLY_TO_EMAIL}</a></div>
        </div>
      </div>

      <!-- Copyright & Unsubscribe -->
      <div style="font-size: 12px; color: #94a3b8; margin-top: 20px; line-height: 1.6;">
        &copy; ${year} Jesus Is With Us Ministries. All rights reserved.<br/>
        You are receiving this email because you subscribed on our website.<br/>
        To stop receiving updates, <a href="mailto:${REPLY_TO_EMAIL}?subject=Unsubscribe" style="color: #cbd5e1; text-decoration: underline;">reply with Unsubscribe</a>.
      </div>
    </div>
  `
}

function buildTopBarHtml(linkUrl: string): string {
  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 26px;">
      <tr>
        <td style="font-size: 11px; color: #e2e8f0; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">
          JESUS IS WITH US MINISTRIES
        </td>
        <td align="right" style="font-size: 11px;">
          <a href="${linkUrl}" target="_blank" style="color: #cbd5e1; text-decoration: underline;">Visit website</a>
        </td>
      </tr>
    </table>
  `
}

serve(async (req) => {
  try {
    if (req.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 })
    }

    if (!RESEND_API_KEY) {
      throw new Error('Missing RESEND_API_KEY secret.')
    }

    const payload = await req.json()
    console.log('Webhook payload received:', { type: payload?.type, table: payload?.table })

    if (payload?.type !== 'INSERT') {
      return new Response(JSON.stringify({ message: 'Not an INSERT event, skipping.' }), { status: 200 })
    }

    const record = payload.record || {}
    const table = payload.table

    // Do not email subscribers for unpublished drafts
    if (record.status === 'draft') {
      return new Response(JSON.stringify({ message: 'Draft record, skipping email notification.' }), { status: 200 })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // 1. Fetch active unique subscriber emails (skip 'Deactive' subscribers)
    const { data: subscribers, error: subError } = await supabase
      .from('subscribers')
      .select('email, status')

    if (subError) {
      throw subError
    }

    const emailList = [...new Set(
      (subscribers || [])
        .filter((sub) => String(sub.status || 'Active').trim().toLowerCase() !== 'deactive')
        .map((sub) => String(sub.email || '').trim().toLowerCase())
        .filter((email) => email.includes('@'))
    )]

    if (emailList.length === 0) {
      return new Response(JSON.stringify({ message: 'No active subscribers found.' }), { status: 200 })
    }

    const currentYear = new Date().getFullYear()
    let emailSubject = 'New Update from Jesus Is With Us'
    let htmlBody = ''
    let textBody = ''

    if (table === 'events') {
      const isAnnouncement = Boolean(record.is_announcement)
      const titleEn = String(record.title_en || record.title || record.title_ta || 'Church Update').trim()
      const titleTa = record.title_ta && record.title_ta !== titleEn ? String(record.title_ta).trim() : ''
      const rawDescEn = String(record.description_en || record.description || '').trim()
      const isHiddenDesc = rawDescEn.startsWith('<!--HIDDEN-->')
      const descEn = isHiddenDesc ? '' : stripMarkers(rawDescEn)
      const descTa = isHiddenDesc ? '' : stripMarkers(record.description_ta || '')
      const dateDisplay = formatDate(record.event_date)
      const eventTime = String(record.event_time || '').trim()
      const location = String(record.location_en || record.location || record.location_ta || '').trim()
      const imageUrl = safeUrl(record.image_url)
      const learnMoreUrl = safeUrl(record.learn_more_url) || SITE_URL

      const label = isAnnouncement ? 'New Announcement' : 'Upcoming Event'
      emailSubject = `${label}: ${titleEn}`

      const metaParts = [
        `Date: ${dateDisplay}`,
        eventTime ? `Time: ${eventTime}` : '',
        location ? `Location: ${location}` : '',
      ].filter(Boolean)

      htmlBody = `
<div style="font-family: 'Inter', Arial, sans-serif; background-color: #0b0510; padding: 36px 18px; color: #ffffff;">
  <div style="max-width: 640px; margin: 0 auto;">
    ${buildTopBarHtml(SITE_URL)}

    <div style="text-align: center; margin-bottom: 24px;">
      <p style="color: #ffec1f; font-size: 13px; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 700; margin: 0 0 8px 0;">${escapeHtml(label)}</p>
      <h1 style="font-size: 30px; margin: 0 0 8px 0; line-height: 1.3; font-weight: 800; color: #ffffff;">
        ${escapeHtml(titleEn)}
      </h1>
      ${titleTa ? `<p style="font-size: 18px; color: #e2e8f0; margin: 0;">${escapeHtml(titleTa)}</p>` : ''}
    </div>

    <div style="text-align: center; margin-bottom: 24px;">
      <span style="display: inline-block; padding: 10px 22px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14); border-radius: 50px; font-size: 14px; font-weight: 600; color: #f8fafc;">
        <span style="color: #fb7185;">DATE:</span> ${escapeHtml(dateDisplay)}
        ${eventTime ? ` &nbsp;&middot;&nbsp; <span style="color: #fbbf24;">TIME:</span> ${escapeHtml(eventTime)}` : ''}
      </span>
      ${location ? `<div style="margin-top: 10px; font-size: 14px; color: #cbd5e1;">Location: ${escapeHtml(location)}</div>` : ''}
    </div>

    <div style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 24px; padding: 24px; text-align: center; margin-bottom: 24px;">
      ${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(titleEn)}" style="width: 100%; height: auto; border-radius: 16px; margin-bottom: 20px; display: block;" />` : ''}
      ${descEn ? `<p style="font-size: 16px; margin: 0 0 12px 0; color: #f8fafc; line-height: 1.6;">${escapeHtml(descEn)}</p>` : ''}
      ${descTa && descTa !== descEn ? `<p style="font-size: 15px; margin: 0 0 22px 0; color: #cbd5e1; line-height: 1.6;">${escapeHtml(descTa)}</p>` : ''}
      <a href="${escapeHtml(learnMoreUrl)}" target="_blank" style="display: inline-block; padding: 14px 36px; background: #e80980; color: #ffffff; text-decoration: none; border-radius: 50px; font-weight: 700; font-size: 16px; margin-top: 6px;">Learn More</a>
    </div>

    ${buildFooterHtml(currentYear)}
  </div>
</div>`

      textBody = [
        `${label}: ${titleEn}`,
        titleTa ? titleTa : '',
        '',
        metaParts.join(' | '),
        '',
        descEn,
        descTa && descTa !== descEn ? descTa : '',
        '',
        `Learn more: ${learnMoreUrl}`,
        '',
        '---',
        'Jesus Is With Us Ministries, Salem - 636030',
        `Prayer Support: +91 95977 54872 / 0427-2382872`,
        `Email: ${REPLY_TO_EMAIL}`,
        `To unsubscribe, reply with "Unsubscribe".`,
      ].filter((line) => line !== undefined).join('\n')
    } else if (table === 'rhema_words') {
      const refEn = String(record.bible_reference_en || record.scripture_reference || record.title || '').trim()
      const refTa = String(record.bible_reference_ta || '').trim()
      const verseEn = String(record.bible_verse_en || record.content || '').trim()
      const verseTa = String(record.bible_verse_ta || '').trim()
      const posterUrl = safeUrl(record.poster_url || record.tamil_poster_url || record.image_url)
      const rhemaUrl = `${SITE_URL}/rhema`
      const displayTitle = refEn || refTa || "Today's Rhema Word"

      emailSubject = `Today's Rhema Word: ${displayTitle}`

      htmlBody = `
<div style="font-family: 'Inter', Arial, sans-serif; background-color: #0b0510; padding: 36px 18px; color: #ffffff;">
  <div style="max-width: 640px; margin: 0 auto;">
    ${buildTopBarHtml(rhemaUrl)}

    <div style="margin-bottom: 24px; text-align: center;">
      <p style="color: #ffec1f; font-size: 13px; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 700; margin: 0 0 8px 0;">Today's Rhema Word</p>
      <h1 style="font-size: 28px; margin: 0 0 6px 0; line-height: 1.3; font-weight: 800; color: #ffffff;">
        ${escapeHtml(displayTitle)}
      </h1>
      ${refTa && refTa !== displayTitle ? `<p style="font-size: 18px; color: #e2e8f0; margin: 0;">${escapeHtml(refTa)}</p>` : ''}
    </div>

    <div style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.14); border-radius: 24px; padding: 24px; text-align: center; margin-bottom: 24px;">
      ${posterUrl ? `<img src="${escapeHtml(posterUrl)}" alt="${escapeHtml(displayTitle)}" style="width: 100%; height: auto; border-radius: 16px; margin-bottom: 20px; display: block;" />` : ''}
      ${verseTa ? `<p style="font-size: 16px; margin: 0 0 16px 0; color: #f8fafc; line-height: 1.7; text-align: left;">${escapeHtml(verseTa)}</p>` : ''}
      ${verseEn ? `<p style="font-size: 16px; margin: 0 0 22px 0; color: #e2e8f0; line-height: 1.7; text-align: left;">${escapeHtml(verseEn)}</p>` : ''}
      <a href="${escapeHtml(rhemaUrl)}" target="_blank" style="display: inline-block; padding: 14px 36px; background: #e80980; color: #ffffff; text-decoration: none; border-radius: 50px; font-weight: 700; font-size: 16px;">Read on Website</a>
    </div>

    ${buildFooterHtml(currentYear)}
  </div>
</div>`

      textBody = [
        `Today's Rhema Word: ${displayTitle}`,
        refTa && refTa !== displayTitle ? refTa : '',
        '',
        verseTa,
        verseEn ? `\n${verseEn}` : '',
        '',
        `Read on website: ${rhemaUrl}`,
        '',
        '---',
        'Jesus Is With Us Ministries, Salem - 636030',
        `Prayer Support: +91 95977 54872 / 0427-2382872`,
        `Email: ${REPLY_TO_EMAIL}`,
        `To unsubscribe, reply with "Unsubscribe".`,
      ].filter((line) => line !== undefined).join('\n')
    } else {
      return new Response(JSON.stringify({ message: 'Unsupported table event.' }), { status: 200 })
    }

    console.log(`Sending "${emailSubject}" to ${emailList.length} subscriber(s)...`)

    const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
    const results: Array<{ email: string; ok: boolean; status: number; body: string }> = []

    // Send sequentially with spacing to stay under Resend's 10 req/sec limit
    for (let i = 0; i < emailList.length; i++) {
      const email = emailList[i]
      if (i > 0) await delay(150)

      const sendOnce = () =>
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${RESEND_API_KEY}`,
          },
          body: JSON.stringify({
            from: FROM_EMAIL,
            reply_to: REPLY_TO_EMAIL,
            to: email,
            subject: emailSubject,
            html: htmlBody,
            text: textBody,
            headers: {
              'List-Unsubscribe': `<mailto:${REPLY_TO_EMAIL}?subject=Unsubscribe>`,
            },
          }),
        })

      let res = await sendOnce()
      // Retry once if rate-limited
      if (res.status === 429) {
        await delay(1000)
        res = await sendOnce()
      }

      results.push({
        email,
        ok: res.ok,
        status: res.status,
        body: res.ok ? '' : await res.text(),
      })
    }

    const failed = results.filter((r) => !r.ok)
    const sentCount = results.length - failed.length

    if (failed.length > 0) {
      console.error(`Failed ${failed.length}/${results.length} emails:`, failed[0].body)
    }

    if (sentCount === 0 && failed.length > 0) {
      throw new Error(`Resend Error: ${failed[0].body}`)
    }

    return new Response(
      JSON.stringify({
        message: `Notifications sent to ${sentCount}/${results.length} subscriber(s).`,
        failed: failed.length,
      }),
      { headers: { 'Content-Type': 'application/json' }, status: 200 }
    )
  } catch (error) {
    console.error('Error processing webhook:', error)
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }
})
