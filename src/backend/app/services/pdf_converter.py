"""
PDF → Markdown converter using PyMuPDF.

Strategy:
  1. Open PDF page by page
  2. Extract all content blocks (text + images) with their bounding boxes
  3. Sort blocks by (page, y_position, x_position) → preserves reading order
  4. Detect structure: headings (large/bold font), body text, captions
  5. Save images to filesystem: data/fulltext/{article_id}/images/p{page}_{idx}.{ext}
  6. Emit markdown with image references pointing to the API endpoint

The resulting markdown preserves the visual flow of the original PDF:
  Introduction text
  ![Figure 1 · Methods overview](…)
  Figure 1. Overview of the study design.
  More text below the figure…

This is intentional — it matches exactly what the reader would see in the PDF.
"""

from __future__ import annotations

import re
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

# ── Storage paths ──────────────────────────────────────────────────────────────

BASE_DATA = Path(__file__).parent.parent.parent / "data" / "fulltext"


def article_dir(article_id: uuid.UUID) -> Path:
    d = BASE_DATA / str(article_id)
    d.mkdir(parents=True, exist_ok=True)
    return d


def images_dir(article_id: uuid.UUID) -> Path:
    d = article_dir(article_id) / "images"
    d.mkdir(parents=True, exist_ok=True)
    return d


# ── Block types ────────────────────────────────────────────────────────────────

@dataclass
class TextBlock:
    kind: Literal["text"] = "text"
    page: int = 0
    y: float = 0.0
    x: float = 0.0
    text: str = ""
    font_size: float = 11.0
    is_bold: bool = False
    is_italic: bool = False
    color: int = 0        # font color as RGB int (0 = black)


@dataclass
class ImageBlock:
    kind: Literal["image"] = "image"
    page: int = 0
    y: float = 0.0
    x: float = 0.0
    filename: str = ""    # e.g. p3_0.png
    width: int = 0
    height: int = 0
    caption: str = ""     # detected caption from nearby text, if any


Block = TextBlock | ImageBlock


# ── Converter ─────────────────────────────────────────────────────────────────

class ConversionResult:
    def __init__(self):
        self.markdown: str = ""
        self.page_count: int = 0
        self.word_count: int = 0
        self.image_count: int = 0
        self.errors: list[str] = []


def convert_pdf(
    pdf_bytes: bytes,
    article_id: uuid.UUID,
    api_base: str = "",
) -> ConversionResult:
    """
    Convert PDF bytes to markdown.

    api_base: prefix for image URLs, e.g. "http://localhost:8000"
    Images are served at: {api_base}/api/fulltext/{article_id}/images/{filename}
    """
    import fitz  # PyMuPDF

    result = ConversionResult()
    img_dir = images_dir(article_id)
    blocks: list[Block] = []
    img_counter = 0
    seen_xrefs: set[int] = set()   # deduplicate images that appear on multiple pages

    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as e:
        result.errors.append(f"Could not open PDF: {e}")
        return result

    result.page_count = len(doc)

    for page_idx, page in enumerate(doc):
        page_num = page_idx + 1

        # ── Text blocks ───────────────────────────────────────────────────────
        text_dict = page.get_text("dict", flags=fitz.TEXT_PRESERVE_WHITESPACE)
        for block in text_dict.get("blocks", []):
            if block.get("type") != 0:
                continue  # skip image blocks here (handled separately)

            full_text = ""
            max_size = 0.0
            is_bold = False
            is_italic = False
            color = 0

            for line in block.get("lines", []):
                line_text = ""
                for span in line.get("spans", []):
                    t = span.get("text", "").strip()
                    if t:
                        line_text += t + " "
                        sz = span.get("size", 11.0)
                        if sz > max_size:
                            max_size = sz
                        flags = span.get("flags", 0)
                        if flags & 16:  # bold flag
                            is_bold = True
                        if flags & 2:   # italic flag
                            is_italic = True
                        color = span.get("color", 0)
                full_text += line_text.strip() + "\n"

            full_text = full_text.strip()
            if not full_text or len(full_text) < 2:
                continue

            bbox = block.get("bbox", (0, 0, 0, 0))
            blocks.append(TextBlock(
                page=page_num,
                y=bbox[1],
                x=bbox[0],
                text=full_text,
                font_size=max_size or 11.0,
                is_bold=is_bold,
                is_italic=is_italic,
                color=color,
            ))

        # ── Images ────────────────────────────────────────────────────────────
        img_list = page.get_images(full=True)
        for img_info in img_list:
            xref = img_info[0]

            # Skip very small images (decorative borders, logos, etc.)
            # and images we've already seen
            if xref in seen_xrefs:
                continue

            try:
                base_image = doc.extract_image(xref)
            except Exception:
                continue

            img_bytes = base_image.get("image", b"")
            img_ext = base_image.get("ext", "png")
            img_w = base_image.get("width", 0)
            img_h = base_image.get("height", 0)

            # Skip tiny images (< 50px in any dimension — likely artifacts)
            if img_w < 50 or img_h < 50:
                continue
            # Skip if image bytes are suspiciously small (< 1KB)
            if len(img_bytes) < 1024:
                continue

            seen_xrefs.add(xref)

            # Get position on page
            y_pos = 0.0
            x_pos = 0.0
            try:
                rects = page.get_image_rects(xref)
                if rects:
                    y_pos = float(rects[0].y0)
                    x_pos = float(rects[0].x0)
            except Exception:
                pass

            # Save image file
            filename = f"p{page_num}_{img_counter}.{img_ext}"
            img_path = img_dir / filename
            img_path.write_bytes(img_bytes)
            img_counter += 1

            blocks.append(ImageBlock(
                page=page_num,
                y=y_pos,
                x=x_pos,
                filename=filename,
                width=img_w,
                height=img_h,
            ))

    doc.close()

    result.image_count = img_counter

    # Sort all blocks: page first, then y position, then x
    blocks.sort(key=lambda b: (b.page, b.y, b.x))

    # ── Attach captions to images ─────────────────────────────────────────────
    # A caption is a short text block immediately after an image
    # with keywords like "figure", "fig.", "table" or starts with a number
    _attach_captions(blocks)

    # ── Render to markdown ────────────────────────────────────────────────────
    lines: list[str] = []
    current_page = 0
    prev_was_heading = False

    for block in blocks:
        # Page separator
        if block.page != current_page:
            current_page = block.page
            if current_page > 1:
                lines.append(f"\n---\n*Página {current_page}*\n")

        if isinstance(block, ImageBlock):
            img_url = f"{api_base}/api/fulltext/{article_id}/images/{block.filename}"
            alt = block.caption or f"Figura · p.{block.page}"
            lines.append(f"\n![{alt}]({img_url})\n")
            if block.caption:
                lines.append(f"*{block.caption}*\n")
            prev_was_heading = False

        elif isinstance(block, TextBlock):
            text = _clean_text(block.text)
            if not text:
                continue

            # Skip captions that we already attached to images
            if getattr(block, "_is_caption", False):
                continue

            md_line = _to_markdown(text, block)
            lines.append(md_line)
            prev_was_heading = md_line.startswith("#")

    markdown = "\n".join(lines)
    # Clean up excessive blank lines
    markdown = re.sub(r"\n{4,}", "\n\n\n", markdown)

    result.markdown = markdown
    result.word_count = len(markdown.split())

    return result


