from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

Section = Literal[
    "profile", "projects", "skills", "experience", "education", "certifications"
]
SourceTable = Literal[
    "profiles", "profile_identities", "projects", "skills", "timeline_entries"
]


class Chunk(BaseModel):
    model_config = ConfigDict(extra="forbid")
    chunk_id: str = Field(pattern=r"^[0-9a-f]{64}$")
    source_table: SourceTable
    source_id: str = Field(min_length=1, max_length=250)
    section: Section
    title: str = Field(min_length=1, max_length=250)
    content: str = Field(min_length=1, max_length=1400)
    ordinal: int = Field(ge=0)


class Match(BaseModel):
    model_config = ConfigDict(extra="forbid")
    chunk_id: str = Field(pattern=r"^[0-9a-f]{64}$")
    source_table: SourceTable
    source_id: str = Field(min_length=1, max_length=250)
    section: Section
    title: str = Field(min_length=1, max_length=250)
    content: str = Field(min_length=1, max_length=1400)
    similarity: float = Field(ge=-1.00001, le=1.00001, allow_inf_nan=False)


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    question: str = Field(min_length=1, max_length=500)
    previous_questions: list[str] = Field(default_factory=list, max_length=2)
    needs_contact: bool = False

    @field_validator("previous_questions")
    @classmethod
    def validate_history(cls, value: list[str]) -> list[str]:
        result = [s.strip() for s in value]
        if any(not s or len(s) > 250 for s in result):
            raise ValueError("Previous questions must be 1-250 characters.")
        return result


class Selection(BaseModel):
    """Gemini chooses evidence IDs; it cannot supply answer text or URLs."""

    model_config = ConfigDict(extra="forbid")
    evidence_ids: list[int] = Field(max_length=5)


class Source(BaseModel):
    citation: int
    source_table: SourceTable
    source_id: str
    section: Section
    title: str
    excerpt: str


class ContactAction(BaseModel):
    type: Literal["contact_section"] = "contact_section"
    target: Literal["contact"] = "contact"
    label: str = "Contact Dhanush by email"


class ChatResponse(BaseModel):
    status: Literal[
        "answered",
        "insufficient_context",
        "contact",
        "blocked",
        "unavailable",
        "rate_limited",
    ]
    answer: str
    sources: list[Source] = Field(default_factory=list)
    action: ContactAction | None = None
