from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.security import get_allowed_origins
from app.routers.admin_auth import router as admin_auth_router
from app.routers.adocoes import admin_router as adocoes_admin_router
from app.routers.adocoes import public_router as adocoes_public_router
from app.routers.animais import router as animais_router

app = FastAPI(
    title="API Adoção de Animais — Ninho",
    version="1.2.0",
    description="API REST para gerenciamento de animais disponíveis para adoção.",
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, exc: RequestValidationError):
    # Omite campos "input" e "ctx" para não expor dados sensíveis (ex.: senhas) na resposta
    sanitized_errors = [
        {
            "loc": err.get("loc"),
            "msg": err.get("msg"),
            "type": err.get("type"),
        }
        for err in exc.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": sanitized_errors})


@app.exception_handler(Exception)
async def generic_exception_handler(_: Request, __: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "Erro interno do servidor."},
    )


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.url.path.startswith("/admin"):
        response.headers["Cache-Control"] = "no-store"
    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)

app.include_router(animais_router)
app.include_router(admin_auth_router)
app.include_router(adocoes_public_router)
app.include_router(adocoes_admin_router)


@app.get("/", summary="Início")
def inicio():
    return {"mensagem": "API de Adoção de Animais em execução."}
