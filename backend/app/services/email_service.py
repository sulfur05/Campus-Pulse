import os
import smtplib
from email.message import EmailMessage


def send_email(recipient: str, subject: str, body: str) -> None:
    host = os.getenv("CAMPUSPULSE_SMTP_HOST")
    sender = os.getenv("CAMPUSPULSE_SMTP_FROM")
    if not host or not sender or ".example" in host or "example.com" in sender:
        raise RuntimeError("SMTP sender settings are not configured.")

    port = int(os.getenv("CAMPUSPULSE_SMTP_PORT", "587"))
    username = os.getenv("CAMPUSPULSE_SMTP_USERNAME")
    password = os.getenv("CAMPUSPULSE_SMTP_PASSWORD")
    use_ssl = os.getenv("CAMPUSPULSE_SMTP_USE_SSL", "false").lower() == "true"

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = recipient
    message.set_content(body)

    smtp_class = smtplib.SMTP_SSL if use_ssl else smtplib.SMTP
    with smtp_class(host, port, timeout=10) as smtp:
        if not use_ssl:
            smtp.starttls()
        if username:
            smtp.login(username, password or "")
        smtp.send_message(message)
