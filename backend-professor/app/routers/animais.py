from fastapi import APIRouter, Depends, HTTPException
from app.core.security import require_admin_csrf
from app.models.animal import Animal
from app.schemas.animal_schema import AnimalCreate, AnimalResponse, AnimalUpdate

router = APIRouter(prefix="/animais", tags=["Animais"])

# Armazenamento em memória sem limite máximo de registros
animais: list[Animal] = []
proximo_id: int = 1


def _buscar_indice_por_id(animal_id: int) -> int:
    for index, animal in enumerate(animais):
        if animal.id == animal_id:
            return index
    raise HTTPException(status_code=404, detail="Animal não encontrado.")


@router.get("", response_model=list[AnimalResponse], summary="Listar animais")
def listar_animais():
    return [animal.to_dict() for animal in animais]


@router.get("/{animal_id}", response_model=AnimalResponse, summary="Consultar animal por ID")
def consultar_animal(animal_id: int):
    index = _buscar_indice_por_id(animal_id)
    return animais[index].to_dict()


@router.post("", response_model=AnimalResponse, status_code=201, summary="Cadastrar animal")
def cadastrar_animal(dados: AnimalCreate, _: str = Depends(require_admin_csrf)):
    global proximo_id

    novo_animal = Animal(
        id=proximo_id,
        **dados.model_dump(),
    )
    animais.append(novo_animal)
    proximo_id += 1

    return novo_animal.to_dict()


@router.put("/{animal_id}", response_model=AnimalResponse, summary="Atualizar animal")
def atualizar_animal(
    animal_id: int,
    dados: AnimalUpdate,
    _: str = Depends(require_admin_csrf),
):
    index = _buscar_indice_por_id(animal_id)
    animal_atualizado = Animal(
        id=animal_id,
        **dados.model_dump(),
    )
    animais[index] = animal_atualizado
    return animal_atualizado.to_dict()


@router.delete("/{animal_id}", summary="Remover animal")
def remover_animal(animal_id: int, _: str = Depends(require_admin_csrf)):
    index = _buscar_indice_por_id(animal_id)
    animais.pop(index)
    return {"mensagem": "Animal removido com sucesso."}
