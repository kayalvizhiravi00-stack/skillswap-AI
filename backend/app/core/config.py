from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://skillswap_user:password@localhost:5432/skillswap_db"
    SECRET_KEY: str = "change-this-secret-key-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    GEMINI_API_KEY: Optional[str] = None
    ENVIRONMENT: str = "development"
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE: int = 5242880

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
