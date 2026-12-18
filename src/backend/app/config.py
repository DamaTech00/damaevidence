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
    # Fernet key used to encrypt AI provider keys users store in Dama.
    # Generate one with:  python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
    data_encryption_key: str = ""
    # Models used when the server's own Anthropic key answers (no user connection).
    anthropic_model_analysis: str = "claude-sonnet-5-5"
    anthropic_model_fast: str = "claude-haiku-5-5"
    # Let users point Dama at localhost / private-network model servers (Ollama,
    # LM Studio). Always on in development; off by default elsewhere because a
    # user-supplied URL the server calls is an SSRF vector.
    allow_local_ai_endpoints: bool = False
    # Emails allowed to curate shared data such as the congress radar.
    admin_emails: list[str] = []
    # How long a signed link to a full-text image stays valid.
    signed_url_ttl_seconds: int = 3600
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

    def production_problems(self) -> list[str]:
        """Settings that must not reach a real deployment. Empty list = fine."""
        problems: list[str] = []
        if self.secret_key == "dev-secret-change-in-production" or len(self.secret_key) < 32:
            problems.append("SECRET_KEY is the development default or shorter than 32 characters")
        if self.database_url.endswith("dama_dev@localhost:5432/dama"):
            problems.append("DATABASE_URL still points at the development database")
        if any("localhost" in o for o in self.allowed_origins):
            problems.append("ALLOWED_ORIGINS still lists localhost")
        return problems

    @property
    def is_dev(self) -> bool:
        return self.app_env == "development"

    @property
    def local_ai_endpoints_allowed(self) -> bool:
        return self.allow_local_ai_endpoints or self.is_dev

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
