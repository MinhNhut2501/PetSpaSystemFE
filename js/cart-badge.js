// Cart Badge Updater - Update cart badge on all pages
(function() {
    'use strict';

    function updateCartBadge() {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        $('#cartBadge').text(totalItems).toggle(totalItems > 0);
    }

    $(document).ready(function() {
        updateCartBadge();
        
        // Update badge when cart changes (listen to storage events)
        $(window).on('storage', function(e) {
            if (e.originalEvent.key === 'cart') {
                updateCartBadge();
            }
        });
        
        // Also update on page visibility change
        $(document).on('visibilitychange', function() {
            if (!document.hidden) {
                updateCartBadge();
            }
        });
    });

    // Make function available globally
    window.updateCartBadge = updateCartBadge;
})();
