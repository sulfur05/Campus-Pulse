from pydantic import BaseModel, Field


class StudentLoginRequest(BaseModel):
    email: str = Field(min_length=3)
    roll_number: str = Field(min_length=1)
    role: str = "student"


class StudentOTPVerifyRequest(BaseModel):
    email: str = Field(min_length=3)
    roll_number: str = Field(min_length=1)
    otp: str = Field(min_length=4, max_length=10)


class AdminLoginRequest(BaseModel):
    email: str = Field(min_length=3)
    password: str = Field(min_length=1)


class AuthUserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str
    roll_number: str | None = None
    verified: bool = True


