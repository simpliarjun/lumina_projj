import os
from typing import List
from pydantic import Field, model_validator

try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
except ImportError:
    from pydantic import BaseModel
    class BaseSettings(BaseModel):
        def __init__(self, **kwargs):
            # Read from environment variables if not passed
            init_kwargs = {}
            for field_name in self.__class__.model_fields.keys():
                env_key_1 = f"LUMINA_{field_name.upper()}"
                env_key_2 = f"LUMINIA_{field_name.upper()}"
                if env_key_1 in os.environ:
                    init_kwargs[field_name] = os.environ[env_key_1]
                elif env_key_2 in os.environ:
                    init_kwargs[field_name] = os.environ[env_key_2]
                elif field_name == "jwt_secret" and "JWT_SECRET" in os.environ:
                    init_kwargs[field_name] = os.environ["JWT_SECRET"]
                elif field_name in kwargs:
                    init_kwargs[field_name] = kwargs[field_name]
            super().__init__(**init_kwargs)
    SettingsConfigDict = dict


class Settings(BaseSettings):
    """
    Typed, environment-validated configuration settings for Luminia Sovereign OS.
    """
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        env_prefix="LUMINIA_",
        extra="ignore"
    )

    host: str = Field("127.0.0.1", description="Server host interface")
    port: int = Field(8000, description="Server port")
    env: str = Field("development", description="Runtime environment (development, test, production)")
    db_path: str = Field("backend/luminia.db", description="Path to SQLite database file")
    log_level: str = Field("info", description="Logging verbosity")

    jwt_secret: str = Field(
        "luminia-dev-jwt-secret-change-in-production-000000000000000000000000",
        description="JWT cryptographic signing key"
    )
    jwt_access_ttl_minutes: int = Field(15, ge=1, le=1440)
    jwt_refresh_ttl_days: int = Field(7, ge=1, le=90)

    master_secret: str = Field(
        "luminia-dev-master-secret-change-in-production-00000000000000000000",
        description="Field-level encryption HKDF secret"
    )

    allowed_origins: str = Field("", description="Comma-separated CORS allowed origins")
    waf_auth_rate_limit: int = Field(5, ge=1, le=100)
    waf_general_rate_limit: int = Field(100, ge=10, le=10000)
    waf_lockout_minutes: int = Field(15, ge=1, le=1440)

    @model_validator(mode="after")
    def validate_production_invariants(self) -> "Settings":
        # Fail-fast validation in production mode
        if self.env.lower() in ("production", "prod"):
            insecure_marker = "dev-jwt-secret"
            if insecure_marker in self.jwt_secret or len(self.jwt_secret) < 32:
                raise ValueError(
                    "FATAL: LUMINIA_JWT_SECRET must be explicitly set to a unique, "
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
