# SRP: 只負責 material 相關的 HTTP 路由
from fastapi import APIRouter, Depends, HTTPException
from models import MaterialCreate, MaterialUpdate
from services.material_service import MaterialService
from services.material_order_service import MaterialOrderService
from dependencies import get_material_service, get_material_order_service

router = APIRouter(prefix="/api/material", tags=["material"])


@router.get("/")
def list_materials(service: MaterialService = Depends(get_material_service)):
    try:
        return service.get_all()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/")
def create_material(
    req: MaterialCreate,
    service: MaterialService = Depends(get_material_service),
):
    try:
        return service.create(
            req.material_no, req.description, req.quantity, req.unit,
            req.requester, req.department, req.warehouse_staff, req.note,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{material_id}")
def get_material(
    material_id: int,
    service: MaterialService = Depends(get_material_service),
):
    try:
        return service.get_by_id(material_id)
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{material_id}")
def update_material(
    material_id: int,
    req: MaterialUpdate,
    service: MaterialService = Depends(get_material_service),
):
    try:
        fields = req.model_dump(exclude_none=True)
        return service.update(material_id, fields)
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{material_id}")
def delete_material(
    material_id: int,
    service: MaterialService = Depends(get_material_service),
):
    try:
        service.delete(material_id)
        return {"success": True}
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{material_id}/material-order")
def create_order_from_material(
    material_id: int,
    order_service: MaterialOrderService = Depends(get_material_order_service),
):
    try:
        return order_service.create_from_material(material_id)
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
