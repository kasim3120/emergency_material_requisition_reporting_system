# SRP: 只負責 material_order 的 PostgreSQL 資料存取
from database import get_db_connection
from repositories.base import IMaterialOrderRepository

_TZ = "AT TIME ZONE 'Asia/Taipei'"
_FMT = "YYYY/MM/DD HH24:MI:SS"

VALID_STATUSES = ("pending", "reported")


def _fmt(col: str) -> str:
    return f"TO_CHAR({col} {_TZ}, '{_FMT}') AS {col}"


_SELECT_COLS = f"""
    id, material_id, material_no, description,
    CAST(quantity AS FLOAT) AS quantity,
    unit, requester, department, warehouse_staff,
    status, note,
    {_fmt('created_at')},
    {_fmt('reported_at')}
"""


class PostgresMaterialOrderRepository(IMaterialOrderRepository):

    def insert(self, material_id: int | None, material_no: str, description: str,
               quantity: float, unit: str, requester: str, department: str,
               warehouse_staff: str, note: str) -> dict:
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                f"""
                INSERT INTO material_order
                    (material_id, material_no, description, quantity, unit,
                     requester, department, warehouse_staff, note)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING {_SELECT_COLS}
                """,
                (material_id, material_no, description, quantity, unit,
                 requester, department, warehouse_staff, note),
            )
            row = dict(cur.fetchone())
            conn.commit()
            return row
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def get_all(self) -> list[dict]:
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT {_SELECT_COLS} FROM material_order ORDER BY created_at DESC, id DESC"
            )
            return [dict(r) for r in cur.fetchall()]
        finally:
            conn.close()

    def get_by_id(self, order_id: int) -> dict | None:
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT {_SELECT_COLS} FROM material_order WHERE id = %s",
                (order_id,),
            )
            row = cur.fetchone()
            return dict(row) if row else None
        finally:
            conn.close()

    def update_status(self, order_id: int, status: str) -> dict | None:
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            if status == "reported":
                cur.execute(
                    f"""
                    UPDATE material_order
                    SET status = %s, reported_at = NOW()
                    WHERE id = %s
                    RETURNING {_SELECT_COLS}
                    """,
                    (status, order_id),
                )
            else:
                cur.execute(
                    f"""
                    UPDATE material_order
                    SET status = %s, reported_at = NULL
                    WHERE id = %s
                    RETURNING {_SELECT_COLS}
                    """,
                    (status, order_id),
                )
            row = cur.fetchone()
            conn.commit()
            return dict(row) if row else None
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def update(self, order_id: int, fields: dict) -> dict | None:
        ALLOWED = {"material_no", "description", "quantity", "unit",
                   "requester", "department", "warehouse_staff", "note"}
        safe = {k: v for k, v in fields.items() if k in ALLOWED}
        if not safe:
            return self.get_by_id(order_id)
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            sets = ", ".join(f"{k} = %s" for k in safe)
            cur.execute(
                f"""
                UPDATE material_order SET {sets}
                WHERE id = %s
                RETURNING {_SELECT_COLS}
                """,
                (*safe.values(), order_id),
            )
            row = cur.fetchone()
            conn.commit()
            return dict(row) if row else None
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def delete(self, order_id: int) -> bool:
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute("DELETE FROM material_order WHERE id = %s", (order_id,))
            deleted = cur.rowcount > 0
            conn.commit()
            return deleted
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
