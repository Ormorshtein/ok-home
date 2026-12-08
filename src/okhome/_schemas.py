"""Request bodies for the API, keeping the field names the web app already uses."""

from __future__ import annotations

import datetime as dt
from typing import Annotated, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

User = Literal["Or", "Kobi"]
OptionalUser = Literal["Or", "Kobi", ""]
Payer = Literal["Or", "Kobi", "Shared"]
FrequencyUnit = Literal["d", "w", "m"]
YearMonth = Annotated[str, Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")]
NonNegative = Annotated[float, Field(ge=0)]


class ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")

    def to_document(self) -> dict:
        return self.model_dump(mode="json", by_alias=True)


class PurchaseRecord(ApiModel):
    purchased_on: dt.date = Field(alias="d")
    bought_by: User = Field(alias="by")
    quantity: NonNegative = Field(alias="q")


class Item(ApiModel):
    name: Annotated[str, Field(min_length=1, max_length=200)]
    emoji: str = ""
    brand: str = ""
    category: str = ""
    area: str = ""
    store: str = ""
    owner: OptionalUser = ""
    freq_n: Annotated[int, Field(ge=1)] = 1
    freq_u: FrequencyUnit = "w"
    qty: NonNegative = 0
    unit: str = ""
    min_qty: Optional[NonNegative] = None
    last: Optional[dt.date] = None
    last_by: OptionalUser = ""
    notes: str = ""
    history: list[PurchaseRecord] = []


class PaymentRecord(ApiModel):
    paid_by: User = Field(alias="by")
    paid_on: dt.date = Field(alias="d")
    amount: NonNegative = Field(alias="amt")


class Payment(ApiModel):
    name: Annotated[str, Field(min_length=1, max_length=200)]
    emoji: str = ""
    amount: NonNegative = 0
    day: Annotated[int, Field(ge=1, le=31)] = 1
    freq: Annotated[int, Field(ge=1, le=12)] = 1
    start: Optional[YearMonth] = None
    category: str = ""
    payer: Payer = "Shared"
    method: str = ""
    auto: bool = False
    notes: str = ""
    paid: dict[YearMonth, PaymentRecord] = {}


class ListsConfig(ApiModel):
    cats: list[str]
    areas: list[str]
    stores: list[str]
    pay_cats: list[str]
    methods: list[str]
    lead: Annotated[int, Field(ge=0, le=14)] = 3
