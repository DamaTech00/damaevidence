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

    @property
    def is_dev(self) -> bool:
        return self.app_env == "development"

    @property
    def google_configured(self) -> bool:
        return bool(self.google_client_id and self.google_client_secret)


settings = Settings()
