def test_register_success(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": "register-success@example.com",
            "password": "SecurePass123!",
            "name": "Register Success",
        },
    )
    assert response.status_code == 201
    payload = response.json()
    assert payload["access_token"]
    assert payload["token_type"] == "bearer"


def test_register_duplicate_email(client):
    payload = {
        "email": "duplicate@example.com",
        "password": "SecurePass123!",
        "name": "Duplicate User",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201

    duplicate_response = client.post("/api/auth/register", json=payload)
    assert duplicate_response.status_code == 400
    assert duplicate_response.json()["detail"] == "Email already registered"


def test_login_success(client):
    email = "login-success@example.com"
    password = "SecurePass123!"
    client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "name": "Login Success"},
    )

    response = client.post(
        "/api/auth/login",
        data={"username": email, "password": password},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["access_token"]
    assert payload["token_type"] == "bearer"


def test_login_wrong_password(client):
    email = "wrong-pass@example.com"
    password = "SecurePass123!"
    client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "name": "Wrong Password"},
    )

    response = client.post(
        "/api/auth/login",
        data={"username": email, "password": "BadPassword!"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"


def test_get_me_authenticated(client, auth_headers):
    response = client.get("/api/auth/me", headers=auth_headers)
    assert response.status_code == 200
    payload = response.json()
    assert payload["email"] == "testuser@example.com"
    assert payload["name"] == "Test User"


def test_get_me_no_token(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401
    assert response.json()["detail"] in (
        "Not authenticated",
        "Could not validate credentials",
    )
