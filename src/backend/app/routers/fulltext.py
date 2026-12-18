"""
Full-text router.

Upload + conversion:
  POST  /projects/{id}/articles/{id}/fulltext/upload
        → upload PDF, trigger async conversion, return document metadata

  GET   /projects/{id}/articles/{id}/fulltext
        → get document metadata + markdown (if done)

  GET   /projects/{id}/articles/{id}/fulltext/status
        → lightweight status check (pending/processing/done/failed)

Image serving:
  GET   /api/fulltext/{article_id}/images/{filename}
        → serve a converted image file (no auth — URLs are unguessable enough)

List:
  GET   /projects/{id}/fulltext
        → list all articles with fulltext status (for the queue)

Decision:
  POST  /projects/{id}/articles/{id}/decision?phase=fulltext
        → same endpoint as screening, just phase=fulltext
"""

import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, UploadFile, File, status
from fastapi.responses import FileResponse
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.access import require_member
from app.core.deps import get_current_user_id
from app.core.signing import sign_markdown_images, verify_image
from app.database import get_db
from app.models.article import Article
from app.models.fulltext import ConversionStatus, FullTextDocument
from app.models.project import ProjectRole
from app.schemas.fulltext import FullTextContentOut, FullTextDocumentOut
from app.services.pdf_converter import article_dir, convert_pdf, images_dir

router = APIRouter(tags=["fulltext"])

MAX_PDF_MB = 50


# ── Image serving (signed, short-lived link — see core/signing.py) ────────────

@router.get(
    "/api/fulltext/{article_id}/images/{filename}",
    include_in_schema=False,
)
async def serve_image(article_id: uuid.UUID, filename: str, t: str = ""):
    if not verify_image(article_id, filename, t):
        raise HTTPException(status_code=403, detail="Link expired or invalid")
    base = images_dir(article_id).resolve()
    img_path = (base / filename).resolve()
    if base not in img_path.parents or not img_path.is_file():
        raise HTTPException(status_code=404, detail="Image not found")

    ext = filename.rsplit(".", 1)[-1].lower()
    media = {
        "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
        "gif": "image/gif", "webp": "image/webp", "tiff": "image/tiff",
    }.get(ext, "application/octet-stream")

    return FileResponse(img_path, media_type=media)


# ── Member check helper ────────────────────────────────────────────────────────

async def _assert_member(
    db: AsyncSession,
    project_id: uuid.UUID,
    user_id: uuid.UUID,
    min_role: ProjectRole = ProjectRole.observer,
):
    await require_member(db, project_id, user_id, min_role)


# ── Upload ────────────────────────────────────────────────────────────────────

@router.post(
    "/projects/{project_id}/articles/{article_id}/fulltext/upload",
    response_model=FullTextDocumentOut,
    status_code=status.HTTP_201_CREATED,
    summary="Upload PDF for full-text review — triggers conversion",
)
async def upload_pdf(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    request: Request,
    file: UploadFile = File(..., description="PDF file"),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id, ProjectRole.reviewer)

    # Validate article belongs to project
    art_q = await db.execute(
        select(Article).where(and_(Article.id == article_id, Article.project_id == project_id))
    )
    if not art_q.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Article not found")

    # Check file type
    if file.content_type not in ("application/pdf", "application/octet-stream"):
        filename_lower = (file.filename or "").lower()
        if not filename_lower.endswith(".pdf"):
            raise HTTPException(status_code=422, detail="Only PDF files are accepted")

    raw = await file.read()
    if len(raw) > MAX_PDF_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"PDF too large (max {MAX_PDF_MB} MB)")

    # Upsert document row
    q = await db.execute(
        select(FullTextDocument).where(FullTextDocument.article_id == article_id)
    )
    doc = q.scalar_one_or_none()

    if doc:
        # Re-upload: reset and reconvert
        doc.original_filename = file.filename or "document.pdf"
        doc.file_size_bytes = len(raw)
        doc.status = ConversionStatus.pending
        doc.markdown = None
        doc.page_count = None
        doc.word_count = None
        doc.image_count = None
        doc.error_message = None
        doc.converted_at = None
        doc.uploaded_by = user_id
    else:
        doc = FullTextDocument(
            article_id=article_id,
            project_id=project_id,
            uploaded_by=user_id,
            original_filename=file.filename or "document.pdf",
            file_size_bytes=len(raw),
            status=ConversionStatus.pending,
        )
        db.add(doc)

    await db.commit()
    await db.refresh(doc)

    # Save raw PDF to disk (for re-conversion if needed)
    pdf_path = article_dir(article_id) / "original.pdf"
    pdf_path.write_bytes(raw)

    # Determine API base URL for image links
    api_base = str(request.base_url).rstrip("/")

    # Trigger conversion in background
    doc_id = doc.id
    background_tasks.add_task(
        _run_conversion,
        doc_id=doc_id,
        article_id=article_id,
        pdf_bytes=raw,
        api_base=api_base,
    )

    return FullTextDocumentOut.model_validate(doc)


