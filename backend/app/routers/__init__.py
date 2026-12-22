from .complaints import router as complaints_router
from .admin import router as admin_router
from .operations import router as operations_router

__all__ = ["complaints_router", "admin_router", "operations_router"]
