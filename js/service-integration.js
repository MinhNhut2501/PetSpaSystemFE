// Service Page API Integration
(function() {
    'use strict';

    // Icon mapping for services
    const iconMap = {
        'Pet Boarding': 'flaticon-house',
        'Pet Feeding': 'flaticon-food',
        'Pet Grooming': 'flaticon-grooming',
        'Pet Training': 'flaticon-cat',
        'Pet Exercise': 'flaticon-dog',
        'Pet Treatment': 'flaticon-vaccine',
        'Grooming': 'flaticon-grooming',
        'Boarding': 'flaticon-house',
        'Training': 'flaticon-cat',
        'Exercise': 'flaticon-dog',
        'Treatment': 'flaticon-vaccine',
        'Feeding': 'flaticon-food'
    };

    // Load services from API when page loads
    $(document).ready(async function() {
        await loadServicesFromAPI();
    });

    async function loadServicesFromAPI() {
        try {
            const response = await ApiServices.catalog.getServices();
            console.log('Services API response:', response);
            
            if (response && response.data && Array.isArray(response.data) && response.data.length > 0) {
                // Update services section with API data
                updateServicesSection(response.data);
            } else {
                console.log('No services found or using default content. Response:', response);
            }
        } catch (error) {
            console.error('Error loading services:', error);
            // Keep default content if API fails
        }
    }

    function updateServicesSection(services) {
        // Try multiple selectors to find services container
        let servicesContainer = $('.row.g-5').has('.service-item').first();
        if (servicesContainer.length === 0) {
            servicesContainer = $('.row.g-5').first();
        }
        if (servicesContainer.length === 0) {
            servicesContainer = $('.container').has('.service-item').find('.row').first();
        }
        
        if (servicesContainer.length === 0) {
            console.warn('Services container not found');
            return; // Services section not found
        }

        // Clear existing services
        servicesContainer.empty();

        // Create service items from API data
        services.forEach((service) => {
            const iconClass = getIconClass(service.name);
            const price = service.price ? `$${service.price.toFixed(2)}` : 'Contact us';
            const duration = service.duration ? `${service.duration} min` : '';
            
            const serviceHtml = `
                <div class="col-md-6">
                    <div class="service-item bg-light d-flex p-4">
                        <i class="${iconClass} display-1 text-primary me-4"></i>
                        <div>
                            <h5 class="text-uppercase mb-3">${service.name || 'Service'}</h5>
                            <p class="mb-2">${service.description || 'Professional pet care service'}</p>
                            <p class="text-primary mb-2"><strong>Price: ${price}</strong></p>
                            ${duration ? `<p class="text-muted mb-2">Duration: ${duration}</p>` : ''}
                            <a class="text-primary text-uppercase" href="#" onclick="selectService('${service.id}', '${service.name}', ${service.price}, ${service.duration || 0}); return false;">
                                Book Now<i class="bi bi-chevron-right"></i>
                            </a>
                        </div>
                    </div>
                </div>
            `;
            
            servicesContainer.append(serviceHtml);
        });
    }

    function getIconClass(serviceName) {
        if (!serviceName) return 'flaticon-house';
        
        const name = serviceName.toLowerCase();
        for (const [key, icon] of Object.entries(iconMap)) {
            if (name.includes(key.toLowerCase())) {
                return icon;
            }
        }
        return 'flaticon-house';
    }

    // Function to select service for booking
    window.selectService = function(serviceId, serviceName, price, duration) {
        // Store selected service in sessionStorage
        sessionStorage.setItem('selectedService', JSON.stringify({
            id: serviceId,
            name: serviceName,
            price: price,
            duration: duration
        }));
        
        // Redirect to booking page or show booking modal
        if (AuthUtils.isAuthenticated()) {
            window.location.href = 'booking.html';
        } else {
            // Show login modal
            $('#loginModal').modal('show');
            showNotification('Please login to book a service', 'info');
        }
    };

    // Make function available globally
    window.loadServicesFromAPI = loadServicesFromAPI;
})();

