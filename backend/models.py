# SRP: 只負責定義資料模型，不含任何業務邏輯
from typing import Optional
from pydantic import BaseModel


class MaterialCreate(BaseModel):
    material_no: str
    description: str = ""
    quantity: float = 0
    unit: str = ""
    requester: str = ""
    department: str = ""
    warehouse_staff: str = ""
    note: str = ""


class MaterialUpdate(BaseModel):
    material_no: Optional[str] = None
    description: Optional[str] = None
    quantity: Optional[float] = None
    unit: Optional[str] = None
    requester: Optional[str] = None
    department: Optional[str] = None
    warehouse_staff: Optional[str] = None
    note: Optional[str] = None


class MaterialResponse(BaseModel):
    id: int
    material_no: str
    description: str
    quantity: float
    unit: str
    requester: str
    department: str
    warehouse_staff: str
    note: str
    created_at: str


class MaterialOrderCreate(BaseModel):
    material_no: str
    description: str = ""
    quantity: float = 0
    unit: str = ""
    requester: str = ""
    department: str = ""
    warehouse_staff: str = ""
    note: str = ""


class MaterialOrderStatusUpdate(BaseModel):
    status: str


class MaterialOrderUpdate(BaseModel):
    material_no: Optional[str] = None
    description: Optional[str] = None
    quantity: Optional[float] = None
    unit: Optional[str] = None
    requester: Optional[str] = None
    department: Optional[str] = None
    warehouse_staff: Optional[str] = None
    note: Optional[str] = None


class MaterialOrderResponse(BaseModel):
    id: int
    material_id: Optional[int] = None
    material_no: str
    description: str
    quantity: float
    unit: str
    requester: str
    department: str
    warehouse_staff: str
    status: str
    note: str
    created_at: str
    reported_at: Optional[str] = None
