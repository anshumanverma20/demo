// Main JavaScript for Homes by Homies

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize all functions
    initNavigation();
    initSearchTabs();
    initStatsCounter();
    initScrollAnimations();
    initPropertyCards();
    loadFeaturedProperties();
});

// Navigation functionality
function initNavigation() {
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function() {
            navToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
        });
        
        // Close menu when clicking on a link
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navToggle.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
        
        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!navToggle.contains(e.target) && !navMenu.contains(e.target)) {
                navToggle.classList.remove('active');
                navMenu.classList.remove('active');
            }
        });
    }
    
    // Active navigation link
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPage || (currentPage === '' && href === 'index.html')) {
            link.classList.add('active');
        }
    });
}

// Search tabs functionality
function initSearchTabs() {
    const searchTabs = document.querySelectorAll('.search-tab');
    
    searchTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            // Remove active class from all tabs
            searchTabs.forEach(t => t.classList.remove('active'));
            // Add active class to clicked tab
            this.classList.add('active');
        });
    });
}

// Stats counter animation
function initStatsCounter() {
    const stats = document.querySelectorAll('.stat-number');
    
    const observerOptions = {
        threshold: 0.5,
        rootMargin: '0px 0px -100px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = entry.target;
                const finalValue = parseInt(target.getAttribute('data-target'));
                animateCounter(target, 0, finalValue, 2000);
                observer.unobserve(target);
            }
        });
    }, observerOptions);
    
    stats.forEach(stat => observer.observe(stat));
}

function animateCounter(element, start, end, duration) {
    const startTime = performance.now();
    
    function updateCounter(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function for smooth animation
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const current = Math.floor(start + (end - start) * easeOutQuart);
        
        element.textContent = current.toLocaleString();
        
        if (progress < 1) {
            requestAnimationFrame(updateCounter);
        }
    }
    
    requestAnimationFrame(updateCounter);
}

// Scroll animations
function initScrollAnimations() {
    const elements = document.querySelectorAll('.property-card, .step-item, .stat-item');
    
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);
    
    elements.forEach(element => observer.observe(element));
}

// Property cards functionality
function initPropertyCards() {
    // Add click event to property cards
    document.addEventListener('click', function(e) {
        if (e.target.closest('.property-card')) {
            const card = e.target.closest('.property-card');
            const propertyId = card.getAttribute('data-id');
            if (propertyId) {
                window.location.href = `property.html?id=${propertyId}`;
            }
        }
    });
    
    // Add favorite functionality
    document.addEventListener('click', function(e) {
        if (e.target.closest('.favorite-btn')) {
            e.preventDefault();
            e.stopPropagation();
            const btn = e.target.closest('.favorite-btn');
            const propertyId = btn.getAttribute('data-id');
            toggleFavorite(btn, propertyId);
        }
    });
}

// Toggle favorite
function toggleFavorite(btn, propertyId) {
    const isFavorited = btn.classList.contains('favorited');
    
    if (isFavorited) {
        btn.classList.remove('favorited');
        btn.innerHTML = '<i class="far fa-heart"></i>';
        removeFromFavorites(propertyId);
    } else {
        btn.classList.add('favorited');
        btn.innerHTML = '<i class="fas fa-heart"></i>';
        addToFavorites(propertyId);
    }
}

function addToFavorites(propertyId) {
    let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    if (!favorites.includes(propertyId)) {
        favorites.push(propertyId);
        localStorage.setItem('favorites', JSON.stringify(favorites));
        showNotification('Property added to favorites!', 'success');
    }
}

function removeFromFavorites(propertyId) {
    let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    favorites = favorites.filter(id => id !== propertyId);
    localStorage.setItem('favorites', JSON.stringify(favorites));
    showNotification('Property removed from favorites!', 'info');
}

// Load featured properties
async function loadFeaturedProperties() {
    const container = document.getElementById('featured-properties');
    if (!container) return;
    
    try {
        container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
        
        const response = await fetch('/api/properties/featured');
        const data = await response.json();
        
        if (data.success) {
            displayProperties(container, data.data);
        } else {
            container.innerHTML = '<p class="text-center">No featured properties available.</p>';
        }
    } catch (error) {
        console.error('Error loading featured properties:', error);
        container.innerHTML = '<p class="text-center">Error loading properties. Please try again.</p>';
    }
}

