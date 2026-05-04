// Global product handlers for static HTML
(function() {
    'use strict';

    // Handle add to cart from static HTML
    window.handleAddToCart = function(event, productId, productName, price, imageUrl) {
        event.preventDefault();
        event.stopPropagation();
        
        // Use the addToCart function from product.js if available
        if (typeof window.addToCart === 'function') {
            window.addToCart(productId, productName, price, imageUrl);
        } else {
            // Fallback if product.js not loaded yet
            if (!AuthUtils || !AuthUtils.isAuthenticated()) {
                $('#loginModal').modal('show');
                showNotification('Please login to add items to cart', 'warning');
                return;
            }

            const userInfo = AuthUtils.getUserInfo();
            if (!userInfo || !userInfo.userId) {
                showNotification('Please login to add items to cart', 'warning');
                return;
            }

            // Add to local cart
            let cart = JSON.parse(localStorage.getItem('cart') || '[]');
            const existingItem = cart.find(item => item.productId === productId);
            
            if (existingItem) {
                existingItem.quantity += 1;
            } else {
                cart.push({
                    productId: productId,
                    productName: productName,
                    price: price,
                    imageUrl: imageUrl,
                    quantity: 1
                });
            }

            localStorage.setItem('cart', JSON.stringify(cart));
            
            // Update cart badge immediately
            const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
            $('#cartBadge').text(totalItems).toggle(totalItems > 0);
            
            showNotification(`${productName} added to cart!`, 'success');
            
            // Also trigger update via global function
            if (typeof window.updateCartBadge === 'function') {
                window.updateCartBadge();
            }
            
            // Trigger storage event for other tabs
            window.dispatchEvent(new StorageEvent('storage', {
                key: 'cart',
                newValue: JSON.stringify(cart)
            }));
            
            // Also save to backend
            if (typeof ApiServices !== 'undefined' && ApiServices.catalog) {
                ApiServices.catalog.addToCart(userInfo.userId, {
                    productId: productId,
                    quantity: existingItem ? existingItem.quantity : 1
                }).catch(err => console.error('Error saving to backend cart:', err));
            }
        }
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
