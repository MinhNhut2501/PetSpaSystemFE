// Pricing Plan Order Now Handler
(function() {
    'use strict';

    // Handle Order Now button click
    window.handleOrderNow = function(event, planName) {
        event.preventDefault();
        
        // Check if user is authenticated
        if (!AuthUtils.isAuthenticated()) {
            // Show login modal
            const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
            loginModal.show();
            
            // Show notification
            showNotification('Vui lòng đăng nhập để đặt lịch', 'warning');
            return false;
        }
        
        // User is authenticated, redirect to booking page
        // Store selected plan in sessionStorage if needed
        sessionStorage.setItem('selectedPlan', planName);
        window.location.href = 'booking.html';
        return false;
    };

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
