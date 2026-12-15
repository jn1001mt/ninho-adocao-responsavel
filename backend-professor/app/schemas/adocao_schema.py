import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator

StatusSolicitacaoType = Literal["pendente", "aprovada", "recusada"]

_EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class AdocaoCreate(BaseModel):
    nome_completo: str = Field(..., min_length=3, max_length=120)
    email: str = Field(..., min_length=5, max_length=120)
    telefone: str = Field(..., min_length=8, max_length=30)
    cidade: str = Field(..., min_length=2, max_length=100)
    motivo: str = Field(..., min_length=15, max_length=600)
    animal_id: int | None = Field(default=None, ge=1)
    animal_nome: str | None = Field(default=None, max_length=80)

    @field_validator(
        "nome_completo",
        "email",
        "telefone",
        "cidade",
        "motivo",
        "animal_nome",
        mode="before",
    )
    @classmethod
    def strip_text(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, value: str) -> str:
        normalized = value.lower()
        if not _EMAIL_REGEX.match(normalized):
            raise ValueError("Informe um endereço de e-mail válido.")
        return normalized

    @field_validator("telefone")
    @classmethod
    def validate_phone_digits(cls, value: str) -> str:
        digits = re.sub(r"\D", "", value)
        if len(digits) < 10 or len(digits) > 15:
            raise ValueError("Informe um telefone ou WhatsApp válido com DDD.")
        return value


class AdocaoPublicResponse(BaseModel):
    id: int
    status: StatusSolicitacaoType
    mensagem: str


class AdocaoAdminResponse(BaseModel):
    id: int
    nome_completo: str
    email: str
    telefone: str
    cidade: str
    motivo: str
    status: StatusSolicitacaoType
    animal_id: int | None = None
    animal_nome: str | None = None


class AdocaoStatusUpdate(BaseModel):
    status: StatusSolicitacaoType
