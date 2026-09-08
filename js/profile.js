// Profile Page Integration
(function() {
    'use strict';

    $(document).ready(async function() {
        // Check authentication
        if (!AuthUtils.isAuthenticated()) {
            showNotification('Please login to view your profile', 'warning');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
            return;
        }

        // Load user profile
        await loadUserProfile();

        // Load user pets
        await loadUserPets();

        // Load user bookings
        await loadUserBookings();

        // Load loyalty points
        await loadLoyaltyPoints();

        // Setup form handlers
        setupFormHandlers();
    });

    async function loadUserProfile() {
        try {
            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                showError('User information not found');
                return;
            }

            const response = await ApiServices.user.getUserProfile(userInfo.userId);
            if (response && response.data) {
                populateProfileForm(response.data);
            } else {
                // Use stored user info
                populateProfileForm(userInfo);
            }
        } catch (error) {
            console.error('Error loading profile:', error);
            // Use stored user info as fallback
            const userInfo = AuthUtils.getUserInfo();
            if (userInfo) {
                populateProfileForm(userInfo);
            } else {
                showError('Could not load profile information');
            }
        }
    }

    function populateProfileForm(profile) {
        $('#fullName').val(profile.fullName || '');
        $('#email').val(profile.email || '');
        $('#phone').val(profile.phone || '');
        $('#address').val(profile.address || '');
        $('#gender').val(profile.gender || '');
        
        if (profile.birthDate) {
            const birthDate = typeof profile.birthDate === 'string' 
                ? profile.birthDate.split('T')[0] 
                : profile.birthDate;
            $('#birthDate').val(birthDate);
        }

        $('#profileName').text(profile.fullName || profile.email || 'User');
        $('#profileEmail').text(profile.email || '-');

        if (profile.avatarUrl) {
            $('#profileAvatar').attr('src', profile.avatarUrl);
        }
    }

    async function loadUserBookings() {
        try {
            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                $('#myBookingsList').html('<p class="text-muted">Please login to view bookings</p>');
                return;
            }

            const response = await ApiServices.booking.getBookingsByUser(userInfo.userId);
            if (response && response.data && response.data.length > 0) {
                displayBookings(response.data);
            } else {
                $('#myBookingsList').html('<p class="text-muted">No bookings found</p>');
            }
        } catch (error) {
            console.error('Error loading bookings:', error);
            $('#myBookingsList').html('<p class="text-danger">Error loading bookings</p>');
        }
    }

    function displayBookings(bookings) {
        let html = '<div class="table-responsive"><table class="table table-hover">';
        html += '<thead><tr><th>Date</th><th>Status</th><th>Amount</th><th>Services</th></tr></thead><tbody>';
        
        bookings.forEach(booking => {
            const date = new Date(booking.bookingTime).toLocaleString();
            const statusClass = booking.status === 'CONFIRMED' ? 'success' : 
                              booking.status === 'PENDING' ? 'warning' : 
                              booking.status === 'CANCELLED' ? 'danger' : 'secondary';
            const services = booking.services ? booking.services.map(s => s.name).join(', ') : '-';
            
            html += `
                <tr>
                    <td>${date}</td>
                    <td><span class="badge bg-${statusClass}">${booking.status}</span></td>
                    <td>$${booking.totalAmount ? booking.totalAmount.toFixed(2) : '0.00'}</td>
                    <td>${services}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table></div>';
        $('#myBookingsList').html(html);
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

    async function loadUserPets() {
        try {
            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                $('#myPetsList').html('<p class="text-muted">Please login to view pets</p>');
                return;
            }

            const response = await ApiServices.pet.getPets(userInfo.userId);
            if (response && response.data && response.data.length > 0) {
                displayPets(response.data);
            } else {
                $('#myPetsList').html('<p class="text-muted">No pets found. Add your first pet!</p>');
            }
        } catch (error) {
            console.error('Error loading pets:', error);
            $('#myPetsList').html('<p class="text-danger">Error loading pets</p>');
        }
    }

    function displayPets(pets) {
        let html = '<div class="row g-3">';
        pets.forEach(pet => {
            const age = pet.birthDate ? calculateAge(pet.birthDate) : 'Unknown';
            html += `
                <div class="col-md-6">
                    <div class="card">
                        <div class="card-body">
                            <h6 class="card-title">${pet.name}</h6>
                            <p class="card-text mb-1"><small class="text-muted">${pet.species}${pet.breed ? ' - ' + pet.breed : ''}</small></p>
                            <p class="card-text mb-1"><small>Gender: ${pet.gender || 'N/A'}</small></p>
                            <p class="card-text mb-1"><small>Age: ${age}</small></p>
                            ${pet.weight ? `<p class="card-text mb-1"><small>Weight: ${pet.weight} kg</small></p>` : ''}
                            <div class="d-flex gap-2 mt-2">
                                <button class="btn btn-sm btn-outline-primary" onclick="editPet(${pet.id})">Edit</button>
                                <button class="btn btn-sm btn-outline-danger" onclick="deletePet(${pet.id})">Delete</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        html += '</div>';
        $('#myPetsList').html(html);
    }

    function calculateAge(birthDate) {
        const today = new Date();
        const birth = new Date(birthDate);
        let years = today.getFullYear() - birth.getFullYear();
        let months = today.getMonth() - birth.getMonth();
        if (months < 0) {
            years--;
            months += 12;
        }
        if (years > 0) {
            return `${years} year${years > 1 ? 's' : ''}${months > 0 ? ', ' + months + ' month' + (months > 1 ? 's' : '') : ''}`;
        }
        return `${months} month${months > 1 ? 's' : ''}`;
    }

    window.showAddPetModal = function() {
        const modal = new bootstrap.Modal(document.getElementById('addPetModal'));
        modal.show();
    };

    window.editPet = async function(petId) {
        try {
            const response = await ApiServices.pet.getPetById(petId);
            if (response && response.data) {
                const pet = response.data;
                $('#petName').val(pet.name);
                $('#petSpecies').val(pet.species);
                $('#petBreed').val(pet.breed || '');
                $('#petGender').val(pet.gender);
                $('#petBirthDate').val(pet.birthDate || '');
                $('#petWeight').val(pet.weight || '');
                $('#petColor').val(pet.color || '');
                $('#petNotes').val(pet.notes || '');
                
                // Change form to update mode
                $('#addPetForm').data('petId', petId);
                $('#addPetModalLabel').text('Edit Pet');
                $('#addPetForm button[type="submit"]').text('Update Pet');
                
                const modal = new bootstrap.Modal(document.getElementById('addPetModal'));
                modal.show();
            }
        } catch (error) {
            showError('Error loading pet information');
        }
    };

    window.deletePet = async function(petId) {
        if (!confirm('Are you sure you want to delete this pet?')) {
            return;
        }

        try {
            await ApiServices.pet.deletePet(petId);
            showSuccess('Pet deleted successfully!');
            await loadUserPets();
        } catch (error) {
            showError('Error deleting pet');
        }
    };

    function setupFormHandlers() {
        // Add/Edit Pet Form Handler
        $('#addPetForm').on('submit', async function(e) {
            e.preventDefault();
            e.stopPropagation();

            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                showAddPetError('Please login to add a pet');
                return;
            }

            const petId = $(this).data('petId');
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
            submitBtn.prop('disabled', true).text(petId ? 'Updating...' : 'Adding...');

            try {
                let response;
                if (petId) {
                    response = await ApiServices.pet.updatePet(petId, petData);
                } else {
                    response = await ApiServices.pet.createPet(petData);
                }
                
                if (response && (response.code === 201 || response.code === 200)) {
                    showAddPetSuccess(petId ? 'Pet updated successfully!' : 'Pet added successfully!');
                    
                    // Reload pets
                    await loadUserPets();
                    
                    // Close modal and reset form
                    setTimeout(() => {
                        const modal = bootstrap.Modal.getInstance(document.getElementById('addPetModal'));
                        modal.hide();
                        $('#addPetForm')[0].reset();
                        $('#addPetForm').removeData('petId');
                        $('#addPetModalLabel').text('Add New Pet');
                        $('#addPetForm button[type="submit"]').text('Add Pet');
                    }, 1500);
                } else {
                    showAddPetError(response.message || 'Failed to save pet');
                }
            } catch (error) {
                showAddPetError(error.message || 'Failed to save pet. Please try again.');
            } finally {
                submitBtn.prop('disabled', false).text(petId ? 'Update Pet' : 'Add Pet');
            }
        });

        // Reset form when modal is closed
        $('#addPetModal').on('hidden.bs.modal', function() {
            $('#addPetForm')[0].reset();
            $('#addPetForm').removeData('petId');
            $('#addPetModalLabel').text('Add New Pet');
            $('#addPetForm button[type="submit"]').text('Add Pet');
            $('#addPetError').hide();
            $('#addPetSuccess').hide();
        });

        // Avatar upload
        $('#avatarInput').on('change', async function(e) {
            const file = e.target.files[0];
            if (!file) return;

            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                showError('User information not found');
                return;
            }

            try {
                const response = await ApiServices.user.uploadAvatar(userInfo.userId, file);
                if (response && response.avatarUrl) {
                    $('#profileAvatar').attr('src', response.avatarUrl);
                    showSuccess('Avatar updated successfully!');
                } else {
                    showError('Failed to upload avatar');
                }
            } catch (error) {
                showError('Failed to upload avatar: ' + (error.message || 'Unknown error'));
            }
        });

        // Profile form submission
        $('#profileForm').on('submit', async function(e) {
            e.preventDefault();
            e.stopPropagation();

            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                showError('User information not found');
                return;
            }

            // Get current values
            const currentFullName = $('#fullName').val();
            const currentEmail = $('#email').val();
            const currentPhone = $('#phone').val();
            const currentAddress = $('#address').val();
            const currentGender = $('#gender').val();
            const currentBirthDate = $('#birthDate').val();

            // Build partial update - only include fields that have values
            // Email is always required for update
            const profileData = {
                email: currentEmail || userInfo.email // Email is required
            };

            // Only add fields that have values (partial update)
            if (currentFullName && currentFullName.trim() !== '') {
                profileData.fullName = currentFullName.trim();
            }
            if (currentPhone && currentPhone.trim() !== '') {
                profileData.phone = currentPhone.trim();
            }
            if (currentAddress && currentAddress.trim() !== '') {
                profileData.address = currentAddress.trim();
            }
            if (currentGender && currentGender.trim() !== '') {
                profileData.gender = currentGender.trim();
            }
            if (currentBirthDate && currentBirthDate.trim() !== '') {
                profileData.birthDate = currentBirthDate.trim();
            }

            const submitBtn = $(this).find('button[type="submit"]');
            submitBtn.prop('disabled', true).text('Updating...');

            try {
                const response = await ApiServices.user.updateUserProfile(profileData);
                
                if (response && (response.code === 200 || response.code === 201)) {
                    showSuccess('Profile updated successfully!');
                    
                    // Update stored user info with new values
                    const updatedUserInfo = {
                        ...userInfo,
                        fullName: profileData.fullName || userInfo.fullName,
                        email: profileData.email || userInfo.email,
                        phone: profileData.phone || userInfo.phone,
                        address: profileData.address || userInfo.address,
                        gender: profileData.gender || userInfo.gender,
                        birthDate: profileData.birthDate || userInfo.birthDate
                    };
                    AuthUtils.setUserInfo(updatedUserInfo);
                    
                    // Update display
                    if (profileData.fullName) {
                        $('#profileName').text(profileData.fullName);
                    }
                    if (profileData.email) {
                        $('#profileEmail').text(profileData.email);
                    }
                    
                    // Reload profile to get latest data
                    await loadUserProfile();
                } else {
                    showError(response.message || 'Failed to update profile');
                }
            } catch (error) {
                console.error('Update profile error:', error);
                let errorMessage = 'Failed to update profile. Please try again.';
                
                // Check if it's actually a success but CORS parsing issue
                if (error.message && error.message.includes('CORS')) {
                    // Sometimes backend succeeds but browser blocks response
                    // Check if we can still consider it success
                    console.log('CORS error detected, but backend may have succeeded');
                    errorMessage = 'CORS Error: Backend không cho phép request từ origin này. Vui lòng: 1. Restart Identity Service và API Gateway 2. Clear browser cache 3. Kiểm tra User Service đã chạy chưa (port 8086)\n\nLưu ý: Nếu backend log cho thấy update thành công, có thể chỉ là vấn đề CORS headers. Hãy refresh trang để xem dữ liệu đã được update chưa.';
                } else if (error.message) {
                    errorMessage = error.message;
                }
                
                showError(errorMessage);
                
                // Try to reload profile anyway in case update succeeded
                setTimeout(async () => {
                    try {
                        await loadUserProfile();
                    } catch (e) {
                        console.error('Failed to reload profile:', e);
                    }
                }, 1000);
            } finally {
                submitBtn.prop('disabled', false).text('Update Profile');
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
        $('#profileError').text(message).show();
        $('#profileSuccess').hide();
        setTimeout(() => {
            $('#profileError').fadeOut();
        }, 5000);
    }

    function showSuccess(message) {
        $('#profileSuccess').text(message).show();
        $('#profileError').hide();
        setTimeout(() => {
            $('#profileSuccess').fadeOut();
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
