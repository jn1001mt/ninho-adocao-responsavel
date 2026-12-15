import re
from typing import Literal
from pydantic import BaseModel, Field, field_validator

EspecieType = Literal["cao", "gato", "outro"]
PorteType = Literal["pequeno", "medio", "grande"]
VacinacaoType = Literal["em_dia", "parcial", "nao_vacinado", "em_avaliacao"]
StatusAdocaoType = Literal["disponivel", "em_processo", "adotado"]

_DATA_IMAGE_RE = re.compile(
    r"^data:image/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$",
    re.IGNORECASE,
)


class AnimalBase(BaseModel):
    nome: str = Field(..., min_length=2, max_length=80)
    especie: EspecieType
    raca: str = Field(..., min_length=2, max_length=80)
    idade: str = Field(..., min_length=2, max_length=40)
    porte: PorteType
    peso: float = Field(..., gt=0, le=120)
    vacinacao: VacinacaoType
    castrado: bool
    status: StatusAdocaoType = "disponivel"
    descricao: str = Field(..., min_length=10, max_length=600)
    foto: str | None = Field(default=None, max_length=3_000_000)

    @field_validator("nome", "raca", "idade", "descricao", mode="before")
    @classmethod
    def strip_text(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("foto", mode="before")
    @classmethod
    def validate_foto(cls, value: object) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Formato de foto inválido.")
        cleaned = value.strip()
        if not cleaned:
            return None
        if not _DATA_IMAGE_RE.match(cleaned):
            raise ValueError("A foto deve estar em JPG, JPEG, PNG ou WEBP válido.")
        return cleaned


class AnimalCreate(AnimalBase):
    pass


class AnimalUpdate(AnimalBase):
    pass


class AnimalResponse(AnimalBase):
    id: int