// Display properties
function displayProperties(container, properties) {
    if (!properties || properties.length === 0) {
        container.innerHTML = '<p class="text-center">No properties found.</p>';
        return;
    }
    
    const propertiesHTML = properties.map(property => createPropertyCard(property)).join('');
    container.innerHTML = propertiesHTML;
}

// Create property card HTML
function createPropertyCard(property) {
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

// Search properties function
function searchProperties() {
    const location = document.getElementById('location-search').value;
    const priceRange = document.getElementById('price-range').value;
    const bedrooms = document.getElementById('bedrooms').value;
    const activeTab = document.querySelector('.search-tab.active');
    const listingType = activeTab ? activeTab.getAttribute('data-type') : 'all';
    
    let url = 'listings.html?';
    const params = new URLSearchParams();
    
    if (location) params.append('city', location);
    if (priceRange) {
        const [min, max] = priceRange.split('-');
        if (min) params.append('minPrice', min);
        if (max && max !== '+') params.append('maxPrice', max);
    }
    if (bedrooms) params.append('bedrooms', bedrooms);
    if (listingType !== 'all') params.append('listingType', listingType);
    
    window.location.href = url + params.toString();
}

// Contact owner function
function contactOwner(propertyId) {
    // Store property ID for contact form
    localStorage.setItem('contactPropertyId', propertyId);
    window.location.href = 'contact.html';
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;
    
    // Add styles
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
    
    // Animate in
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        removeNotification(notification);
    }, 5000);
    
    // Close button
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

// Smooth scroll to top
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// Add scroll to top button
window.addEventListener('scroll', function() {
    const scrollBtn = document.getElementById('scroll-to-top');
    if (!scrollBtn) {
        const btn = document.createElement('button');
        btn.id = 'scroll-to-top';
        btn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        btn.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 50px;
            height: 50px;
            background: #2563eb;
            color: white;
            border: none;
            border-radius: 50%;
            cursor: pointer;
            z-index: 1000;
            opacity: 0;
            visibility: hidden;
            transition: all 0.3s ease;
            box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
        `;
        btn.addEventListener('click', scrollToTop);
        document.body.appendChild(btn);
    }
    
    const btn = document.getElementById('scroll-to-top');
    if (window.pageYOffset > 300) {
        btn.style.opacity = '1';
        btn.style.visibility = 'visible';
    } else {
        btn.style.opacity = '0';
        btn.style.visibility = 'hidden';
    }
});

// Form validation
function validateForm(formId) {
    const form = document.getElementById(formId);
    if (!form) return false;
    
    const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
    let isValid = true;
    
    inputs.forEach(input => {
        if (!input.value.trim()) {
            input.classList.add('error');
            isValid = false;
        } else {
            input.classList.remove('error');
        }
    });
    
    return isValid;
}

// Add form validation styles
const style = document.createElement('style');
style.textContent = `
    .error {
        border-color: #ef4444 !important;
        box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1) !important;
    }
    
    .favorite-btn {
        position: absolute;
        top: 16px;
        right: 16px;
        background: rgba(255, 255, 255, 0.9);
        border: none;
        border-radius: 50%;
        width: 40px;
        height: 40px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
        z-index: 2;
    }
    
    .favorite-btn:hover {
        background: white;
        transform: scale(1.1);
    }
    
    .favorite-btn.favorited {
        color: #ef4444;
    }
    
    .favorite-btn.favorited i {
        animation: heartBeat 0.3s ease;
    }
    
    @keyframes heartBeat {
        0% { transform: scale(1); }
        50% { transform: scale(1.3); }
        100% { transform: scale(1); }
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
    }
    
    .notification-close {
        background: none;
        border: none;
        color: white;
        font-size: 1.2rem;
        cursor: pointer;
        padding: 0;
        line-height: 1;
    }
`;
document.head.appendChild(style);
