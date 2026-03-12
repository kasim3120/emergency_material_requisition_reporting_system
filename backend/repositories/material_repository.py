# SRP: 只負責 material 的 PostgreSQL 資料存取
from database import get_db_connection
from repositories.base import IMaterialRepository

_TZ = "AT TIME ZONE 'Asia/Taipei'"
_FMT = "YYYY/MM/DD HH24:MI:SS"


def _fmt(col: str) -> str:
    return f"TO_CHAR({col} {_TZ}, '{_FMT}') AS {col}"


_SELECT_COLS = f"""
    id, material_no, description,
    CAST(quantity AS FLOAT) AS quantity,
    unit, requester, department, warehouse_staff, note,
    {_fmt('created_at')}
"""


class PostgresMaterialRepository(IMaterialRepository):

    def insert(self, material_no: str, description: str, quantity: float,
               unit: str, requester: str, department: str,
               warehouse_staff: str, note: str) -> dict:
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                f"""
                INSERT INTO material
                    (material_no, description, quantity, unit, requester,
                     department, warehouse_staff, note)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING {_SELECT_COLS}
                """,
                (material_no, description, quantity, unit, requester,
                 department, warehouse_staff, note),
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
                f"SELECT {_SELECT_COLS} FROM material ORDER BY created_at DESC, id DESC"
            )
            return [dict(r) for r in cur.fetchall()]
        finally:
            conn.close()

    def get_by_id(self, material_id: int) -> dict | None:
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT {_SELECT_COLS} FROM material WHERE id = %s",
                (material_id,),
            )
            row = cur.fetchone()
            return dict(row) if row else None
        finally:
            conn.close()

    def update(self, material_id: int, fields: dict) -> dict | None:
        if not fields:
            return self.get_by_id(material_id)
        allowed = {"material_no", "description", "quantity", "unit",
                   "requester", "department", "warehouse_staff", "note"}
        safe = {k: v for k, v in fields.items() if k in allowed}
        if not safe:
            return self.get_by_id(material_id)
        set_clause = ", ".join(f"{k} = %s" for k in safe)
        values = list(safe.values()) + [material_id]
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                f"UPDATE material SET {set_clause} WHERE id = %s RETURNING {_SELECT_COLS}",
                values,
            )
            row = cur.fetchone()
            conn.commit()
            return dict(row) if row else None
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def delete(self, material_id: int) -> bool:
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute("DELETE FROM material WHERE id = %s", (material_id,))
            deleted = cur.rowcount > 0
            conn.commit()
            return deleted
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
