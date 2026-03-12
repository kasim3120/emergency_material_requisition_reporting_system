# SRP: 只負責 material 業務邏輯
# DIP: 依賴抽象 IMaterialRepository
from repositories.base import IMaterialRepository


class MaterialService:

    def __init__(self, repo: IMaterialRepository) -> None:
        self._repo = repo

    def create(self, material_no: str, description: str, quantity: float,
               unit: str, requester: str, department: str,
               warehouse_staff: str, note: str) -> dict:
        if not material_no.strip():
            raise ValueError("料號不能為空")
        return self._repo.insert(
            material_no.strip(), description, quantity, unit,
            requester, department, warehouse_staff, note,
        )

    def get_all(self) -> list[dict]:
        return self._repo.get_all()

    def get_by_id(self, material_id: int) -> dict:
        row = self._repo.get_by_id(material_id)
        if row is None:
            raise LookupError(f"Material {material_id} not found")
        return row

    def update(self, material_id: int, fields: dict) -> dict:
        row = self._repo.update(material_id, fields)
        if row is None:
            raise LookupError(f"Material {material_id} not found")
        return row

    def delete(self, material_id: int) -> None:
        if not self._repo.delete(material_id):
            raise LookupError(f"Material {material_id} not found")
