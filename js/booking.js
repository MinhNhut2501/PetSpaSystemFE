// Booking Page Integration
(function() {
    'use strict';

    let selectedService = null;
    let allServices = [];
    let selectedServices = [];

    $(document).ready(async function() {
        // Check authentication
        if (!AuthUtils.isAuthenticated()) {
            showNotification('Please login to book a service', 'warning');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
            return;
        }

        // Load selected service from sessionStorage
        const savedService = sessionStorage.getItem('selectedService');
        if (savedService) {
            selectedService = JSON.parse(savedService);
            displaySelectedService();
        }

        // Load all services
        await loadAllServices();

        // Load user pets
        await loadUserPets();

        // Load user bookings
        await loadUserBookings();

        // Load loyalty points
        await loadLoyaltyPoints();

        // Setup form handlers
        setupFormHandlers();
    });

    async function loadUserPets() {
        try {
            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                $('#petId').html('<option value="">Please login</option>');
                return;
            }

            const response = await ApiServices.pet.getPets(userInfo.userId);
            if (response && response.data) {
                const pets = response.data;
                const select = $('#petId');
                select.empty();
                
                if (pets.length === 0) {
                    select.append('<option value="">No pets found. Add a pet first.</option>');
                } else {
                    select.append('<option value="">Select a pet</option>');
                    pets.forEach(pet => {
                        select.append(`<option value="${pet.id}">${pet.name} (${pet.species}${pet.breed ? ' - ' + pet.breed : ''})</option>`);
                    });
                }
            } else {
                $('#petId').html('<option value="">No pets found</option>');
            }
        } catch (error) {
            console.error('Error loading pets:', error);
            $('#petId').html('<option value="">Error loading pets</option>');
        }
    }

    async function loadAllServices() {
        try {
            const response = await ApiServices.catalog.getServices();
            if (response && response.data) {
                allServices = response.data;
                displayAdditionalServices();
            }
        } catch (error) {
            console.error('Error loading services:', error);
        }
    }

    function displaySelectedService() {
        if (!selectedService) {
            return;
        }

        const serviceInfo = `
            <div class="d-flex justify-content-between align-items-center">
                <div>
                    <h6 class="mb-1">${selectedService.name}</h6>
                    <p class="mb-0 text-muted">Price: $${selectedService.price.toFixed(2)}</p>
                    ${selectedService.duration ? `<p class="mb-0 text-muted">Duration: ${selectedService.duration} minutes</p>` : ''}
                </div>
                <button class="btn btn-sm btn-outline-primary" onclick="changeService()">Change</button>
            </div>
        `;
        $('#selectedServiceInfo').html(serviceInfo);

        // Add to selected services if not already added
        if (!selectedServices.find(s => s.id === selectedService.id)) {
            selectedServices.push({
                serviceId: selectedService.id,
                name: selectedService.name,
                price: selectedService.price,
                duration: selectedService.duration || 0
            });
        }

        updateBookingSummary();
    }

    function displayAdditionalServices() {
        const container = $('#additionalServices');
        container.empty();

        if (allServices.length === 0) {
            container.html('<p class="text-muted">No additional services available</p>');
            return;
        }

        allServices.forEach(service => {
            const isSelected = selectedServices.find(s => s.serviceId === service.id);
            const checkbox = `
                <div class="form-check mb-2">
                    <input class="form-check-input" type="checkbox" value="${service.id}" 
                           id="service_${service.id}" ${isSelected ? 'checked' : ''}
                           onchange="toggleService('${service.id}', '${service.name}', ${service.price}, ${service.duration || 0}, this.checked)">
                    <label class="form-check-label" for="service_${service.id}">
                        ${service.name} - $${service.price.toFixed(2)} 
                        ${service.duration ? `(${service.duration} min)` : ''}
                    </label>
                </div>
            `;
            container.append(checkbox);
        });
    }

    window.toggleService = function(serviceId, name, price, duration, isChecked) {
        if (isChecked) {
            selectedServices.push({
                serviceId: serviceId,
                name: name,
                price: price,
                duration: duration
            });
        } else {
            selectedServices = selectedServices.filter(s => s.serviceId !== serviceId);
        }
        updateBookingSummary();
    };

    window.changeService = function() {
        sessionStorage.removeItem('selectedService');
        window.location.href = 'service.html';
    };

    function updateBookingSummary() {
        const totalAmount = selectedServices.reduce((sum, s) => sum + parseFloat(s.price), 0);
        const bookingTime = $('#bookingTime').val();

        $('#summaryService').text(selectedServices.map(s => s.name).join(', ') || '-');
        $('#summaryDate').text(bookingTime ? new Date(bookingTime).toLocaleString() : '-');
        $('#summaryAmount').text(`$${totalAmount.toFixed(2)}`);
    }

    async function loadUserBookings() {
        try {
            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                $('#myBookings').html('<p class="text-muted">Please login to view bookings</p>');
                return;
            }

            const response = await ApiServices.booking.getBookingsByUser(userInfo.userId);
            if (response && response.data) {
                displayBookings(response.data);
            } else {
                $('#myBookings').html('<p class="text-muted">No bookings found</p>');
            }
        } catch (error) {
            console.error('Error loading bookings:', error);
            $('#myBookings').html('<p class="text-danger">Error loading bookings</p>');
        }
    }

    function displayBookings(bookings) {
        if (bookings.length === 0) {
            $('#myBookings').html('<p class="text-muted">No bookings found</p>');
            return;
        }

        let html = '<div class="list-group">';
        bookings.slice(0, 5).forEach(booking => {
            const date = new Date(booking.bookingTime).toLocaleDateString();
            const statusClass = booking.status === 'CONFIRMED' ? 'success' : 
                              booking.status === 'PENDING' ? 'warning' : 'secondary';
            html += `
                <div class="list-group-item">
                    <div class="d-flex justify-content-between">
                        <div>
                            <h6 class="mb-1">${date}</h6>
                            <small class="text-muted">$${booking.totalAmount.toFixed(2)}</small>
                        </div>
                        <span class="badge bg-${statusClass}">${booking.status}</span>
                    </div>
                </div>
            `;
        });
        html += '</div>';
        $('#myBookings').html(html);
    }

    async function loadLoyaltyPoints() {
        try {
            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                return;
            }

            const response = await ApiServices.loyalty.getLoyaltyPoints(userInfo.userId);
            if (response && response.data !== undefined) {
                $('#loyaltyPoints').text(response.data);
            }
        } catch (error) {
            console.error('Error loading loyalty points:', error);
        }
    }

    window.showAddPetModal = function() {
        const modal = new bootstrap.Modal(document.getElementById('addPetModal'));
        modal.show();
    };

    function setupFormHandlers() {
        // Add Pet Form Handler
        $('#addPetForm').on('submit', async function(e) {
            e.preventDefault();
            e.stopPropagation();

            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                showAddPetError('Please login to add a pet');
                return;
            }

            const petData = {
                userId: userInfo.userId,
                name: $('#petName').val(),
                species: $('#petSpecies').val(),
                breed: $('#petBreed').val() || null,
                birthDate: $('#petBirthDate').val() || null,
                gender: $('#petGender').val(),
                weight: $('#petWeight').val() ? parseFloat($('#petWeight').val()) : null,
                color: $('#petColor').val() || null,
                notes: $('#petNotes').val() || null
            };

            const submitBtn = $(this).find('button[type="submit"]');
            submitBtn.prop('disabled', true).text('Adding...');

            try {
                const response = await ApiServices.pet.createPet(petData);
                
                if (response && (response.code === 201 || response.code === 200)) {
                    showAddPetSuccess('Pet added successfully!');
                    
                    // Reload pets
                    await loadUserPets();
                    
                    // Close modal and reset form
                    setTimeout(() => {
                        const modal = bootstrap.Modal.getInstance(document.getElementById('addPetModal'));
                        modal.hide();
                        $('#addPetForm')[0].reset();
                        // Select the newly added pet
                        if (response.data && response.data.id) {
                            $('#petId').val(response.data.id);
                        }
                    }, 1500);
                } else {
                    showAddPetError(response.message || 'Failed to add pet');
                }
            } catch (error) {
                showAddPetError(error.message || 'Failed to add pet. Please try again.');
            } finally {
                submitBtn.prop('disabled', false).text('Add Pet');
            }
        });

        $('#bookingTime').on('change', updateBookingSummary);

        $('#bookingForm').on('submit', async function(e) {
            e.preventDefault();
            e.stopPropagation();

            if (selectedServices.length === 0) {
                showError('Please select at least one service');
                return;
            }

            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                showError('Please login to book a service');
                return;
            }

            const petId = $('#petId').val();
            if (!petId) {
                showError('Please select a pet');
                return;
            }

            const bookingData = {
                userId: userInfo.userId,
                petId: petId,
                bookingTime: $('#bookingTime').val(),
                services: selectedServices.map(s => ({
                    serviceId: s.serviceId,
                    name: s.name,
                    price: s.price,
                    duration: s.duration
                }))
            };

            const submitBtn = $(this).find('button[type="submit"]');
            submitBtn.prop('disabled', true).text('Booking...');

            try {
                const response = await ApiServices.booking.createBooking(bookingData);
                
                if (response && response.code === 201) {
                    showSuccess('Booking created successfully!');
                    sessionStorage.removeItem('selectedService');
                    
                    // Reload bookings
                    await loadUserBookings();
                    await loadLoyaltyPoints();
                    
                    // Reset form
                    $('#bookingForm')[0].reset();
                    selectedServices = [];
                    updateBookingSummary();
                    await loadUserPets(); // Reload pets
                } else {
                    showError(response.message || 'Failed to create booking');
                }
            } catch (error) {
                showError(error.message || 'Failed to create booking. Please try again.');
            } finally {
                submitBtn.prop('disabled', false).text('Confirm Booking');
            }
        });
    }

    function showAddPetError(message) {
        $('#addPetError').text(message).show();
        $('#addPetSuccess').hide();
        setTimeout(() => {
            $('#addPetError').fadeOut();
        }, 5000);
    }

    function showAddPetSuccess(message) {
        $('#addPetSuccess').text(message).show();
        $('#addPetError').hide();
        setTimeout(() => {
            $('#addPetSuccess').fadeOut();
        }, 5000);
    }

    function showError(message) {
        $('#bookingError').text(message).show();
        $('#bookingSuccess').hide();
        setTimeout(() => {
            $('#bookingError').fadeOut();
        }, 5000);
    }

    function showSuccess(message) {
        $('#bookingSuccess').text(message).show();
        $('#bookingError').hide();
        setTimeout(() => {
            $('#bookingSuccess').fadeOut();
        }, 5000);
    }

    function showNotification(message, type = 'info') {
        const toastHtml = `
            <div class="toast align-items-center text-white bg-${type === 'success' ? 'success' : type === 'error' ? 'danger' : type === 'warning' ? 'warning' : 'primary'} border-0" role="alert" aria-live="assertive" aria-atomic="true" style="position: fixed; top: 20px; right: 20px; z-index: 9999;">
                <div class="d-flex">
                    <div class="toast-body">${message}</div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
            </div>
        `;
        
        const toastElement = $(toastHtml).appendTo('body');
        const toast = new bootstrap.Toast(toastElement[0]);
        toast.show();
        
        toastElement.on('hidden.bs.toast', function() {
            $(this).remove();
        });
    }
})();
