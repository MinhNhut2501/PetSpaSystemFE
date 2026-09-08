// API Configuration
// Production (click-hotel.cloud): same-origin empty base so CF cookies work.
// Local: set window.API_BASE_URL = 'http://localhost:8080' before this script, or rely on hostname check.
const API_CONFIG = {
    BASE_URL: (typeof window !== 'undefined' && window.API_BASE_URL != null)
        ? window.API_BASE_URL
        : (typeof window !== 'undefined' && /localhost|127\.0\.0\.1/.test(window.location.hostname)
            ? 'http://localhost:8080'
            : ''),
    IDENTITY_SERVICE: '/identity-service/api/auth',
    BOOKING_SERVICE: '/booking-service/api/bookings',
    USER_SERVICE: '/user-service/api/users',
    PET_SERVICE: '/pet-service',
    CATALOG_SERVICE: '/catalog-service/api/catalog',
    LOYALTY_SERVICE: '/loyalty-service/api/loyalty',
    NOTIFICATION_SERVICE: '/notification-service/api/notifications',
    SEARCH_SERVICE: '/search-service/api/search',
    CHAT_SERVICE: '/chat-service/api'
};

function isCloudflareChallengeResponse(status, contentType, bodyText) {
    if (status === 403 || status === 429 || status === 503) {
        const text = (bodyText || '').toLowerCase();
        if (
            text.includes('cloudflare') ||
            text.includes('cf-browser-verification') ||
            text.includes('just a moment') ||
            text.includes('performing security verification') ||
            text.includes('cf-challenge') ||
            text.includes('attention required') ||
            text.includes('__cf_chl')
        ) {
            return true;
        }
    }
    if (contentType && contentType.includes('text/html') && bodyText) {
        const text = bodyText.toLowerCase();
        return text.includes('cloudflare') || text.includes('cf-') || text.includes('security verification');
    }
    return false;
}

function stripHtmlToText(value) {
    if (value == null) return '';
    const str = String(value);
    if (!/<[a-z][\s\S]*>/i.test(str)) return str;
    const tmp = document.createElement('div');
    tmp.innerHTML = str;
    return (tmp.textContent || tmp.innerText || 'Request failed').trim().slice(0, 300);
}

// Utility function to get auth token
function getAuthToken() {
    return localStorage.getItem('authToken');
}

// Utility function to set auth token
function setAuthToken(token) {
    localStorage.setItem('authToken', token);
}

// Utility function to remove auth token
function removeAuthToken() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userInfo');
}

// Utility function to get user info
function getUserInfo() {
    const userInfo = localStorage.getItem('userInfo');
    return userInfo ? JSON.parse(userInfo) : null;
}

// Utility function to set user info
function setUserInfo(userInfo) {
    localStorage.setItem('userInfo', JSON.stringify(userInfo));
}

// Check if user is authenticated
function isAuthenticated() {
    return !!getAuthToken();
}

// API Service Class
class ApiService {
    constructor() {
        this.baseURL = API_CONFIG.BASE_URL;
    }

    // Generic fetch method with error handling — always XHR/fetch, never navigate the browser
    async fetch(url, options = {}) {
        const token = getAuthToken();
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        // Same-origin (production behind Cloudflare): include cookies so CF clearance works.
        // Cross-origin local gateway: omit credentials.
        const sameOrigin = !this.baseURL || this.baseURL.startsWith(window.location.origin);
        const credentials = options.credentials != null
            ? options.credentials
            : (sameOrigin ? 'same-origin' : 'omit');

        try {
            const response = await fetch(`${this.baseURL}${url}`, {
                ...options,
                method: options.method || 'GET',
                headers,
                mode: 'cors',
                credentials,
                redirect: 'follow'
            });

            if (response.status === 0 || response.type === 'opaque') {
                throw new Error('CORS Error: Request bị chặn bởi browser. Vui lòng kiểm tra CORS / Cloudflare config.');
            }

            const contentType = response.headers.get('content-type') || '';
            let data;
            let rawText = '';

            if (contentType.includes('application/json')) {
                data = await response.json();
            } else {
                rawText = await response.text();

                if (isCloudflareChallengeResponse(response.status, contentType, rawText)) {
                    throw new Error(
                        'Cloudflare đang chặn request API. Vui lòng tải lại trang, hoàn tất xác minh trên trang chủ (không phải trong form login), rồi thử lại. ' +
                        'Khuyến nghị: tắt Bot Fight / Managed Challenge cho path /identity-service/* trên Cloudflare.'
                    );
                }

                try {
                    data = JSON.parse(rawText);
                } catch (e) {
                    if (rawText.includes('CORS') || rawText.includes('cors')) {
                        throw new Error('CORS Error: Backend không cho phép request từ origin này.');
                    }
                    // Never throw raw HTML — that gets injected into the UI and embeds CF challenges
                    throw new Error(stripHtmlToText(rawText) || `HTTP error! status: ${response.status}`);
                }
            }

            if (!response.ok) {
                const msg = data.message || data.detail || data.error || data.title || `HTTP error! status: ${response.status}`;
                throw new Error(stripHtmlToText(msg));
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            if (error.message && (error.message.includes('CORS') || error.message.includes('Cloudflare'))) {
                throw error;
            }
            if (error.message && (error.message.includes('Failed to fetch') || error.message.includes('NetworkError'))) {
                throw new Error('Không thể kết nối đến server. Vui lòng kiểm tra backend / Cloudflare / URL API.');
            }
            throw error;
        }
    }

    // GET request
    async get(url, options = {}) {
        return this.fetch(url, { ...options, method: 'GET' });
    }

    // POST request
    async post(url, body, options = {}) {
        return this.fetch(url, {
            ...options,
            method: 'POST',
            body: JSON.stringify(body)
        });
    }

    // PUT request
    async put(url, body, options = {}) {
        return this.fetch(url, {
            ...options,
            method: 'PUT',
            body: JSON.stringify(body)
        });
    }

    // DELETE request
    async delete(url, options = {}) {
        return this.fetch(url, { ...options, method: 'DELETE' });
    }
}

// Identity Service (Authentication)
// MUST use fetch/axios POST only — never form action or window.location to API URLs
class IdentityService extends ApiService {
    async login(email, password) {
        const response = await this.post(`${API_CONFIG.IDENTITY_SERVICE}/login`, {
            email,
            password
        });

        if (response.data && response.data.token) {
            setAuthToken(response.data.token);
        }

        return response;
    }

