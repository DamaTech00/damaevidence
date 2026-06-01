import uuid
from datetime import datetime
from pydantic import BaseModel, ConfigDict
from app.models.fulltext import ConversionStatus


class FullTextDocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    article_id: uuid.UUID
    project_id: uuid.UUID
    uploaded_by: uuid.UUID
    original_filename: str
    file_size_bytes: int | None
    status: ConversionStatus
    page_count: int | None
    word_count: int | None
    image_count: int | None
    error_message: str | None
    uploaded_at: datetime
    converted_at: datetime | None


class FullTextContentOut(FullTextDocumentOut):
    """Includes the full markdown content."""
    markdown: str | None
