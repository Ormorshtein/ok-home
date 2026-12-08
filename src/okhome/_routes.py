"""REST endpoints: CRUD for items and payments, read/replace for the settings lists."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status

from okhome._schemas import ApiModel, Item, ListsConfig, Payment
from okhome._store import Document, Store, StoreProvider


def build_router(provide_store: StoreProvider) -> APIRouter:
    """`provide_store` is a FastAPI dependency that returns the Store for a request."""
    store_dependency = Annotated[Store, Depends(provide_store)]
    router = APIRouter()
    _add_collection_routes(router, store_dependency, "items", Item)
    _add_collection_routes(router, store_dependency, "payments", Payment)
    _add_config_routes(router, store_dependency)
    return router


def _add_collection_routes(
    router: APIRouter, store_dependency: type, collection: str, model: type[ApiModel]
) -> None:
    @router.get(f"/{collection}")
    async def list_documents(store: store_dependency) -> list[Document]:
        return await store.list(collection)

    @router.put(f"/{collection}/{{doc_id}}")
    async def put_document(doc_id: str, body: model, store: store_dependency) -> Document:
        document = body.to_document()
        await store.put(collection, doc_id, document)
        return {**document, "id": doc_id}

    @router.delete(f"/{collection}/{{doc_id}}", status_code=status.HTTP_204_NO_CONTENT)
    async def delete_document(doc_id: str, store: store_dependency) -> Response:
        if not await store.delete(collection, doc_id):
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"No {collection} entry {doc_id!r}")
        return Response(status_code=status.HTTP_204_NO_CONTENT)


def _add_config_routes(router: APIRouter, store_dependency: type) -> None:
    @router.get("/config")
    async def get_config(store: store_dependency) -> Document | None:
        return await store.get_config()

    @router.put("/config")
    async def put_config(body: ListsConfig, store: store_dependency) -> Document:
        config = body.to_document()
        await store.put_config(config)
        return config
