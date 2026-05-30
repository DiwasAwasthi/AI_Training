from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import models, schemas, crud
from app.auth import get_current_user
from app.database import get_db

router = APIRouter(prefix="/api/inventories", tags=["inventories"])


@router.get("", response_model=List[schemas.InventoryOut])
def list_inventories(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return crud.get_inventories(db, current_user.id)


@router.post("", response_model=schemas.InventoryOut, status_code=201)
def create_inventory(
    data: schemas.InventoryCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    inv = crud.create_inventory(db, data, current_user.id)
    return schemas.InventoryOut(
        id=inv.id,
        name=inv.name,
        description=inv.description,
        category_count=0,
        item_count=0,
        created_at=inv.created_at,
    )


@router.get("/{inv_id}", response_model=schemas.InventoryOut)
def get_inventory(
    inv_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    inv = crud.get_inventory(db, inv_id, current_user.id)
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory not found")
    category_count = len(inv.categories)
    item_count = sum(len(cat.items) for cat in inv.categories)
    return schemas.InventoryOut(
        id=inv.id,
        name=inv.name,
        description=inv.description,
        category_count=category_count,
        item_count=item_count,
        created_at=inv.created_at,
    )


@router.put("/{inv_id}", response_model=schemas.InventoryOut)
def update_inventory(
    inv_id: str,
    data: schemas.InventoryUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    inv = crud.get_inventory(db, inv_id, current_user.id)
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory not found")
    inv = crud.update_inventory(db, inv, data)
    category_count = len(inv.categories)
    item_count = sum(len(cat.items) for cat in inv.categories)
    return schemas.InventoryOut(
        id=inv.id,
        name=inv.name,
        description=inv.description,
        category_count=category_count,
        item_count=item_count,
        created_at=inv.created_at,
    )


@router.delete("/{inv_id}", status_code=204)
def delete_inventory(
    inv_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    inv = crud.get_inventory(db, inv_id, current_user.id)
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory not found")
    crud.delete_inventory(db, inv)


@router.get("/{inv_id}/categories", response_model=List[schemas.CategoryOut])
def list_categories(
    inv_id: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cats = crud.get_categories(db, inv_id, current_user.id)
    if cats is None:
        raise HTTPException(status_code=404, detail="Inventory not found")
    return cats


@router.post("/{inv_id}/categories", response_model=schemas.CategoryOut, status_code=201)
def create_category(
    inv_id: str,
    data: schemas.CategoryCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    inv = crud.get_inventory(db, inv_id, current_user.id)
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory not found")
    cat = crud.create_category(db, data, inv_id)
    return schemas.CategoryOut(
        id=cat.id,
        name=cat.name,
        description=cat.description,
        inventory_id=cat.inventory_id,
        item_count=0,
        total_quantity=0,
        created_at=cat.created_at,
    )


@router.put("/{inv_id}/categories/{cid}", response_model=schemas.CategoryOut)
def update_category(
    inv_id: str,
    cid: str,
    data: schemas.CategoryUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cat = crud.get_category(db, cid, inv_id, current_user.id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    cat = crud.update_category(db, cat, data)
    item_count = len(cat.items)
    total_quantity = sum(i.quantity for i in cat.items)
    return schemas.CategoryOut(
        id=cat.id,
        name=cat.name,
        description=cat.description,
        inventory_id=cat.inventory_id,
        item_count=item_count,
        total_quantity=total_quantity,
        created_at=cat.created_at,
    )


@router.delete("/{inv_id}/categories/{cid}", status_code=204)
def delete_category(
    inv_id: str,
    cid: str,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cat = crud.get_category(db, cid, inv_id, current_user.id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    crud.delete_category(db, cat)
