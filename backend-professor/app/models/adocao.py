class SolicitacaoAdocao:
    """Representação em memória de uma solicitação de adoção no sistema Ninho."""

    def __init__(
        self,
        nome_completo: str,
        email: str,
        telefone: str,
        cidade: str,
        motivo: str,
        status: str = "pendente",
        animal_id: int | None = None,
        animal_nome: str | None = None,
        id: int | None = None,
    ):
        self.id = id
        self.nome_completo = nome_completo
        self.email = email
        self.telefone = telefone
        self.cidade = cidade
        self.motivo = motivo
        self.status = status
        self.animal_id = animal_id
        self.animal_nome = animal_nome

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "nome_completo": self.nome_completo,
            "email": self.email,
            "telefone": self.telefone,
            "cidade": self.cidade,
            "motivo": self.motivo,
            "status": self.status,
            "animal_id": self.animal_id,
            "animal_nome": self.animal_nome,
        }
