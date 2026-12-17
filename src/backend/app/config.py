from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "postgresql+asyncpg://dama:dama_dev@localhost:5432/dama"
    secret_key: str = "dev-secret-change-in-production"
    anthropic_api_key: str = ""
    app_env: str = "development"
    allowed_origins: list[str] = ["http://localhost:3000", "http://localhost:5173"]

    # Google OAuth
    google_client_id: str = ""
    google_client_secret: str = ""
    # Where Google redirects after login — must match Google Console exactly
    google_redirect_uri: str = "http://localhost:8000/auth/google/callback"
    # Where the backend sends the user after issuing tokens
    frontend_url: str = "http://localhost:3000"

    # Magic link (passwordless sign-in)
    magic_link_ttl_minutes: int = 15
    # With sign-up off, a link is only ever issued to an address that already
    # has an account. Keep it off for an invite-only instance.
    magic_link_allow_signup: bool = False
    # Most unexpired links one address may hold at a time.
    magic_link_max_pending: int = 3

    # Email delivery: console | smtp | resend
    email_transport: str = "console"
    email_from: str = "Dama Evidence <no-reply@localhost>"
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_use_starttls: bool = True
    smtp_use_ssl: bool = False
    resend_api_key: str = ""

    @property
    def is_dev(self) -> bool:
        return self.app_env == "development"

    @property
    def google_configured(self) -> bool:
        return bool(self.google_client_id and self.google_client_secret)

    @property
    def email_configured(self) -> bool:
        """True when the transport can actually hand a message off."""
        if self.email_transport == "console":
            return True
        if self.email_transport == "smtp":
            return bool(self.smtp_host)
        if self.email_transport == "resend":
            return bool(self.resend_api_key)
        return False


settings = Settings()
