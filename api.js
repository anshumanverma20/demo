// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// API Helper Functions
class API {
    static async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            },
        };
        
        // Add authorization header if token exists
        const token = localStorage.getItem('token');
        if (token) {
            defaultOptions.headers['Authorization'] = `Bearer ${token}`;
        }
        
        const config = {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...options.headers,
            },
        };
        
        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'API request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }
    
    // Authentication APIs
    static async register(userData) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    }
    
    static async login(credentials) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials),
        });
    }
    
    static async getProfile() {
        return this.request('/auth/profile');
    }
    
    static async updateProfile(profileData) {
        return this.request('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData),
        });
    }
    
    static async changePassword(passwordData) {
        return this.request('/auth/change-password', {
            method: 'PUT',
            body: JSON.stringify(passwordData),
        });
    }
    
    // Property APIs
    static async getProperties(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/properties${queryString ? `?${queryString}` : ''}`;
        return this.request(endpoint);
    }
    
    static async getFeaturedProperties() {
        return this.request('/properties/featured');
    }
    
    static async getPropertyById(id) {
        return this.request(`/properties/${id}`);
    }
    
    static async createProperty(propertyData) {
        return this.request('/properties', {
            method: 'POST',
            body: JSON.stringify(propertyData),
        });
    }
    
    static async updateProperty(id, propertyData) {
        return this.request(`/properties/${id}`, {
            method: 'PUT',
            body: JSON.stringify(propertyData),
        });
    }
    
    static async deleteProperty(id) {
        return this.request(`/properties/${id}`, {
            method: 'DELETE',
        });
    }
    
    static async getUserProperties() {
        return this.request('/properties/user/my-properties');
    }
    
    static async getAmenities() {
        return this.request('/properties/amenities');
    }
    
    // Inquiry APIs
    static async submitInquiry(inquiryData) {
        return this.request('/inquiries', {
            method: 'POST',
            body: JSON.stringify(inquiryData),
        });
    }
    
    static async getAllInquiries(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/inquiries${queryString ? `?${queryString}` : ''}`;
        return this.request(endpoint);
    }
    
    static async updateInquiryStatus(id, status) {
        return this.request(`/inquiries/${id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status }),
        });
    }
    
    static async getInquiryStats() {
        return this.request('/inquiries/stats');
    }
    
    // Roommate APIs
    static async createRoommateSearch(searchData) {
        return this.request('/roommates', {
            method: 'POST',
            body: JSON.stringify(searchData),
        });
    }
    
    static async getRoommateSearches(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/roommates${queryString ? `?${queryString}` : ''}`;
        return this.request(endpoint);
    }
    
    static async getRoommateSearchById(id) {
        return this.request(`/roommates/${id}`);
    }
    
    static async updateRoommateSearch(id, searchData) {
        return this.request(`/roommates/${id}`, {
            method: 'PUT',
            body: JSON.stringify(searchData),
        });
    }
    
    static async deleteRoommateSearch(id) {
        return this.request(`/roommates/${id}`, {
            method: 'DELETE',
        });
    }
    
    static async getUserRoommateSearches() {
        return this.request('/roommates/user/my-searches');
    }
}

// Authentication Management
class AuthManager {
    static isAuthenticated() {
        return !!localStorage.getItem('token');
    }
    
    static getToken() {
        return localStorage.getItem('token');
    }
    
    static getUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    }
    
    static setAuth(token, user) {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
    }
    
    static logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('favorites');
        window.location.href = '/index.html';
    }
    
    static async checkAuth() {
        if (!this.isAuthenticated()) {
            return false;
        }
        
        try {
            const response = await API.getProfile();
            if (response.success) {
                localStorage.setItem('user', JSON.stringify(response.data));
                return true;
            }
        } catch (error) {
            this.logout();
            return false;
        }
        
        return false;
    }
}

