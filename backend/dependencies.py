# DIP: 集中管理依賴注入
from repositories.material_repository import PostgresMaterialRepository
from repositories.material_order_repository import PostgresMaterialOrderRepository
from services.material_service import MaterialService
from services.material_order_service import MaterialOrderService

_material_repo = PostgresMaterialRepository()
_order_repo = PostgresMaterialOrderRepository()
_material_service = MaterialService(_material_repo)
_material_order_service = MaterialOrderService(_order_repo, _material_repo)


def get_material_service() -> MaterialService:
    return _material_service


def get_material_order_service() -> MaterialOrderService:
    return _material_order_service
