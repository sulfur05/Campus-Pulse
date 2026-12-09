from fastapi import APIRouter, HTTPException

from app.schemas.chat import ChatRequest, ChatResponse
from app.services.rag_service import answer_question

router = APIRouter(
	prefix="/chat",
	tags=["Chat"]
)


@router.post("", response_model=ChatResponse)
def chat(request: ChatRequest):
	try:
		return answer_question(request.message)
	except RuntimeError as error:
		raise HTTPException(status_code=503, detail=str(error)) from error
