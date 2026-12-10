from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer, model_validator


ListingType = Literal["sale", "free", "exchange"]
ListingStatus = Literal["active", "sold", "given_away", "withdrawn", "hidden"]


class ListingCreate(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    description: str = Field(min_length=10, max_length=5000)
    category: str = Field(min_length=2, max_length=80)
    listing_type: ListingType
    price: int | None = Field(default=None, ge=1, le=10000000)
    condition: Literal["new", "like_new", "good", "fair", "not_applicable"]
    pickup_location: str | None = Field(default=None, max_length=160)

    @model_validator(mode="after")
    def validate_price(self):
        if self.listing_type == "sale" and self.price is None:
            raise ValueError("A sale listing needs a price in INR.")
        if self.listing_type != "sale" and self.price is not None:
            raise ValueError("Only sale listings can have a price.")
        return self


class ListingUpdate(ListingCreate):
    status: Literal["active", "sold", "given_away", "withdrawn"] = "active"


class ListingImageResponse(BaseModel):
    id: int
    url: str


class ListingResponse(BaseModel):
    id: int
    owner_id: int
    seller_name: str
    title: str
    description: str
    category: str
    listing_type: str
    price: int | None
    condition: str
    pickup_location: str | None
    status: str
    images: list[ListingImageResponse]
    created_at: datetime
    updated_at: datetime
    is_owner: bool = False

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("created_at", "updated_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


class ContactCreate(BaseModel):
    message: str = Field(min_length=10, max_length=1500)


class ContactRequestResponse(BaseModel):
    id: int
    listing_id: int
    listing_title: str
    message: str
    status: str
    created_at: datetime
    counterparty_name: str | None = None
    counterparty_email: str | None = None

    @field_serializer("created_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


class ContactDecision(BaseModel):
    status: Literal["accepted", "declined"]


class ReportCreate(BaseModel):
    reason: Literal["prohibited", "scam", "spam", "inappropriate", "other"]
    details: str | None = Field(default=None, max_length=1000)


class ReportResponse(BaseModel):
    id: int
    listing_id: int
    listing_title: str
    listing_status: str
    reporter_name: str
    reason: str
    details: str | None
    status: str
    created_at: datetime

    @field_serializer("created_at")
    def serialize_utc(self, value: datetime) -> datetime:
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value
