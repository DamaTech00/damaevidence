import uuid
from pydantic import BaseModel


class ImportResultSchema(BaseModel):
    project_id: uuid.UUID
    filename: str
    format: str
    source_db: str
    total_parsed: int
    imported: int
    duplicates: int
    errors: int
    message: str
