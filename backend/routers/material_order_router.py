# SRP: 只負責 material_order 相關的 HTTP 路由
from fastapi import APIRouter, Depends, HTTPException
from models import MaterialOrderCreate, MaterialOrderStatusUpdate, MaterialOrderUpdate
from services.material_order_service import MaterialOrderService
from dependencies import get_material_order_service

router = APIRouter(prefix="/api/material-orders", tags=["material-orders"])


@router.get("/")
def list_orders(service: MaterialOrderService = Depends(get_material_order_service)):
    try:
        return service.get_all()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/")
def create_order(
    req: MaterialOrderCreate,
    service: MaterialOrderService = Depends(get_material_order_service),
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


@router.get("/{order_id}")
def get_order(
    order_id: int,
    service: MaterialOrderService = Depends(get_material_order_service),
):
    try:
        return service.get_by_id(order_id)
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{order_id}")
def update_order_status(
    order_id: int,
    req: MaterialOrderStatusUpdate,
    service: MaterialOrderService = Depends(get_material_order_service),
):
    try:
        return service.update_status(order_id, req.status)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/{order_id}")
def update_order(
    order_id: int,
    req: MaterialOrderUpdate,
    service: MaterialOrderService = Depends(get_material_order_service),
):
    try:
        return service.update(order_id, req.model_dump(exclude_none=True))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{order_id}")
def delete_order(
    order_id: int,
    service: MaterialOrderService = Depends(get_material_order_service),
):
    try:
        service.delete(order_id)
        return {"success": True}
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
