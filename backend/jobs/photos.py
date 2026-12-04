import io
import uuid

from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_PHOTOS = 5
MAX_SIDE = 1600
MAX_BYTES = 8 * 1024 * 1024


def clean_image(uploaded):
    """Open an uploaded image, fix its rotation, drop all metadata (such as the GPS
    location), shrink it, and return it as a fresh JPEG."""
    if uploaded.size > MAX_BYTES:
        raise ValueError("The photo is too large. Please use one under 8 MB.")

    try:
        image = Image.open(uploaded)
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise ValueError("This file is not a valid image.") from None

    image.thumbnail((MAX_SIDE, MAX_SIDE))

    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=82, optimize=True)
    return ContentFile(buffer.getvalue(), name=f"{uuid.uuid4().hex}.jpg")