async def _run_conversion(
    doc_id: uuid.UUID,
    article_id: uuid.UUID,
    pdf_bytes: bytes,
    api_base: str,
):
    """Background task: convert PDF and update DB."""
    from app.database import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        q = await db.execute(select(FullTextDocument).where(FullTextDocument.id == doc_id))
        doc = q.scalar_one_or_none()
        if not doc:
            return

        doc.status = ConversionStatus.processing
        await db.commit()

        try:
            result = convert_pdf(pdf_bytes, article_id, api_base)

            if result.errors and not result.markdown:
                doc.status = ConversionStatus.failed
                doc.error_message = "; ".join(result.errors)
            else:
                doc.status = ConversionStatus.done
                doc.markdown = result.markdown
                doc.page_count = result.page_count
                doc.word_count = result.word_count
                doc.image_count = result.image_count
                doc.converted_at = datetime.now(timezone.utc)
                if result.errors:
                    doc.error_message = "Partial: " + "; ".join(result.errors)

        except Exception as e:
            doc.status = ConversionStatus.failed
            doc.error_message = str(e)

        await db.commit()


# ── Get document ──────────────────────────────────────────────────────────────

@router.get(
    "/projects/{project_id}/articles/{article_id}/fulltext",
    response_model=FullTextContentOut,
    summary="Get full-text document — includes markdown when conversion is done",
)
async def get_fulltext(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)

    q = await db.execute(
        select(FullTextDocument).where(
            and_(
                FullTextDocument.article_id == article_id,
                FullTextDocument.project_id == project_id,
            )
        )
    )
    doc = q.scalar_one_or_none()
    if not doc:
        raise HTTPException(
            status_code=404,
            detail="No full-text document uploaded yet for this article",
        )
    out = FullTextContentOut.model_validate(doc)
    out.markdown = sign_markdown_images(out.markdown)
    return out


@router.get(
    "/projects/{project_id}/articles/{article_id}/fulltext/status",
    summary="Lightweight status check for polling",
)
async def fulltext_status(
    project_id: uuid.UUID,
    article_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)

    q = await db.execute(
        select(
            FullTextDocument.status,
            FullTextDocument.page_count,
            FullTextDocument.word_count,
            FullTextDocument.image_count,
            FullTextDocument.error_message,
        ).where(
            and_(
                FullTextDocument.article_id == article_id,
                FullTextDocument.project_id == project_id,
            )
        )
    )
    row = q.first()
    if not row:
        return {"status": "not_uploaded"}

    return {
        "status": row[0],
        "page_count": row[1],
        "word_count": row[2],
        "image_count": row[3],
        "error_message": row[4],
    }


# ── List articles with fulltext queue status ──────────────────────────────────

@router.get(
    "/projects/{project_id}/fulltext",
    summary="List articles needing full-text review with upload status",
)
async def list_fulltext_queue(
    project_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    await _assert_member(db, project_id, user_id)

    # Articles with at least one "include" screening decision
    from app.models.decision import Decision, DecisionValue
    included_q = await db.execute(
        select(Article)
        .where(
            and_(
                Article.project_id == project_id,
                Article.is_duplicate == False,
                Article.id.in_(
                    select(Decision.article_id).where(
                        and_(
                            Decision.project_id == project_id,
                            Decision.phase == "screening",
                            Decision.decision == DecisionValue.include,
                        )
                    ).distinct()
                ),
            )
        )
        .order_by(Article.queue_position.nulls_last())
    )
    articles = included_q.scalars().all()

    # Get all fulltext docs for this project
    docs_q = await db.execute(
        select(FullTextDocument).where(FullTextDocument.project_id == project_id)
    )
    docs_by_article = {d.article_id: d for d in docs_q.scalars().all()}

    return [
        {
            "article_id": str(a.id),
            "title": a.title,
            "authors": a.authors,
            "year": a.year,
            "journal": a.journal,
            "fulltext_status": docs_by_article[a.id].status
            if a.id in docs_by_article
            else "not_uploaded",
            "page_count": docs_by_article[a.id].page_count
            if a.id in docs_by_article
            else None,
        }
        for a in articles
    ]