// Property Management
class PropertyManager {
    static async loadProperties(container, params = {}) {
        try {
            container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
            
            const response = await API.getProperties(params);
            
            if (response.success) {
                this.displayProperties(container, response.data.properties);
                this.setupPagination(response.data.pagination);
            } else {
                container.innerHTML = '<p class="text-center">No properties found.</p>';
            }
        } catch (error) {
            console.error('Error loading properties:', error);
            container.innerHTML = '<p class="text-center">Error loading properties. Please try again.</p>';
        }
    }
    
    static displayProperties(container, properties) {
        if (!properties || properties.length === 0) {
            container.innerHTML = '<p class="text-center">No properties found.</p>';
            return;
        }
        
        const propertiesHTML = properties.map(property => this.createPropertyCard(property)).join('');
        container.innerHTML = propertiesHTML;
    }
    
    static createPropertyCard(property) {
        const favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
        const isFavorited = favorites.includes(property.id.toString());
        
        return `
            <div class="property-card" data-id="${property.id}">
                <div class="property-image">
                    <img src="${property.primary_image || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'}" 
                         alt="${property.title}" 
                         onerror="this.src='https://images.unsplash.com/photo-1560518883-ce09059eeffa?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'">
                    <div class="property-badge">${property.listing_type === 'rent' ? 'For Rent' : 'For Sale'}</div>
                    <button class="favorite-btn ${isFavorited ? 'favorited' : ''}" data-id="${property.id}">
                        <i class="${isFavorited ? 'fas' : 'far'} fa-heart"></i>
                    </button>
                </div>
                <div class="property-content">
                    <div class="property-price">$${parseInt(property.price).toLocaleString()}/${property.listing_type === 'rent' ? 'mo' : ''}</div>
                    <h3 class="property-title">${property.title}</h3>
                    <div class="property-location">
                        <i class="fas fa-map-marker-alt"></i>
                        ${property.city}, ${property.state}
                    </div>
                    <div class="property-features">
                        <span class="property-feature">
                            <i class="fas fa-bed"></i>
                            ${property.bedrooms || 0} Beds
                        </span>
                        <span class="property-feature">
                            <i class="fas fa-bath"></i>
                            ${property.bathrooms || 0} Baths
                        </span>
                        <span class="property-feature">
                            <i class="fas fa-ruler-combined"></i>
                            ${property.area_sqft ? Math.round(property.area_sqft) + ' sqft' : 'N/A'}
                        </span>
                    </div>
                    <div class="property-actions">
                        <a href="property.html?id=${property.id}" class="btn btn-primary">View Details</a>
                        <button class="btn btn-outline contact-btn" onclick="contactOwner(${property.id})">Contact</button>
                    </div>
                </div>
            </div>
        `;
    }
    
