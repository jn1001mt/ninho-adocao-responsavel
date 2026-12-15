class Animal:
    """Representação em memória de um animal disponível no sistema Ninho."""

    def __init__(
        self,
        nome: str,
        especie: str,
        raca: str,
        idade: str,
        porte: str,
        peso: float,
        vacinacao: str,
        castrado: bool,
        status: str = "disponivel",
        descricao: str = "",
        foto: str | None = None,
        id: int | None = None,
    ):
        self.id = id
        self.nome = nome
        self.especie = especie
        self.raca = raca
        self.idade = idade
        self.porte = porte
        self.peso = peso
        self.vacinacao = vacinacao
        self.castrado = castrado
        self.status = status
        self.descricao = descricao
        self.foto = foto

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "nome": self.nome,
            "especie": self.especie,
            "raca": self.raca,
            "idade": self.idade,
            "porte": self.porte,
            "peso": self.peso,
            "vacinacao": self.vacinacao,
            "castrado": self.castrado,
            "status": self.status,
            "descricao": self.descricao,
            "foto": self.foto,
        }
