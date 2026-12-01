/*
 * Envoi d'emails — Stalwart (SMTP) en premier, Resend si RESEND_API_KEY est
 * configurée, sinon journalise la notification (fallback silencieux en
 * développement). Aucun envoi n'est bloquant pour la réponse utilisateur.
 *
 * Stalwart est le serveur de mail de l'estate (mail.abs-univ.com, 465/587).
 * Variables attendues : SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS ; MAIL_FROM
 * reste l'expéditeur visible. Tant que SMTP_HOST est absent, les appelants
 * ordinaires gardent leur comportement (Resend, sinon journal). La
 * réinitialisation de mot de passe, elle, passe `transport: "smtp"` : sans
 * SMTP_HOST elle échoue en le disant, plutôt que de partir par un autre chemin
 * ou de n'aller nulle part pendant que la page répond « c'est envoyé ». Aucune
 * de ces valeurs n'est journalisée.
 */
import nodemailer, { type Transporter } from "nodemailer"

type MailInput = {
  to: string
  subject: string
  html: string
  replyTo?: string
}

let smtpTransport: Transporter | null = null

function getSmtpTransport(): Transporter | null {
  const host = process.env.SMTP_HOST
  if (!host) return null
  if (smtpTransport) return smtpTransport

  const port = Number(process.env.SMTP_PORT || 587)
  smtpTransport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  })
  return smtpTransport
}

export type MailOptions = {
  /**
   * `smtp` interdit le repli : sans SMTP_HOST l'envoi échoue et le dit. C'est ce
   * qu'attend un lien de réinitialisation, qui ne doit jamais "réussir" en
   * empruntant un autre transport ni en ne partant nulle part.
   */
  transport?: "auto" | "smtp"
}

export async function sendMail(
  input: MailInput,
  options: MailOptions = {},
): Promise<{ sent: boolean; provider: string }> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.MAIL_FROM || "African Business School (ABS) <onboarding@resend.dev>"
  const smtp = getSmtpTransport()

  if (!smtp && options.transport === "smtp") {
    // Volontairement bruyant : c'est une erreur de configuration, pas un cas
    // normal. Le destinataire et le sujet suffisent à retrouver l'envoi perdu.
    console.error(
      `[mailer] SMTP_HOST absent : « ${input.subject} » pour ${input.to} n'a pas été envoyé, aucun repli sur ce chemin`,
    )
    return { sent: false, provider: "smtp-unconfigured" }
  }

  if (smtp) {
    try {
      await smtp.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        ...(input.replyTo ? { replyTo: input.replyTo } : {}),
      })
      return { sent: true, provider: "stalwart" }
    } catch (error) {
      // Sans repli vers Resend : un échec SMTP doit être visible dans les logs,
      // avec le destinataire mais jamais le contenu ni les identifiants.
      console.error(`[mailer:stalwart] échec pour ${input.to}`)
      console.error(error)
      return { sent: false, provider: "stalwart-error" }
    }
  }

  if (!apiKey) {
    console.info(`[mailer:log] → ${input.to} | ${input.subject}`)
    return { sent: false, provider: "log" }
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
    })
    if (!res.ok) {
      console.error("[mailer:resend] error", res.status, await res.text())
      return { sent: false, provider: "resend-error" }
    }
    return { sent: true, provider: "resend" }
  } catch (error) {
    console.error("[mailer:resend] exception", error)
    return { sent: false, provider: "resend-error" }
  }
}

function layout(title: string, bodyHtml: string): string {
  return `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
    <div style="background:#0f2a6e;color:#fff;padding:20px 28px">
      <h2 style="margin:0;font-size:18px">African Business School (ABS) — African Business School</h2>
    </div>
    <div style="border:1px solid #e2e8f0;border-top:none;padding:24px 28px">
      <h3 style="color:#0f2a6e;margin-top:0">${title}</h3>
      ${bodyHtml}
      <p style="color:#64748b;font-size:12px;margin-top:28px">
        Hamdallaye ACI 2000, Rue 461 Porte 42, Bamako, Mali · +223 78 14 14 88 · infos@abs-univ.com
      </p>
    </div>
  </div>`
}

export function applicationConfirmationEmail(params: { to: string; name: string; reference: string; programName: string }): MailInput {
  return {
    to: params.to,
    subject: `Candidature enregistrée — Référence ${params.reference}`,
    html: layout(
      "Merci pour votre candidature !",
      `<p>Bonjour <strong>${params.name}</strong>,</p>
       <p>Nous avons bien reçu votre candidature pour le programme <strong>${params.programName}</strong>.</p>
       <p>Votre numéro de référence est : <strong style="font-size:16px">${params.reference}</strong>. Conservez-le : il identifie votre dossier auprès du registrariat.</p>
       <p>Prochaine étape : préparez vos pièces (acte de naissance, relevés, photos). Vous serez convoqué(e) au test d'entrée et à l'entretien de motivation.</p>`,
    ),
  }
}

export function passwordResetEmail(params: { to: string; name: string; resetUrl: string; minutes: number }): MailInput {
  return {
    to: params.to,
    subject: "Réinitialisation de votre mot de passe — ABS",
    html: layout(
      "Réinitialiser votre mot de passe",
      `<p>Bonjour <strong>${params.name}</strong>,</p>
       <p>Une demande de réinitialisation a été faite pour votre compte. Cliquez sur le lien ci-dessous pour choisir un nouveau mot de passe :</p>
       <p style="margin:24px 0"><a href="${params.resetUrl}" style="background:#0f2a6e;color:#fff;padding:12px 20px;text-decoration:none;border-radius:6px">Choisir un nouveau mot de passe</a></p>
       <p>Ce lien expire dans ${params.minutes} minutes et ne peut servir qu'une fois.</p>
       <p style="color:#64748b;font-size:13px">Si vous n'êtes pas à l'origine de cette demande, ignorez cet email : votre mot de passe reste inchangé et aucune action n'est nécessaire.</p>`,
    ),
  }
}

export function contactNotificationEmail(params: { message: string; subject: string }): MailInput {
  return {
    to: "infos@abs-univ.com",
    subject: `Nouveau message de contact : ${params.subject}`,
    html: layout(
      "Nouveau message depuis le site",
      `<p>${params.message.replace(/\n/g, "<br/>")}</p>`,
    ),
  }
}
