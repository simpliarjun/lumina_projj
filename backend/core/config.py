import os
from typing import List
from pydantic import Field, model_validator

try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
    _HAS_PYDANTIC_SETTINGS = True
except ImportError:
    from pydantic import BaseModel
    _HAS_PYDANTIC_SETTINGS = False

    class BaseSettings(BaseModel):
        def __init__(self, **kwargs):
            init_kwargs = dict(kwargs)
            for field_name in self.__class__.model_fields.keys():
                if field_name in init_kwargs:
                    continue
                for env_key in (
                    f"LUMINA_{field_name.upper()}",
                    f"LUMINIA_{field_name.upper()}",
                ):
                    if env_key in os.environ:
                        init_kwargs[field_name] = os.environ[env_key]
                        break
                if field_name not in init_kwargs and field_name == "jwt_secret" and "JWT_SECRET" in os.environ:
                    init_kwargs[field_name] = os.environ["JWT_SECRET"]
            super().__init__(**init_kwargs)

    SettingsConfigDict = dict


class Settings(BaseSettings):
    """
    Typed, environment-validated configuration settings for Lumina Sovereign OS.
    Accepts canonical LUMINA_* env vars (per .env.example) and legacy LUMINIA_* vars.
    """
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        env_prefix="LUMINA_",
        extra="ignore",
    )

    host: str = Field("127.0.0.1", description="Server host interface")
    port: int = Field(8000, description="Server port")
    env: str = Field("development", description="Runtime environment (development, test, production)")
    db_path: str = Field("backend/luminia.db", description="Path to SQLite database file")
    log_level: str = Field("info", description="Logging verbosity")

    jwt_secret: str = Field(
        "luminia-dev-jwt-secret-change-in-production-000000000000000000000000",
        description="JWT cryptographic signing key",
    )
    jwt_access_ttl_minutes: int = Field(15, ge=1, le=1440)
    jwt_refresh_ttl_days: int = Field(7, ge=1, le=90)

    master_secret: str = Field(
        "luminia-dev-master-secret-change-in-production-00000000000000000000",
        description="Field-level encryption HKDF secret",
    )

    allowed_origins: str = Field("", description="Comma-separated CORS allowed origins")
    trust_proxy_headers: bool = Field(False, description="Trust X-Forwarded-For from non-loopback proxies")
    waf_auth_rate_limit: int = Field(10, ge=1, le=100)
    waf_general_rate_limit: int = Field(200, ge=10, le=10000)
    waf_lockout_minutes: int = Field(15, ge=1, le=1440)

    @model_validator(mode="before")
    @classmethod
    def _merge_legacy_env_prefixes(cls, data):
        if not isinstance(data, dict):
            return data
        merged = dict(data)
        for field_name in cls.model_fields.keys():
            if field_name in merged:
                continue
            for env_key in (
                f"LUMINA_{field_name.upper()}",
                f"LUMINIA_{field_name.upper()}",
            ):
                if env_key in os.environ:
                    merged[field_name] = os.environ[env_key]
                    break
            if field_name not in merged and field_name == "jwt_secret" and "JWT_SECRET" in os.environ:
                merged[field_name] = os.environ["JWT_SECRET"]
        return merged

    @model_validator(mode="after")
    def validate_production_invariants(self) -> "Settings":
        if self.env.lower() in ("production", "prod"):
            insecure_marker = "dev-jwt-secret"
            if insecure_marker in self.jwt_secret or len(self.jwt_secret) < 32:
                raise ValueError(
                    "FATAL: LUMINA_JWT_SECRET (LUMINIA_JWT_SECRET) must be explicitly set to a unique, "
                    "secure 32+ character key when running in production mode."
                )
        return self

    @property
    def is_production(self) -> bool:
        return self.env.lower() in ("production", "prod")

    def get_cors_origins(self) -> List[str]:
        if self.allowed_origins.strip():
            return [orig.strip() for orig in self.allowed_origins.split(",") if orig.strip()]
        return [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:8000",
            "http://127.0.0.1:8000",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]


LuminaSettings = Settings
settings = Settings()
