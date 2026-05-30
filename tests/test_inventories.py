def create_inventory(client, headers, name="Test Inventory", description="A test inventory"):
    response = client.post(
        "/api/inventories",
        json={"name": name, "description": description},
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def test_create_inventory(client, auth_headers):
    inventory = create_inventory(client, auth_headers)
    assert inventory["name"] == "Test Inventory"
    assert inventory["description"] == "A test inventory"
    assert inventory["category_count"] == 0
    assert inventory["item_count"] == 0


def test_list_inventories(client, auth_headers):
    create_inventory(client, auth_headers, name="Inventory One")
    create_inventory(client, auth_headers, name="Inventory Two")

    response = client.get("/api/inventories", headers=auth_headers)
    assert response.status_code == 200
    inventories = response.json()
    assert len(inventories) == 2
    assert {inv["name"] for inv in inventories} == {"Inventory One", "Inventory Two"}


def test_update_inventory(client, auth_headers):
    inventory = create_inventory(client, auth_headers)
    updated = client.put(
        f"/api/inventories/{inventory['id']}",
        json={"name": "Updated Inventory", "description": "Updated description"},
        headers=auth_headers,
    )
    assert updated.status_code == 200
    payload = updated.json()
    assert payload["name"] == "Updated Inventory"
    assert payload["description"] == "Updated description"


def test_delete_inventory(client, auth_headers):
    inventory = create_inventory(client, auth_headers)
    response = client.delete(f"/api/inventories/{inventory['id']}", headers=auth_headers)
    assert response.status_code == 204

    missing = client.get(f"/api/inventories/{inventory['id']}", headers=auth_headers)
    assert missing.status_code == 404


def test_cannot_access_another_users_inventory(client, auth_headers):
    inventory = create_inventory(client, auth_headers)

    second_user_email = "other-user@example.com"
    second_user_password = "SecondaryPass123!"
    client.post(
        "/api/auth/register",
        json={
            "email": second_user_email,
            "password": second_user_password,
            "name": "Other User",
        },
    )
    login_response = client.post(
        "/api/auth/login",
        data={"username": second_user_email, "password": second_user_password},
    )
    assert login_response.status_code == 200
    second_token = login_response.json()["access_token"]
    second_headers = {"Authorization": f"Bearer {second_token}"}

    response = client.get(f"/api/inventories/{inventory['id']}", headers=second_headers)
    assert response.status_code == 404
    assert response.json()["detail"] == "Inventory not found"
