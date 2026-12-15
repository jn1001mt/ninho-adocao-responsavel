from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_admin, require_admin_csrf
from app.models.adocao import SolicitacaoAdocao
from app.schemas.adocao_schema import (
    AdocaoAdminResponse,
    AdocaoCreate,
    AdocaoPublicResponse,
    AdocaoStatusUpdate,
)

public_router = APIRouter(prefix="/adocoes", tags=["Adoções"])
admin_router = APIRouter(prefix="/admin/adocoes", tags=["Admin - Adoções"])

# Armazenamento em memória sem limite artificial de solicitações
solicitacoes: list[SolicitacaoAdocao] = []
proximo_id: int = 1


def _buscar_por_id(solicitacao_id: int) -> SolicitacaoAdocao:
    for solicitacao in solicitacoes:
        if solicitacao.id == solicitacao_id:
            return solicitacao
    raise HTTPException(
        status_code=404,
        detail="Solicitação de adoção não encontrada.",
    )


@public_router.post(
    "",
    response_model=AdocaoPublicResponse,
    status_code=201,
    summary="Enviar solicitação de adoção",
)
def criar_solicitacao_adocao(dados: AdocaoCreate):
    global proximo_id

    nova_solicitacao = SolicitacaoAdocao(
        id=proximo_id,
        **dados.model_dump(),
    )
    solicitacoes.append(nova_solicitacao)
    proximo_id += 1

    return AdocaoPublicResponse(
        id=nova_solicitacao.id,
        status=nova_solicitacao.status,
        mensagem="Solicitação de adoção registrada com sucesso.",
    )


@admin_router.get(
    "",
    response_model=list[AdocaoAdminResponse],
    summary="Listar solicitações de adoção (admin)",
)
def listar_solicitacoes_admin(_: str = Depends(get_current_admin)):
    return [solicitacao.to_dict() for solicitacao in solicitacoes]


@admin_router.patch(
    "/{solicitacao_id}",
    response_model=AdocaoAdminResponse,
    summary="Atualizar status da solicitação de adoção (admin)",
)
def atualizar_status_solicitacao(
    solicitacao_id: int,
    dados: AdocaoStatusUpdate,
    _: str = Depends(require_admin_csrf),
):
    solicitacao = _buscar_por_id(solicitacao_id)
    solicitacao.status = dados.status
    return solicitacao.to_dict()
