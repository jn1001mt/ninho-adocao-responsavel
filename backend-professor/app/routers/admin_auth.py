from fastapi import APIRouter, Depends, HTTPException, Request, Response

from app.core.security import (
    SESSION_COOKIE_NAME,
    check_login_rate_limit,
    clear_login_attempts,
    create_session,
    get_current_admin,
    get_session_ttl,
    invalidate_session,
    is_cookie_secure,
    record_failed_login,
    require_admin_csrf,
    verify_admin_credentials,
    verify_csrf_origin,
)
from app.schemas.auth_schema import AdminLoginRequest, AdminMeResponse

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.post("/login", summary="Login exclusivo do administrador único")
def admin_login(dados: AdminLoginRequest, request: Request, response: Response):
    verify_csrf_origin(request)
    client_ip = request.client.host if request.client else "unknown"
    check_login_rate_limit(client_ip, dados.email)

    if not verify_admin_credentials(dados.email, dados.password):
        record_failed_login(client_ip, dados.email)
        raise HTTPException(status_code=401, detail="Credenciais inválidas.")

    clear_login_attempts(client_ip, dados.email)
    invalidate_session(request.cookies.get(SESSION_COOKIE_NAME))
    session_id = create_session(dados.email.strip())

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_id,
        httponly=True,
        samesite="lax",
        secure=is_cookie_secure(),
        max_age=get_session_ttl(),
        path="/",
    )

    return {
        "mensagem": "Login realizado com sucesso.",
        "email": dados.email.strip(),
    }


@router.post("/logout", summary="Encerrar sessão administrativa")
def admin_logout(
    request: Request,
    response: Response,
    _: str = Depends(require_admin_csrf),
):
    session_id = request.cookies.get(SESSION_COOKIE_NAME)
    invalidate_session(session_id)
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        samesite="lax",
        secure=is_cookie_secure(),
        path="/",
    )
    return {"mensagem": "Sessão encerrada com sucesso."}


@router.get("/me", response_model=AdminMeResponse, summary="Verificar sessão administrativa")
def admin_me(admin_email: str = Depends(get_current_admin)):
    return AdminMeResponse(email=admin_email, authenticated=True)
