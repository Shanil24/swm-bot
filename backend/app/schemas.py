"""Vorm van de JSON-berichten."""
from typing import Literal

from pydantic import BaseModel, model_validator

from app.bot import controleer


class Vraag(BaseModel):
    vraag: str
    taal: Literal["nl", "en"] | None = None  # gewenste taal van het antwoord; leeg = de taal van de vraag

    @model_validator(mode="after")
    def geldig(self):
        if fout := controleer(self.vraag, self.taal):
            raise ValueError(fout)
        self.vraag = self.vraag.strip()
        return self


class Link(BaseModel):
    url: str
    label: str


class Antwoord(BaseModel):
    antwoord: str
    taal: Literal["nl", "en"]
    intent: str
    confidence: float
    kansen: dict[str, float]
    drempel: float
    doorverwezen: bool  # te onzeker: een medewerker helpt verder
    buiten_onderwerp: bool  # duidelijk geen SWM-vraag: geen doorverwijzing, wel uitleg wat de bot kan
    kans_off_topic: float
    links: list[Link]
