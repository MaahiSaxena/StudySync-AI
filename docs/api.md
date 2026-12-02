
# StudySync AI — Backend API Documentation

## Base URL

http://localhost:5000/api

## Authentication

Protected endpoints require a JWT in the request header:

Authorization: Bearer <token>

The token is returned after a successful login and expires after 7 days.

---

## 1. Register User

**POST** `/auth/register`

Creates a new user account.

### Request body

```json
{
  "name": "Maahi",
  "email": "maahi@example.com",
  "password": "password123",
  "branch": "CSE",
  "semester": 3
}
```

### Success response — 201

```json
{
  "message": "User registered successfully",
  "user": {
    "id": "USER_ID",
    "name": "Maahi",
    "email": "maahi@example.com",
    "branch": "CSE",
    "semester": 3
  }
}
```

### Possible errors

- `400` — Missing or invalid fields.
- `400` — Email already registered.
- `500` — Server error.

Passwords must contain at least 8 characters. Semester must be an integer between 1 and 10.

---

## 2. Login User

**POST** `/auth/login`

Authenticates a user and returns a JWT.

### Request body

```json
{
  "email": "maahi@example.com",
  "password": "password123"
}
```

### Success response — 200

```json
{
  "message": "Login successful",
  "token": "JWT_TOKEN",
  "user": {
    "id": "USER_ID",
    "name": "Maahi",
    "email": "maahi@example.com",
    "branch": "CSE",
    "semester": 3
  }
}
```

### Possible errors

- `400` — Missing or invalid credentials.
- `401` — Invalid email or password.
- `500` — Server error.

---

## 3. Get User Profile

**GET** `/auth/profile`

Requires authentication.

### Headers

Authorization: Bearer <token>

### Success response — 200

```json
{
  "message": "Profile retrieved successfully",
  "user": {
    "_id": "USER_ID",
    "name": "Maahi",
    "email": "maahi@example.com",
    "branch": "CSE",
    "semester": 3
  }
}
```

### Possible errors

- `401` — Missing, invalid or expired token.
- `500` — Server error.

---

## 4. Update User Profile

**PUT** `/auth/profile`

Requires authentication.

Updates the authenticated user's profile. Send one or more supported fields.

### Headers

Authorization: Bearer <token>

### Request body

```json
{
  "name": "Maahi Updated",
  "branch": "CSE",
  "semester": 4
}
```

### Success response — 200

```json
{
  "message": "Profile updated successfully",
  "user": {
    "_id": "USER_ID",
    "name": "Maahi Updated",
    "email": "maahi@example.com",
    "branch": "CSE",
    "semester": 4
  }
}
```

### Possible errors

- `400` — No fields provided or invalid field values.
- `401` — Missing, invalid or expired token.
- `404` — User not found.
- `500` — Server error.

Supported update fields: `name`, `branch`, `semester`.

---

## 5. Health Check

**GET** `/health`

Checks whether the backend API is running.

### Success response — 200

```json
{
  "status": "OK",
  "service": "StudySync AI Backend",
  "timestamp": "ISO_TIMESTAMP"
}
```

---

## Additional Routes

**GET** `/` — Backend status message.

**GET** `/api` — API status message.

---

## Security Notes

- Passwords are hashed using bcrypt before storage.
- Passwords are never returned in API responses.
- JWT tokens protect profile endpoints.
- Email addresses are normalized to lowercase.
- Request bodies are limited to 10 KB.
