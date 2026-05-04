// API Configuration
const API_CONFIG = {
    BASE_URL: 'http://localhost:8080', // API Gateway URL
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

    // Generic fetch method with error handling
    async fetch(url, options = {}) {
        const token = getAuthToken();
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(`${this.baseURL}${url}`, {
                ...options,
                headers,
                mode: 'cors', // Explicitly set CORS mode
                credentials: 'omit' // Don't send credentials to avoid CORS issues
            });

            // Handle CORS preflight failures
            if (response.status === 0 || response.type === 'opaque') {
                throw new Error('CORS Error: Request bị chặn bởi browser. Vui lòng:\n1. Kiểm tra backend services đã chạy chưa\n2. Clear browser cache\n3. Kiểm tra CORS config');
            }

            // Check CORS headers first
            const corsHeader = response.headers.get('Access-Control-Allow-Origin');
            if (!corsHeader && response.status !== 200) {
                console.warn('CORS header missing in response');
            }

            // Check if response is JSON before parsing
            const contentType = response.headers.get('content-type');
            let data;
            
            try {
                if (contentType && contentType.includes('application/json')) {
                    data = await response.json();
                } else {
                    // Try to parse as JSON anyway (some servers don't set content-type correctly)
                    const text = await response.text();
                    try {
                        data = JSON.parse(text);
                    } catch (e) {
                        // Handle non-JSON responses (like CORS errors)
                        if (text.includes('CORS') || text.includes('cors') || text.includes('Invalid CORS')) {
                            throw new Error('CORS Error: Backend không cho phép request từ origin này.\nVui lòng:\n1. Restart Identity Service và API Gateway\n2. Clear browser cache\n3. Kiểm tra User Service đã chạy chưa (port 8086)');
                        }
                        throw new Error(text || `HTTP error! status: ${response.status}`);
                    }
                }
            } catch (parseError) {
                // If parsing fails but status is OK, might be CORS issue
                if (response.ok && parseError.message.includes('JSON')) {
                    throw new Error('CORS Error: Không thể đọc response từ server. Vui lòng:\n1. Restart Identity Service và API Gateway\n2. Clear browser cache\n3. Kiểm tra User Service đã chạy chưa (port 8086)');
                }
                throw parseError;
            }

            if (!response.ok) {
                throw new Error(data.message || data.error || `HTTP error! status: ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            // Re-throw with more user-friendly message
            if (error.message.includes('CORS')) {
                throw error;
            }
            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                throw new Error('Không thể kết nối đến server. Vui lòng kiểm tra:\n1. Backend API đã chạy chưa?\n2. CORS config đã đúng chưa?\n3. URL API có đúng không?');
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
        const response = await this.post(`${API_CONFIG.IDENTITY_SERVICE}/register`, {
            fullName: userData.fullName,
            email: userData.email,
            password: userData.password,
            phone: userData.phone,
            address: userData.address,
            gender: userData.gender,
            birthDate: userData.birthDate
        });
        
        return response;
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
        const response = await fetch(`${this.baseURL}${API_CONFIG.USER_SERVICE}/${userId}/avatar`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        return response.json();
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