    async register(userData) {
        return this.post(`${API_CONFIG.IDENTITY_SERVICE}/register`, {
            fullName: userData.fullName,
            email: userData.email,
            password: userData.password,
            phone: userData.phone,
            address: userData.address,
            gender: userData.gender,
            birthDate: userData.birthDate
        });
    }

    logout() {
        removeAuthToken();
    }
}

// Booking Service
class BookingService extends ApiService {
    async createBooking(bookingData) {
        return this.post(`${API_CONFIG.BOOKING_SERVICE}`, bookingData);
    }

    async getBooking(id) {
        return this.get(`${API_CONFIG.BOOKING_SERVICE}/${id}`);
    }

    async getBookingsByUser(userId) {
        // Encode userId in case it contains special characters (like email)
        const encodedUserId = encodeURIComponent(userId);
        return this.get(`${API_CONFIG.BOOKING_SERVICE}/user/${encodedUserId}`);
    }

    async getBookingsByStatus(status) {
        return this.get(`${API_CONFIG.BOOKING_SERVICE}/status/${status}`);
    }

    async getBookingsInTimeRange(from, to) {
        return this.get(`${API_CONFIG.BOOKING_SERVICE}/range?from=${from}&to=${to}`);
    }

    async updateBookingStatus(id, status) {
        return this.put(`${API_CONFIG.BOOKING_SERVICE}/${id}/status`, { status });
    }

    async deleteBooking(id) {
        return this.delete(`${API_CONFIG.BOOKING_SERVICE}/${id}`);
    }

    async getTotalSpentYesterday() {
        return this.get(`${API_CONFIG.BOOKING_SERVICE}/total-spent-yesterday`);
    }
}

// User Service
class UserService extends ApiService {
    async createUserProfile(userData) {
        return this.post(`${API_CONFIG.USER_SERVICE}`, userData);
    }

    async updateUserProfile(userData) {
        return this.put(`${API_CONFIG.USER_SERVICE}`, userData);
    }

    async getUserProfile(userId) {
        return this.get(`${API_CONFIG.USER_SERVICE}/${userId}`);
    }

    async uploadAvatar(userId, file) {
        const formData = new FormData();
        formData.append('file', file);

        const token = getAuthToken();
        const sameOrigin = !this.baseURL || this.baseURL.startsWith(window.location.origin);
        const response = await fetch(`${this.baseURL}${API_CONFIG.USER_SERVICE}/${userId}/avatar`, {
            method: 'POST',
            headers: token ? { 'Authorization': `Bearer ${token}` } : {},
            body: formData,
            mode: 'cors',
            credentials: sameOrigin ? 'same-origin' : 'omit'
        });

        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
            const data = await response.json();
            if (!response.ok) {
                throw new Error(stripHtmlToText(data.message || data.detail || data.error || `HTTP error! status: ${response.status}`));
            }
            return data;
        }

