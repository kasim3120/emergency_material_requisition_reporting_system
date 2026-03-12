# SRP: 只負責 material_order 業務邏輯
# DIP: 依賴抽象 IMaterialOrderRepository 與 IMaterialRepository
from repositories.base import IMaterialOrderRepository, IMaterialRepository

VALID_STATUSES = ("pending", "reported")


class MaterialOrderService:

    def __init__(self, order_repo: IMaterialOrderRepository,
                 material_repo: IMaterialRepository) -> None:
        self._order_repo = order_repo
        self._material_repo = material_repo

    def create_from_material(self, material_id: int) -> dict:
        material = self._material_repo.get_by_id(material_id)
        if material is None:
            raise LookupError(f"Material {material_id} not found")
        return self._order_repo.insert(
            material_id=material_id,
            material_no=material["material_no"],
            description=material["description"],
            quantity=material["quantity"],
            unit=material["unit"],
            requester=material["requester"],
            department=material["department"],
            warehouse_staff=material["warehouse_staff"],
            note=material["note"],
        )

    def create(self, material_no: str, description: str, quantity: float,
               unit: str, requester: str, department: str,
               warehouse_staff: str, note: str) -> dict:
        if not material_no.strip():
            raise ValueError("料號不能為空")
        return self._order_repo.insert(
            material_id=None,
            material_no=material_no.strip(),
            description=description,
            quantity=quantity,
            unit=unit,
            requester=requester,
            department=department,
            warehouse_staff=warehouse_staff,
            note=note,
        )

    def get_all(self) -> list[dict]:
        return self._order_repo.get_all()

    def get_by_id(self, order_id: int) -> dict:
        row = self._order_repo.get_by_id(order_id)
        if row is None:
            raise LookupError(f"MaterialOrder {order_id} not found")
        return row

    def update_status(self, order_id: int, status: str) -> dict:
        if status not in VALID_STATUSES:
            raise ValueError(f"Invalid status. Options: {VALID_STATUSES}")
        row = self._order_repo.update_status(order_id, status)
        if row is None:
            raise LookupError(f"MaterialOrder {order_id} not found")
        return row

    def update(self, order_id: int, fields: dict) -> dict:
        if "material_no" in fields and not fields["material_no"].strip():
            raise ValueError("料號不能為空")
        row = self._order_repo.update(order_id, fields)
        if row is None:
            raise LookupError(f"MaterialOrder {order_id} not found")
        return row

    def delete(self, order_id: int) -> None:
        if not self._order_repo.delete(order_id):
            raise LookupError(f"MaterialOrder {order_id} not found")
