from pydantic import BaseModel, Field


class AdminLoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=1, max_length=200)


class AdminMeResponse(BaseModel):
    email: str
    authenticated: bool = True
