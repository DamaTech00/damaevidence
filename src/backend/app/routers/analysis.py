"""
Analysis helpers.

  POST /analysis/meta-suggestions   planning checklist for a meta-analysis (no AI, no data leaves)
  GET  /charts/templates            chart templates the front end can render
  POST /charts/voice-spec           spoken/typed instruction -> validated chart spec
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.database import get_db
from app.models.user import User
from app.services import chart_voice
from app.services.crypto import EncryptionUnavailable
from app.services.llm import LLMError, resolve_llm
from app.services.meta_suggest import MetaInputs, Suggestion, suggest

router = APIRouter(tags=["analysis"])


class SuggestionsOut(BaseModel):
    suggestions: list[Suggestion]
    disclaimer: str = (
        "Decision support from fixed rules, not a statistical review. "
        "Check the plan with a methodologist and register it before looking at results."
    )


@router.post("/analysis/meta-suggestions", response_model=SuggestionsOut)
async def meta_suggestions(body: MetaInputs, _: User = Depends(get_current_user)):
    return SuggestionsOut(suggestions=suggest(body))


class VoiceSpecRequest(BaseModel):
    transcript: str = Field(..., min_length=2, max_length=1000)
    current: chart_voice.ChartSpec | None = None
    # Off by default: when on, the sentence is sent to the model the user connected.
    use_ai: bool = False


@router.get("/charts/templates")
async def templates(_: User = Depends(get_current_user)):
    return [{"id": k, "label": v} for k, v in chart_voice.TEMPLATES.items()]


@router.post("/charts/voice-spec", response_model=chart_voice.ParseResult)
async def voice_spec(
    body: VoiceSpecRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = chart_voice.parse_rules(body.transcript, body.current)
    if body.use_ai and (len(result.understood) < 2):
        try:
            llm = await resolve_llm(db, user.id, purpose="fast")
            if llm is not None:
                prompt = (
                    f"Current spec: {(body.current or chart_voice.ChartSpec()).model_dump_json(exclude_none=True)}\n"
                    f"Request: {body.transcript!r}"
                )
                reply = await llm.complete(prompt, system=chart_voice.AI_SYSTEM, max_tokens=300)
                result = chart_voice.merge_ai(result, reply.text)
                await db.commit()
        except (LLMError, EncryptionUnavailable) as exc:
            raise HTTPException(status_code=502, detail=str(exc))
    return result
