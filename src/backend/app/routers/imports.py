"""
Import router.

POST /projects/{project_id}/import
  - Accepts multipart file upload (.ris, .nbib, .bib, .csv)
  - Detects format automatically
  - Runs deduplication
  - Returns ImportResultSchema summary

Also supports importing multiple files in one call (multiple file fields).
"""

import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.access import require_member
from app.core.deps import get_current_user_id
from app.models.project import ProjectRole
from app.database import get_db
from app.schemas.imports import ImportResultSchema
from app.services.import_pipeline import (
    ImportResult,
    UnsupportedFormatError,
    detect_format,
    detect_source_db,
    run_import,
)

router = APIRouter(prefix="/projects/{project_id}", tags=["import"])

MAX_FILE_SIZE_MB = 20


@router.post(
    "/import",
    response_model=list[ImportResultSchema],
    status_code=status.HTTP_201_CREATED,
    summary="Import references from .ris / .nbib / .bib / .csv",
)
async def import_references(
    project_id: uuid.UUID,
    files: list[UploadFile] = File(..., description="One or more reference files"),
    db: AsyncSession = Depends(get_db),
    user_id: uuid.UUID = Depends(get_current_user_id),
):
    """
    Upload one or more reference files. Each file is parsed, deduplicated,
    and saved to the project. Returns a summary per file.

    Supported formats:
    - `.ris` / `.nbib` — PubMed, Embase, Cochrane, Scopus, WoS exports
    - `.bib` — BibTeX (Mendeley, Zotero, EndNote)
    - `.csv` — CSV export (PubMed MyNCBI, Scopus, generic)
    """
    await require_member(db, project_id, user_id, ProjectRole.pi)
    if not files:
        raise HTTPException(status_code=422, detail="At least one file is required")

    results: list[ImportResultSchema] = []

    for upload in files:
        filename = upload.filename or "unknown"
        ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

        # Size check
        raw = await upload.read()
        if len(raw) > MAX_FILE_SIZE_MB * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail=f"{filename}: file too large (max {MAX_FILE_SIZE_MB} MB)",
            )

        # Decode
        try:
            content = raw.decode("utf-8")
        except UnicodeDecodeError:
            try:
                content = raw.decode("latin-1")  # some RIS exports from old tools
            except UnicodeDecodeError:
                raise HTTPException(
                    status_code=422,
                    detail=f"{filename}: could not decode file (try UTF-8 or Latin-1)",
                )

        # Detect format
        try:
            fmt = detect_format(filename, content)
        except UnsupportedFormatError as e:
            raise HTTPException(status_code=422, detail=str(e))

        # Run pipeline
        result: ImportResult = await run_import(
            db=db,
            project_id=project_id,
            filename=filename,
            content=content,
        )

        # Build human-readable message
        if result.imported == 0 and result.total_parsed == 0:
            msg = "File appears empty or contains no valid records."
        elif result.imported == 0:
            msg = f"All {result.total_parsed} records were duplicates — nothing new added."
        else:
            msg = (
                f"{result.imported} new articles added. "
                f"{result.duplicates} duplicate(s) skipped."
            )
            if result.errors:
                msg += f" {result.errors} record(s) had parse errors."

        results.append(
            ImportResultSchema(
                project_id=project_id,
                filename=filename,
                format=fmt,
                source_db=result.source_db,
                total_parsed=result.total_parsed,
                imported=result.imported,
                duplicates=result.duplicates,
                errors=result.errors,
                message=msg,
            )
        )

    return results


@router.get(
    "/import/supported-formats",
    tags=["import"],
    summary="List supported import formats",
)
async def supported_formats():
    return {
        "formats": [
            {
                "extension": ".ris",
                "name": "RIS",
                "sources": ["PubMed", "Embase", "Cochrane", "Scopus", "Web of Science"],
            },
            {
                "extension": ".nbib",
                "name": "NBIB (PubMed native)",
                "sources": ["PubMed"],
            },
            {
                "extension": ".bib",
                "name": "BibTeX",
                "sources": ["Zotero", "Mendeley", "EndNote", "Google Scholar"],
            },
            {
                "extension": ".csv",
                "name": "CSV",
                "sources": ["PubMed MyNCBI", "Scopus", "Rayyan (migration)", "generic"],
            },
        ],
        "max_file_size_mb": MAX_FILE_SIZE_MB,
    }