        const rawText = await response.text();
        if (isCloudflareChallengeResponse(response.status, contentType, rawText)) {
            throw new Error(
                'Cloudflare đang chặn request API. Vui lòng tải lại trang, hoàn tất xác minh, rồi thử lại. ' +
                'Khuyến nghị: Skip Bot Fight cho /user-service/* trên Cloudflare.'
            );
        }
        try {
            const data = JSON.parse(rawText);
            if (!response.ok) {
                throw new Error(stripHtmlToText(data.message || data.detail || data.error || `HTTP error! status: ${response.status}`));
            }
            return data;
        } catch (e) {
            if (e.message && e.message.includes('Cloudflare')) throw e;
            throw new Error(stripHtmlToText(rawText) || `Upload failed (HTTP ${response.status})`);
        }
    }
}

// Catalog Service
class CatalogService extends ApiService {
    async getServices() {
        return this.get(`${API_CONFIG.CATALOG_SERVICE}`);
    }

    async getService(id) {
        return this.get(`${API_CONFIG.CATALOG_SERVICE}/${id}`);
    }

    async createService(serviceData) {
        return this.post(`${API_CONFIG.CATALOG_SERVICE}`, serviceData);
    }

    async updateService(id, serviceData) {
        return this.put(`${API_CONFIG.CATALOG_SERVICE}/${id}`, serviceData);
    }

    async deleteService(id) {
        return this.delete(`${API_CONFIG.CATALOG_SERVICE}/${id}`);
    }

    // Product methods
    async getProducts() {
        return this.get('/catalog-service/api/products');
    }

    async getProduct(id) {
        return this.get(`/catalog-service/api/products/${id}`);
    }

    async getProductsByCategory(category) {
        return this.get(`/catalog-service/api/products/category/${category}`);
    }

    // Cart methods
    async getCart(userId) {
        return this.get(`/catalog-service/api/cart/${userId}`);
    }

    async addToCart(userId, cartItem) {
        return this.post(`/catalog-service/api/cart/${userId}/items`, cartItem);
    }

    async removeFromCart(userId, productId) {
        return this.delete(`/catalog-service/api/cart/${userId}/items/${productId}`);
    }

    async clearCart(userId) {
        return this.delete(`/catalog-service/api/cart/${userId}`);
    }
}

// Pet Service
class PetService extends ApiService {
    async getPets(userId) {
        return this.get(`${API_CONFIG.PET_SERVICE}/api/pets/user/${userId}`);
    }

    async getPetById(id) {
        return this.get(`${API_CONFIG.PET_SERVICE}/api/pets/${id}`);
    }

    async createPet(petData) {
        return this.post(`${API_CONFIG.PET_SERVICE}/api/pets`, petData);
    }

    async updatePet(id, petData) {
        return this.put(`${API_CONFIG.PET_SERVICE}/api/pets/${id}`, petData);
    }

    async deletePet(id) {
        return this.delete(`${API_CONFIG.PET_SERVICE}/api/pets/${id}`);
    }
}

// Loyalty Service
class LoyaltyService extends ApiService {
    async getLoyaltyPoints(userId) {
        return this.get(`${API_CONFIG.LOYALTY_SERVICE}/points/${userId}`);
    }

    async getLatestPointRecord(userId) {
        // Encode userId in case it contains special characters (like email)
        const encodedUserId = encodeURIComponent(userId);
        return this.get(`${API_CONFIG.LOYALTY_SERVICE}/points/latest/${encodedUserId}`);
    }
}

// Search Service
class SearchService extends ApiService {
    async getUserContext(userId) {
        return this.get(`${API_CONFIG.SEARCH_SERVICE}/user/${userId}`);
    }

    async saveUserContext(userContext) {
        return this.post(`${API_CONFIG.SEARCH_SERVICE}/user`, userContext);
    }
}

// Chat Service (Socket.IO based, not REST)
class ChatService extends ApiService {
    // Chat service uses Socket.IO, so we'll handle it separately
    connectSocketIO(serverUrl) {
        // Socket.IO connection will be handled in a separate file
        return null;
    }
}

// Notification Service
class NotificationService extends ApiService {
    async healthCheck() {
        return this.get(`${API_CONFIG.NOTIFICATION_SERVICE}/health`);
    }

    async test() {
        return this.get(`${API_CONFIG.NOTIFICATION_SERVICE}/test`);
    }
}

// Contact Service
class ContactService extends ApiService {
    async sendContactMessage(contactData) {
        return this.post(`/notification-service/api/contact`, contactData);
    }
}

// Export services
const apiServices = {
    identity: new IdentityService(),
    booking: new BookingService(),
    user: new UserService(),
    pet: new PetService(),
    catalog: new CatalogService(),
    loyalty: new LoyaltyService(),
    search: new SearchService(),
    chat: new ChatService(),
    notification: new NotificationService(),
    contact: new ContactService()
};

// Make services available globally
window.ApiServices = apiServices;
window.AuthUtils = {
    getAuthToken,
    setAuthToken,
    removeAuthToken,
    getUserInfo,
    setUserInfo,
    isAuthenticated
};

