// Authentication Handler
(function() {
    'use strict';

    // Initialize auth state on page load
    $(document).ready(function() {
        updateAuthUI();
    });

    // Update UI based on authentication state
    function updateAuthUI() {
        const isAuth = AuthUtils.isAuthenticated();
        const userInfo = AuthUtils.getUserInfo();

        if (isAuth && userInfo) {
            // User is logged in
            $('#authUserName').text(userInfo.fullName || userInfo.email || 'User');
            $('#loginBtn').hide();
            $('#registerBtn').hide();
        $('#authDivider').show();
        $('#logoutBtn').show();
        $('#profileBtn').show();
        $('#onboardingBtn').show();
        $('#onboardingNavBtn').show();
        } else {
            // User is not logged in
            $('#authUserName').text('Login');
            $('#loginBtn').show();
            $('#registerBtn').show();
        $('#authDivider').hide();
        $('#logoutBtn').hide();
        $('#profileBtn').hide();
        $('#onboardingBtn').hide();
        $('#onboardingNavBtn').hide();
        }
    }

    // Login Form Handler
    $('#loginForm').on('submit', async function(e) {
        e.preventDefault();
        
        const email = $('#loginEmail').val();
        const password = $('#loginPassword').val();
        const errorDiv = $('#loginError');
        const submitBtn = $(this).find('button[type="submit"]');

        // Clear previous errors
        errorDiv.hide().text('');
        submitBtn.prop('disabled', true).text('Logging in...');

        try {
            const response = await ApiServices.identity.login(email, password);
            
            if (response.data && response.data.token) {
                // Store token
                AuthUtils.setAuthToken(response.data.token);
                
                // Try to get user profile
                try {
                    // Extract userId from token or use email to find user
                    // For now, we'll store basic info and fetch profile separately
                    const userInfo = {
                        email: email,
                        fullName: response.data.fullName || email.split('@')[0],
                        userId: response.data.userId || email // Temporary, should be from JWT
                    };
                    AuthUtils.setUserInfo(userInfo);
                    
                    // Try to fetch full user profile
                    if (userInfo.userId) {
                        try {
                            const profileResponse = await ApiServices.user.getUserProfile(userInfo.userId);
                            if (profileResponse && profileResponse.data) {
                                AuthUtils.setUserInfo({
                                    ...userInfo,
                                    ...profileResponse.data,
                                    userId: profileResponse.data.id || userInfo.userId
                                });
                            }
                        } catch (profileError) {
                            console.log('Could not fetch user profile:', profileError);
                            // Continue with basic info
                        }
                    }
                } catch (userError) {
                    console.log('Error setting user info:', userError);
                    // Store basic info anyway
                    AuthUtils.setUserInfo({
                        email: email,
                        fullName: email.split('@')[0]
                    });
                }

                // Update UI
                updateAuthUI();

                // Close modal
                const loginModal = bootstrap.Modal.getInstance($('#loginModal')[0]);
                loginModal.hide();

                // Show success message
                showNotification('Login successful!', 'success');

                // Clear form
                $('#loginForm')[0].reset();

                // Check if user has pets - if not, show onboarding
                setTimeout(async () => {
                    await checkPetOnboarding();
                }, 1000);
            }
        } catch (error) {
            let errorMessage = 'Login failed. Please check your credentials.';
            if (error.message.includes('CORS')) {
                errorMessage = 'Lỗi CORS: Backend không cho phép request từ origin này.\nVui lòng kiểm tra CORS config trong API Gateway.';
            } else if (error.message.includes('kết nối')) {
                errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra backend đã chạy chưa.';
            } else {
                errorMessage = error.message || errorMessage;
            }
            errorDiv.html(errorMessage.replace(/\n/g, '<br>')).show();
        } finally {
            submitBtn.prop('disabled', false).text('Login');
        }
    });

    // Register Form Handler
    $('#registerForm').on('submit', async function(e) {
        e.preventDefault();
        
        const userData = {
            fullName: $('#registerFullName').val(),
            email: $('#registerEmail').val(),
            password: $('#registerPassword').val(),
            phone: $('#registerPhone').val(),
            address: $('#registerAddress').val(),
            gender: $('#registerGender').val(),
            birthDate: $('#registerBirthDate').val()
        };

        const errorDiv = $('#registerError');
        const successDiv = $('#registerSuccess');
        const submitBtn = $(this).find('button[type="submit"]');

        // Clear previous messages
        errorDiv.hide().text('');
        successDiv.hide().text('');
        submitBtn.prop('disabled', true).text('Registering...');

        try {
            const response = await ApiServices.identity.register(userData);
            
            if (response.code === 200 || response.code === 201) {
                successDiv.text('Registration successful! Please check your email to verify your account.').show();
                
                // Clear form
                $('#registerForm')[0].reset();

                // Show pet onboarding after successful registration
                setTimeout(() => {
                    const registerModal = bootstrap.Modal.getInstance($('#registerModal')[0]);
                    registerModal.hide();
                    // Show pet onboarding modal
                    showPetOnboarding();
                }, 2000);
            }
        } catch (error) {
            let errorMessage = 'Registration failed. Please try again.';
            if (error.message.includes('CORS')) {
                errorMessage = 'Lỗi CORS: Backend không cho phép request từ origin này.\nVui lòng kiểm tra CORS config trong API Gateway.';
            } else if (error.message.includes('kết nối')) {
                errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra backend đã chạy chưa.';
            } else {
                errorMessage = error.message || errorMessage;
            }
            errorDiv.html(errorMessage.replace(/\n/g, '<br>')).show();
        } finally {
            submitBtn.prop('disabled', false).text('Register');
        }
    });

    // Logout Handler
    $('#logoutBtn').on('click', function(e) {
        e.preventDefault();
        ApiServices.identity.logout();
        updateAuthUI();
        showNotification('Logged out successfully!', 'info');
    });

    // Profile Handler
    $('#profileBtn').on('click', function(e) {
        e.preventDefault();
        // Redirect to profile page
        window.location.href = 'profile.html';
    });

    // Show notification function
    function showNotification(message, type = 'info') {
        // Create toast notification
        const toastHtml = `
            <div class="toast align-items-center text-white bg-${type === 'success' ? 'success' : type === 'error' ? 'danger' : 'primary'} border-0" role="alert" aria-live="assertive" aria-atomic="true" style="position: fixed; top: 20px; right: 20px; z-index: 9999;">
                <div class="d-flex">
                    <div class="toast-body">${message}</div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
            </div>
        `;
        
        const toastElement = $(toastHtml).appendTo('body');
        const toast = new bootstrap.Toast(toastElement[0]);
        toast.show();
        
        // Remove toast element after it's hidden
        toastElement.on('hidden.bs.toast', function() {
            $(this).remove();
        });
    }

    // Check pet onboarding
    async function checkPetOnboarding() {
        try {
            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                return;
            }

            const response = await ApiServices.pet.getPets(userInfo.userId);
            if (response && response.data && response.data.length === 0) {
                // User has no pets, show onboarding
                showPetOnboarding();
            }
        } catch (error) {
            console.error('Error checking pets:', error);
        }
    }

    // Show pet onboarding modal
    function showPetOnboarding() {
        // If called manually, skip the check
        const skipCheck = arguments[0] === true;
        
        // Check if onboarding was already shown (unless manually triggered)
        if (!skipCheck && localStorage.getItem('petOnboardingShown') === 'true') {
            // Still show if manually triggered
            if (!arguments[0]) {
                return;
            }
        }

        const onboardingHtml = `
            <div class="modal fade" id="petOnboardingModal" tabindex="-1" aria-labelledby="petOnboardingModalLabel" aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
                <div class="modal-dialog modal-dialog-centered modal-lg">
                    <div class="modal-content">
                        <div class="modal-header bg-primary text-white">
                            <h5 class="modal-title" id="petOnboardingModalLabel">
                                <i class="bi bi-heart-fill me-2"></i>Welcome! Add Your First Pet
                            </h5>
                        </div>
                        <div class="modal-body">
                            <div class="text-center mb-4">
                                <i class="bi bi-heart fs-1 text-primary"></i>
                                <p class="mt-3">To get started with booking services, please add your first pet to your profile.</p>
                            </div>
                            <form id="onboardingPetForm">
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label for="onboardingPetName" class="form-label">Pet Name <span class="text-danger">*</span></label>
                                        <input type="text" class="form-control" id="onboardingPetName" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label for="onboardingPetSpecies" class="form-label">Species <span class="text-danger">*</span></label>
                                        <select class="form-select" id="onboardingPetSpecies" required>
                                            <option value="">Select Species</option>
                                            <option value="Dog">Dog</option>
                                            <option value="Cat">Cat</option>
                                            <option value="Bird">Bird</option>
                                            <option value="Rabbit">Rabbit</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label for="onboardingPetBreed" class="form-label">Breed</label>
                                        <input type="text" class="form-control" id="onboardingPetBreed">
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label for="onboardingPetGender" class="form-label">Gender <span class="text-danger">*</span></label>
                                        <select class="form-select" id="onboardingPetGender" required>
                                            <option value="">Select Gender</option>
                                            <option value="MALE">Male</option>
                                            <option value="FEMALE">Female</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label for="onboardingPetBirthDate" class="form-label">Birth Date</label>
                                        <input type="date" class="form-control" id="onboardingPetBirthDate">
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label for="onboardingPetWeight" class="form-label">Weight (kg)</label>
                                        <input type="number" step="0.1" class="form-control" id="onboardingPetWeight">
                                    </div>
                                </div>
                                <div class="mb-3">
                                    <label for="onboardingPetColor" class="form-label">Color</label>
                                    <input type="text" class="form-control" id="onboardingPetColor">
                                </div>
                                <div class="alert alert-danger" id="onboardingError" style="display: none;"></div>
                                <div class="alert alert-success" id="onboardingSuccess" style="display: none;"></div>
                                <div class="d-flex gap-2">
                                    <button type="submit" class="btn btn-primary flex-fill">Add Pet</button>
                                    <button type="button" class="btn btn-outline-secondary" onclick="skipOnboarding()">Skip for Now</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if any
        $('#petOnboardingModal').remove();
        $('body').append(onboardingHtml);

        const modal = new bootstrap.Modal(document.getElementById('petOnboardingModal'));
        modal.show();

        // Setup form handler
        $('#onboardingPetForm').on('submit', async function(e) {
            e.preventDefault();

            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                showOnboardingError('User information not found');
                return;
            }

            const petData = {
                userId: userInfo.userId,
                name: $('#onboardingPetName').val(),
                species: $('#onboardingPetSpecies').val(),
                breed: $('#onboardingPetBreed').val() || null,
                birthDate: $('#onboardingPetBirthDate').val() || null,
                gender: $('#onboardingPetGender').val(),
                weight: $('#onboardingPetWeight').val() ? parseFloat($('#onboardingPetWeight').val()) : null,
                color: $('#onboardingPetColor').val() || null,
                notes: null
            };

            const submitBtn = $(this).find('button[type="submit"]');
            submitBtn.prop('disabled', true).text('Adding...');

            try {
                const response = await ApiServices.pet.createPet(petData);
                
                if (response && (response.code === 201 || response.code === 200)) {
                    showOnboardingSuccess('Pet added successfully!');
                    localStorage.setItem('petOnboardingShown', 'true');
                    
                    setTimeout(() => {
                        const modalInstance = bootstrap.Modal.getInstance(document.getElementById('petOnboardingModal'));
                        modalInstance.hide();
                        $('#petOnboardingModal').remove();
                    }, 1500);
                } else {
                    showOnboardingError(response.message || 'Failed to add pet');
                }
            } catch (error) {
                showOnboardingError(error.message || 'Failed to add pet. Please try again.');
            } finally {
                submitBtn.prop('disabled', false).text('Add Pet');
            }
        });
    }

    window.skipOnboarding = function() {
        localStorage.setItem('petOnboardingShown', 'true');
        const modalInstance = bootstrap.Modal.getInstance(document.getElementById('petOnboardingModal'));
        modalInstance.hide();
        $('#petOnboardingModal').remove();
    };

    function showOnboardingError(message) {
        $('#onboardingError').text(message).show();
        $('#onboardingSuccess').hide();
    }

    function showOnboardingSuccess(message) {
        $('#onboardingSuccess').text(message).show();
        $('#onboardingError').hide();
    }

    // Make updateAuthUI and showPetOnboarding available globally
    window.updateAuthUI = updateAuthUI;
    window.showPetOnboarding = function() {
        showPetOnboarding(true); // Pass true to skip the check
    };
})();

