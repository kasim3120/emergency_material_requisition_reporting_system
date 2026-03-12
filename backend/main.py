import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routers.material_router import router as material_router
from routers.material_order_router import router as material_order_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(lifespan=lifespan)

_default_origins = ",".join([
    "http://localhost:5177",
    "http://localhost:80",
    "http://localhost",
    "http://192.168.20.99:5177",
    "http://192.168.20.22:5177",
    "http://192.168.20.22:80",
    "http://192.168.20.22",
])
_cors_origins = os.getenv("CORS_ORIGINS", _default_origins).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(material_router)
app.include_router(material_order_router)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8003, reload=True)
