import os
from dotenv import load_dotenv
import psycopg2
from psycopg2.extras import RealDictCursor
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

load_dotenv()

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_NAME = os.getenv("DB_NAME", "emergency_material_requisition_reporting_system")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASS = os.getenv("DB_PASS", "")

DB_CONFIG = {
    "host": DB_HOST,
    "port": DB_PORT,
    "database": DB_NAME,
    "user": DB_USER,
    "password": DB_PASS,
    "connect_timeout": 5,
}


def get_db_connection():
    conn = psycopg2.connect(**DB_CONFIG, cursor_factory=RealDictCursor)
    return conn


def init_db():
    """先建立資料庫（若不存在），再建立資料表"""
    conn = psycopg2.connect(
        host=DB_HOST, port=DB_PORT,
        database="postgres", user=DB_USER, password=DB_PASS,
        connect_timeout=5,
    )
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cur = conn.cursor()
    cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (DB_NAME,))
    if not cur.fetchone():
        cur.execute(f'CREATE DATABASE "{DB_NAME}"')
    cur.close()
    conn.close()

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS material (
            id              SERIAL PRIMARY KEY,
            material_no     VARCHAR(100) NOT NULL,
            description     VARCHAR(255) NOT NULL DEFAULT '',
            quantity        NUMERIC(10,2) NOT NULL DEFAULT 0,
            unit            VARCHAR(50) NOT NULL DEFAULT '',
            requester       VARCHAR(100) NOT NULL DEFAULT '',
            department      VARCHAR(100) NOT NULL DEFAULT '',
            warehouse_staff VARCHAR(100) NOT NULL DEFAULT '',
            note            TEXT NOT NULL DEFAULT '',
            created_at      TIMESTAMP NOT NULL DEFAULT NOW()
        );
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS material_order (
            id              SERIAL PRIMARY KEY,
            material_id     INTEGER REFERENCES material(id) ON DELETE SET NULL,
            material_no     VARCHAR(100) NOT NULL,
            description     VARCHAR(255) NOT NULL DEFAULT '',
            quantity        NUMERIC(10,2) NOT NULL DEFAULT 0,
            unit            VARCHAR(50) NOT NULL DEFAULT '',
            requester       VARCHAR(100) NOT NULL DEFAULT '',
            department      VARCHAR(100) NOT NULL DEFAULT '',
            warehouse_staff VARCHAR(100) NOT NULL DEFAULT '',
            status          VARCHAR(50) NOT NULL DEFAULT 'pending',
            note            TEXT NOT NULL DEFAULT '',
            created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
            reported_at     TIMESTAMP
        );
    """)

    conn.commit()
    cur.close()
    conn.close()