# ── Helpers ───────────────────────────────────────────────────────────────────

_CAPTION_RE = re.compile(
    r"^(fig(ure|\.)?|table|appendix|supplementary|figure\s*\d|fig\.\s*\d|\d+\.)",
    re.IGNORECASE,
)


def _attach_captions(blocks: list[Block]) -> None:
    """
    For each ImageBlock, look at the next text block on the same page.
    If it looks like a caption, attach it and mark the text block.
    """
    for i, block in enumerate(blocks):
        if not isinstance(block, ImageBlock):
            continue
        # Look ahead for caption within same page, close y position
        for j in range(i + 1, min(i + 4, len(blocks))):
            candidate = blocks[j]
            if candidate.page != block.page:
                break
            if not isinstance(candidate, TextBlock):
                continue
            # Must be within ~80 pts below the image
            if candidate.y - (block.y + block.height) > 80:
                break
            text = candidate.text.strip()
            if _CAPTION_RE.match(text) or len(text) < 200:
                block.caption = text[:300]
                candidate._is_caption = True  # type: ignore
                break


def _to_markdown(text: str, block: TextBlock) -> str:
    """Convert a text block to the appropriate markdown."""
    size = block.font_size

    # Heading detection heuristics
    stripped = text.strip()
    is_short = len(stripped) < 120
    no_period = not stripped.endswith(".")

    if size >= 17 or (size >= 14 and block.is_bold and is_short and no_period):
        return f"\n# {stripped}\n"
    if size >= 13 or (size >= 12 and block.is_bold and is_short and no_period):
        return f"\n## {stripped}\n"
    if size >= 11.5 and block.is_bold and is_short and no_period:
        return f"\n### {stripped}\n"

    # Bold / italic inline
    if block.is_bold and block.is_italic:
        return f"\n***{stripped}***\n"
    if block.is_bold and is_short:
        return f"\n**{stripped}**\n"

    return f"\n{stripped}\n"


def _clean_text(text: str) -> str:
    """Remove ligature artifacts and normalize whitespace."""
    # Common PDF ligature artifacts
    replacements = {
        "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl",
        "ﬀ": "ff", "’": "'", "‘": "'",
        "“": '"', "”": '"', "–": "–", "—": "—",
    }
    for char, rep in replacements.items():
        text = text.replace(char, rep)
    # Collapse multiple spaces
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip()
