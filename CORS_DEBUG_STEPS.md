# CORS Debug Steps

## Nếu vẫn gặp "Failed to fetch"

### Option 1: Tạm thời disable credentials để test

Sửa trong `api-gateway/src/main/java/.../CorsGlobalConfiguration.java`:

```java
// Tạm thời comment dòng này để test
// corsConfig.setAllowCredentials(true);
```

Sau đó restart API Gateway.

### Option 2: Kiểm tra Browser Console

1. Mở F12 → Console tab
2. Xem có error message gì không
3. Mở Network tab
4. Thử request lại
5. Xem:
   - Request có được gửi không?
   - Status code là gì?
   - Response headers có gì?

### Option 3: Test trực tiếp với curl

```bash
curl -X POST http://localhost:8080/identity-service/api/auth/register \
  -H "Content-Type: application/json" \
  -H "Origin: http://127.0.0.1:5500" \
  -d '{
    "fullName": "Test User",
    "email": "test@test.com",
    "password": "test123",
    "phone": "0123456789",
    "address": "Test Address",
    "gender": "MALE",
    "birthDate": "1990-01-01"
  }' \
  -v
```

Xem response có header `Access-Control-Allow-Origin` không.

### Option 4: Kiểm tra Preflight OPTIONS

Browser sẽ gửi OPTIONS request trước POST. Kiểm tra:

```bash
curl -X OPTIONS http://localhost:8080/identity-service/api/auth/register \
  -H "Origin: http://127.0.0.1:5500" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type" \
  -v
```

Response phải có:
- `Access-Control-Allow-Origin: http://127.0.0.1:5500`
- `Access-Control-Allow-Methods: POST, OPTIONS`
- `Access-Control-Allow-Headers: content-type`

