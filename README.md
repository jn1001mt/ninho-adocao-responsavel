# Ninho — Adoção Responsável

Ninho é um projeto web para aproximar animais e pessoas interessadas em adoção responsável. O projeto reúne uma interface pública para conhecer animais e solicitar adoção, uma área administrativa e uma API REST para gerenciar animais e adoções.

## Estrutura

- `index.html`: página pública do projeto.
- `admin.html`: interface de administração e login.
- `css/`: estilos das páginas.
- `js/`: comportamento da interface e integração com a API.
- `assets/img/`: imagens usadas pelo site.
- `backend-professor/app/main.py`: aplicação FastAPI.
- `backend-professor/app/routers/`: endpoints de animais, adoções e autenticação administrativa.
- `backend-professor/app/schemas/`: validação dos dados da API com Pydantic.
- `backend-professor/app/core/security.py`: autenticação, sessões e controles de segurança.
- `backend-professor/.env.example`: referência das variáveis de ambiente esperadas.
- `backend-professor/requisitos.txt`: requisitos funcionais e regras do trabalho.

## Tecnologias

Frontend em HTML, CSS e JavaScript. Backend em Python com FastAPI e Pydantic; a API usa Uvicorn para execução e Argon2id para verificar a senha administrativa.

## Instalação e execução

É necessário ter Python instalado. Abra dois terminais na pasta raiz do projeto: um para a API e outro para o site.

### Backend

No primeiro terminal, crie e ative um ambiente virtual e instale as dependências:

```powershell
cd backend-professor
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install "fastapi[standard]" argon2-cffi
```

No macOS/Linux, ative o ambiente virtual com `source .venv/bin/activate` no lugar do comando de ativação do PowerShell.

Configure a conta administrativa no mesmo terminal. Gere o hash Argon2id a partir da senha escolhida; a senha é solicitada sem ser exibida:

```powershell
$env:APP_ENV = "development"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD_HASH = python -c "from getpass import getpass; from argon2 import PasswordHasher; print(PasswordHasher().hash(getpass()))"
```

Essas variáveis são lidas pelo processo do backend. O arquivo `.env.example` serve como referência; a aplicação não carrega automaticamente um arquivo `.env`.

Ainda no diretório `backend-professor`, inicie a API:

```powershell
python -m uvicorn app.main:app --reload
```

A API estará em `http://127.0.0.1:8000`. A documentação interativa fica em `/docs` e `/redoc`.

### Frontend

No segundo terminal, mantenha a pasta raiz do projeto como diretório atual e inicie um servidor estático:

```powershell
python -m http.server 5500
```

Acesse `http://127.0.0.1:5500` para abrir o site. A interface administrativa fica em `http://127.0.0.1:5500/admin.html`. Mantenha os dois servidores em execução enquanto usa o sistema.

Em produção, configure `APP_ENV=production`, um `SESSION_SECRET` aleatório com pelo menos 32 caracteres, `COOKIE_SECURE=true` e `ALLOWED_ORIGINS` com a origem real do frontend. Não publique valores reais de configuração.

## Documentação adicional

A documentação detalhada da API e exemplos de requisições estão em [`backend-professor/README.md`](backend-professor/README.md).