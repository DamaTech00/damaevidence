"""
Outbound email with a swappable transport.

Which transport runs is decided by EMAIL_TRANSPORT:

  console  — prints the message to stdout. Default in development, so the
             whole sign-in flow can be exercised with no provider account.
  smtp     — any SMTP server (Zoho, Fastmail, Postmark, SES, Mailgun...).
  resend   — Resend's HTTP API.

Adding another provider means one more send function and one more branch in
`send_email`; nothing outside this module needs to change.
"""

from __future__ import annotations

import smtplib
import ssl
from email.message import EmailMessage

import httpx

from app.config import settings

RESEND_ENDPOINT = "https://api.resend.com/emails"


class EmailDeliveryError(RuntimeError):
    """Raised when the configured transport could not hand off the message."""


def _send_console(to: str, subject: str, text: str, html: str | None) -> None:
    print(
        "\n".join(
            [
                "",
                "=" * 72,
                "EMAIL (console transport — nothing was actually sent)",
                f"From:    {settings.email_from}",
                f"To:      {to}",
                f"Subject: {subject}",
                "-" * 72,
                text,
                "=" * 72,
                "",
            ]
        ),
        flush=True,
    )


def _build_message(to: str, subject: str, text: str, html: str | None) -> EmailMessage:
    msg = EmailMessage()
    msg["From"] = settings.email_from
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(text)
    if html:
        msg.add_alternative(html, subtype="html")
    return msg


def _send_smtp(to: str, subject: str, text: str, html: str | None) -> None:
    if not settings.smtp_host:
        raise EmailDeliveryError("EMAIL_TRANSPORT=smtp but SMTP_HOST is not set")

    msg = _build_message(to, subject, text, html)
    context = ssl.create_default_context()

    try:
        if settings.smtp_use_ssl:
            with smtplib.SMTP_SSL(
                settings.smtp_host, settings.smtp_port, context=context, timeout=15
            ) as server:
                if settings.smtp_user:
                    server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)
        else:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
                server.ehlo()
                if settings.smtp_use_starttls:
                    server.starttls(context=context)
                    server.ehlo()
                if settings.smtp_user:
                    server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)
    except (smtplib.SMTPException, OSError) as exc:
        raise EmailDeliveryError(f"SMTP delivery failed: {exc}") from exc


def _send_resend(to: str, subject: str, text: str, html: str | None) -> None:
    if not settings.resend_api_key:
        raise EmailDeliveryError("EMAIL_TRANSPORT=resend but RESEND_API_KEY is not set")

    payload: dict[str, object] = {
        "from": settings.email_from,
        "to": [to],
        "subject": subject,
        "text": text,
    }
    if html:
        payload["html"] = html

    try:
        response = httpx.post(
            RESEND_ENDPOINT,
            json=payload,
            headers={"Authorization": f"Bearer {settings.resend_api_key}"},
            timeout=15,
        )
        response.raise_for_status()
    except httpx.HTTPError as exc:
        raise EmailDeliveryError(f"Resend delivery failed: {exc}") from exc


_TRANSPORTS = {
    "console": _send_console,
    "smtp": _send_smtp,
    "resend": _send_resend,
}


def send_email(to: str, subject: str, text: str, html: str | None = None) -> None:
    """Hand a message to the configured transport. Raises EmailDeliveryError."""
    transport = _TRANSPORTS.get(settings.email_transport)
    if transport is None:
        raise EmailDeliveryError(
            f"Unknown EMAIL_TRANSPORT {settings.email_transport!r}. "
            f"Expected one of: {', '.join(sorted(_TRANSPORTS))}"
        )
    transport(to, subject, text, html)


# ── Magic link message ───────────────────────────────────────────────────────

def send_magic_link(to: str, link: str, ttl_minutes: int) -> None:
    subject = "Your Dama sign-in link"
    text = (
        "Sign in to Dama\n\n"
        f"Open this link to sign in:\n{link}\n\n"
        f"The link works once and expires in {ttl_minutes} minutes.\n"
        "If you did not ask to sign in, ignore this message — nobody can "
        "reach your account with it.\n"
    )
    html = f"""\
<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#0f1020;font-family:
       -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:480px;
             background:#16172b;border-radius:12px;padding:32px;">
          <tr><td style="color:#e8e8f0;font-size:20px;font-weight:600;
                   padding-bottom:8px;">Sign in to Dama</td></tr>
          <tr><td style="color:#9a9ab0;font-size:14px;line-height:22px;
                   padding-bottom:24px;">
            Open the link below to sign in. It works once and expires in
            {ttl_minutes} minutes.
          </td></tr>
          <tr><td style="padding-bottom:24px;">
            <a href="{link}" style="display:inline-block;background:#4f6ef7;
               color:#ffffff;text-decoration:none;padding:12px 24px;
               border-radius:8px;font-size:15px;font-weight:600;">Sign in</a>
          </td></tr>
          <tr><td style="color:#6b6b80;font-size:12px;line-height:20px;
                   border-top:1px solid #26273f;padding-top:16px;">
            If the button does not work, paste this into your browser:<br>
            <span style="color:#8a8aa0;word-break:break-all;">{link}</span>
            <br><br>
            If you did not ask to sign in, ignore this message — nobody can
            reach your account with it.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>
"""
    send_email(to, subject, text, html)


# ── Project invitation message ───────────────────────────────────────────────

def send_project_invitation(
    to: str, project_name: str, inviter_name: str, role: str, link: str
) -> None:
    """Tell someone they were invited. The link only opens the sign-in page:
    access is granted when that address signs in, never by the link itself."""
    from html import escape

    subject = f"{inviter_name} invited you to a review on Dama"
    text = (
        f"{inviter_name} invited you to join the review \"{project_name}\" "
        f"as {role}.\n\n"
        f"Sign in with this email address to accept:\n{link}\n\n"
        "If you do not know this person, ignore this message.\n"
    )
    html = (
        "<!doctype html><html><body style=\"font-family:-apple-system,Segoe UI,Arial,"
        "sans-serif;padding:24px;\">"
        f"<p><strong>{escape(inviter_name)}</strong> invited you to join the review "
        f"<strong>{escape(project_name)}</strong> as <em>{escape(role)}</em>.</p>"
        f"<p><a href=\"{escape(link, quote=True)}\">Sign in to accept</a></p>"
        "<p style=\"color:#666;font-size:12px;\">Use this email address to sign in. "
        "If you do not know this person, ignore this message.</p>"
        "</body></html>"
    )
    send_email(to, subject, text, html)