    static setupPagination(pagination) {
        const paginationContainer = document.getElementById('pagination');
        if (!paginationContainer || !pagination) return;
        
        const { currentPage, totalPages, totalItems, itemsPerPage } = pagination;
        
        let paginationHTML = `
            <div class="pagination-info">
                Showing ${(currentPage - 1) * itemsPerPage + 1} to ${Math.min(currentPage * itemsPerPage, totalItems)} of ${totalItems} properties
            </div>
            <div class="pagination-controls">
        `;
        
        // Previous button
        if (currentPage > 1) {
            paginationHTML += `<button class="btn btn-outline" onclick="changePage(${currentPage - 1})">Previous</button>`;
        }
        
        // Page numbers
        const startPage = Math.max(1, currentPage - 2);
        const endPage = Math.min(totalPages, currentPage + 2);
        
        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <button class="btn ${i === currentPage ? 'btn-primary' : 'btn-outline'}" onclick="changePage(${i})">
                    ${i}
                </button>
            `;
        }
        
        // Next button
        if (currentPage < totalPages) {
            paginationHTML += `<button class="btn btn-outline" onclick="changePage(${currentPage + 1})">Next</button>`;
        }
        
        paginationHTML += '</div>';
        paginationContainer.innerHTML = paginationHTML;
    }
}

// Form Handling
class FormHandler {
    static async handleLogin(event) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        
        const credentials = {
            email: formData.get('email'),
            password: formData.get('password'),
        };
        
        try {
            const response = await API.login(credentials);
            
            if (response.success) {
                AuthManager.setAuth(response.data.token, response.data.user);
                showNotification('Login successful!', 'success');
                
                // Redirect based on user type
                const user = response.data.user;
                if (user.user_type === 'admin') {
                    window.location.href = 'admin/dashboard.html';
                } else {
                    window.location.href = 'dashboard.html';
                }
            }
        } catch (error) {
            showNotification(error.message || 'Login failed', 'error');
        }
    }
    
    static async handleRegister(event) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        
        const userData = {
            username: formData.get('username'),
            email: formData.get('email'),
            password: formData.get('password'),
            first_name: formData.get('first_name'),
            last_name: formData.get('last_name'),
            phone: formData.get('phone'),
        };
        
        try {
            const response = await API.register(userData);
            
            if (response.success) {
                AuthManager.setAuth(response.data.token, response.data.user);
                showNotification('Registration successful!', 'success');
                window.location.href = 'dashboard.html';
            }
        } catch (error) {
            showNotification(error.message || 'Registration failed', 'error');
        }
    }
    
    static async handleInquiry(event) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        
        const inquiryData = {
            name: formData.get('name'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            message: formData.get('message'),
            inquiry_type: formData.get('inquiry_type') || 'general',
            property_id: formData.get('property_id') || null,
        };
        
        try {
            const response = await API.submitInquiry(inquiryData);
            
            if (response.success) {
                showNotification('Inquiry submitted successfully!', 'success');
                form.reset();
            }
        } catch (error) {
            showNotification(error.message || 'Failed to submit inquiry', 'error');
        }
    }
    
    static async handlePropertyForm(event) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        
        const propertyData = {
            title: formData.get('title'),
            description: formData.get('description'),
            property_type: formData.get('property_type'),
            listing_type: formData.get('listing_type'),
            price: parseFloat(formData.get('price')),
            currency: formData.get('currency') || 'USD',
            bedrooms: parseInt(formData.get('bedrooms')),
            bathrooms: parseFloat(formData.get('bathrooms')),
            area_sqft: parseFloat(formData.get('area_sqft')),
            address: formData.get('address'),
            city: formData.get('city'),
            state: formData.get('state'),
            zip_code: formData.get('zip_code'),
            country: formData.get('country') || 'USA',
            year_built: parseInt(formData.get('year_built')),
            parking_spaces: parseInt(formData.get('parking_spaces')) || 0,
            furnished: formData.get('furnished') === 'on',
            pet_friendly: formData.get('pet_friendly') === 'on',
            available_from: formData.get('available_from'),
            amenities: Array.from(formData.getAll('amenities')),
        };
        
        try {
            const propertyId = form.getAttribute('data-property-id');
            let response;
            
            if (propertyId) {
                response = await API.updateProperty(propertyId, propertyData);
            } else {
                response = await API.createProperty(propertyData);
            }
            
            if (response.success) {
                showNotification(
                    propertyId ? 'Property updated successfully!' : 'Property created successfully!', 
                    'success'
                );
                window.location.href = 'dashboard.html';
            }
        } catch (error) {
            showNotification(error.message || 'Failed to save property', 'error');
        }
    }
}

// Utility Functions
function showNotification(message, type = 'info') {
    // Implementation from main.js
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        padding: 1rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 10000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
        max-width: 300px;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    setTimeout(() => {
        removeNotification(notification);
    }, 5000);
    
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        removeNotification(notification);
    });
}

function removeNotification(notification) {
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 300);
}

// Global functions for use in HTML
window.API = API;
window.AuthManager = AuthManager;
window.PropertyManager = PropertyManager;
window.FormHandler = FormHandler;
window.showNotification = showNotification;
