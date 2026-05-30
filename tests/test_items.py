def create_inventory(client, headers, name="Item Inventory"):
    response = client.post(
        "/api/inventories",
        json={"name": name, "description": "Item inventory"},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def create_category(client, headers, inv_id, name="Test Category"):
    response = client.post(
        f"/api/inventories/{inv_id}/categories",
        json={"name": name, "description": "Category description"},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def create_item(client, headers, category_id, sku="ABC123"):
    response = client.post(
        "/api/items",
        json={
            "name": "Sample Item",
            "sku": sku,
            "category_id": category_id,
            "quantity": 5,
            "min_stock": 1,
            "price": 10.0,
            "cost": 6.0,
            "supplier": "Acme",
            "unit": "pieces",
            "status": "in-stock",
            "image": "http://example.com/image.png",
        },
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def test_create_item(client, auth_headers):
    inventory = create_inventory(client, auth_headers)
    category = create_category(client, auth_headers, inventory["id"])
    item = create_item(client, auth_headers, category["id"], sku="ITEM123")

    assert item["name"] == "Sample Item"
    assert item["sku"] == "ITEM123"
    assert item["category_id"] == category["id"]
    assert item["quantity"] == 5


def test_list_items_by_category(client, auth_headers):
    inventory = create_inventory(client, auth_headers)
    category = create_category(client, auth_headers, inventory["id"])
    create_item(client, auth_headers, category["id"], sku="CAT123")
    response = client.get(f"/api/items?cat_id={category['id']}", headers=auth_headers)
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 1
    assert items[0]["category_id"] == category["id"]


def test_sku_is_uppercased_on_create(client, auth_headers):
    inventory = create_inventory(client, auth_headers)
    category = create_category(client, auth_headers, inventory["id"])
    item = create_item(client, auth_headers, category["id"], sku=" lower-skU  ")
    assert item["sku"] == "LOWER-SKU"


def test_update_item(client, auth_headers):
    inventory = create_inventory(client, auth_headers)
    category = create_category(client, auth_headers, inventory["id"])
    item = create_item(client, auth_headers, category["id"], sku="UPDATE123")

    update_payload = {
        "name": "Updated Item",
        "sku": "updated-123",
        "category_id": category["id"],
        "quantity": 12,
        "min_stock": 2,
        "price": 15.0,
        "cost": 8.0,
        "supplier": "New Supplier",
        "unit": "pieces",
        "status": "low-stock",
        "image": "http://example.com/new-image.png",
    }
    response = client.put(f"/api/items/{item['id']}", json=update_payload, headers=auth_headers)
    assert response.status_code == 200
    updated = response.json()
    assert updated["name"] == "Updated Item"
    assert updated["sku"] == "UPDATED-123"
    assert updated["quantity"] == 12
    assert updated["status"] == "low-stock"


def test_delete_item(client, auth_headers):
    inventory = create_inventory(client, auth_headers)
    category = create_category(client, auth_headers, inventory["id"])
    item = create_item(client, auth_headers, category["id"], sku="DELETE123")

    delete_response = client.delete(f"/api/items/{item['id']}", headers=auth_headers)
    assert delete_response.status_code == 204

    missing = client.get(f"/api/items/{item['id']}", headers=auth_headers)
    assert missing.status_code == 404
    assert missing.json()["detail"] == "Item not found"


def test_dashboard_stats_accuracy(client, auth_headers):
    inventory = create_inventory(client, auth_headers)
    category = create_category(client, auth_headers, inventory["id"])

    client.post(
        "/api/items",
        json={
            "name": "In Stock Item",
            "sku": "STOCK1",
            "category_id": category["id"],
            "quantity": 10,
            "min_stock": 1,
            "price": 2.5,
            "cost": 1.0,
            "supplier": "Supplier A",
            "unit": "pieces",
            "status": "in-stock",
            "image": None,
        },
        headers=auth_headers,
    )
    client.post(
        "/api/items",
        json={
            "name": "Low Stock Item",
            "sku": "STOCK2",
            "category_id": category["id"],
            "quantity": 3,
            "min_stock": 5,
            "price": 5.0,
            "cost": 2.0,
            "supplier": "Supplier B",
            "unit": "pieces",
            "status": "low-stock",
            "image": None,
        },
        headers=auth_headers,
    )
    client.post(
        "/api/items",
        json={
            "name": "Out of Stock Item",
            "sku": "STOCK3",
            "category_id": category["id"],
            "quantity": 0,
            "min_stock": 2,
            "price": 10.0,
            "cost": 5.0,
            "supplier": "Supplier C",
            "unit": "pieces",
            "status": "out-of-stock",
            "image": None,
        },
        headers=auth_headers,
    )

    response = client.get("/api/dashboard/stats", headers=auth_headers)
    assert response.status_code == 200
    stats = response.json()
    assert stats["total_items"] == 3
    assert stats["in_stock"] == 1
    assert stats["low_stock"] == 1
    assert stats["out_of_stock"] == 1
    assert stats["total_value"] == 40.0
    assert stats["total_cost"] == 16.0
    assert stats["inventory_count"] == 1
    assert stats["category_count"] == 1
