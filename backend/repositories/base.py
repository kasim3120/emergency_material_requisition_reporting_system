# DIP + ISP: 抽象介面，上層模組依賴此介面而非具體實作
from abc import ABC, abstractmethod


class IMaterialRepository(ABC):

    @abstractmethod
    def insert(self, material_no: str, description: str, quantity: float,
               unit: str, requester: str, department: str,
               warehouse_staff: str, note: str) -> dict:
        ...

    @abstractmethod
    def get_all(self) -> list[dict]:
        ...

    @abstractmethod
    def get_by_id(self, material_id: int) -> dict | None:
        ...

    @abstractmethod
    def update(self, material_id: int, fields: dict) -> dict | None:
        ...

    @abstractmethod
    def delete(self, material_id: int) -> bool:
        ...


class IMaterialOrderRepository(ABC):

    @abstractmethod
    def insert(self, material_id: int | None, material_no: str, description: str,
               quantity: float, unit: str, requester: str, department: str,
               warehouse_staff: str, note: str) -> dict:
        ...

    @abstractmethod
    def get_all(self) -> list[dict]:
        ...

    @abstractmethod
    def get_by_id(self, order_id: int) -> dict | None:
        ...

    @abstractmethod
    def update_status(self, order_id: int, status: str) -> dict | None:
        ...

    @abstractmethod
    def update(self, order_id: int, fields: dict) -> dict | None:
        ...

    @abstractmethod
    def delete(self, order_id: int) -> bool:
        ...
