// Product Detail Page Integration
(function() {
    'use strict';

    let currentProduct = null;

    $(document).ready(async function() {
        // Get product ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const productId = urlParams.get('id');

        if (productId) {
            await loadProductDetail(productId);
        } else {
            showError('Product ID not found');
        }
    });

    async function loadProductDetail(productId) {
        try {
            const response = await ApiServices.catalog.getProduct(productId);
            if (response && response.data) {
                currentProduct = response.data;
                displayProductDetail(currentProduct);
            } else {
                showError('Product not found');
                // Show default product if API fails
                showDefaultProduct(productId);
            }
        } catch (error) {
            console.error('Error loading product:', error);
            showError('Error loading product details. Showing default product.');
            // Show default product if API fails
            showDefaultProduct(productId);
        }
    }

    function showDefaultProduct(productId) {
        // Default product data
        const defaultProducts = {
            '1': { id: '1', name: 'Premium Dog Food', description: 'High-quality nutrition for your beloved dog.', price: 49.99, imageUrl: 'img/product-1.png' },
            '2': { id: '2', name: 'Cat Litter Premium', description: 'Odor-absorbing cat litter.', price: 29.99, imageUrl: 'img/product-2.png' },
            '3': { id: '3', name: 'Dog Toy Set', description: 'Durable and safe toys.', price: 24.99, imageUrl: 'img/product-3.png' },
            '4': { id: '4', name: 'Pet Grooming Kit', description: 'Complete grooming kit.', price: 39.99, imageUrl: 'img/product-4.png' }
        };
        
        const product = defaultProducts[productId] || defaultProducts['1'];
        currentProduct = product;
        displayProductDetail(product);
    }

    function displayProductDetail(product) {
        $('#productName').text(product.name);
        $('#productPrice').text('$' + (product.price ? product.price.toFixed(2) : '0.00'));
        $('#productDescription').text(product.description || 'No description available');
        
        if (product.imageUrl) {
            $('#productImage').attr('src', product.imageUrl).on('error', function() {
                $(this).attr('src', 'img/product-1.png');
            });
        }
    }

    window.changeQuantity = function(delta) {
        const quantityInput = $('#productQuantity');
        let current = parseInt(quantityInput.val()) || 1;
        current = Math.max(1, current + delta);
        quantityInput.val(current);
    };

    window.addToCartFromDetail = function() {
        if (!currentProduct) {
            showError('Product information not available');
            return;
        }

        if (!AuthUtils.isAuthenticated()) {
            $('#loginModal').modal('show');
            showNotification('Please login to add items to cart', 'warning');
            return;
        }

        const userInfo = AuthUtils.getUserInfo();
        if (!userInfo || !userInfo.userId) {
            showNotification('Please login to add items to cart', 'warning');
            return;
        }

        const quantity = parseInt($('#productQuantity').val()) || 1;

        // Add to local cart
        let cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const existingItem = cart.find(item => item.productId === currentProduct.id);
        
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.push({
                productId: currentProduct.id,
                productName: currentProduct.name,
                price: currentProduct.price,
                imageUrl: currentProduct.imageUrl,
                quantity: quantity
            });
        }

        localStorage.setItem('cart', JSON.stringify(cart));
        
        // Update cart badge immediately
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        $('#cartBadge').text(totalItems).toggle(totalItems > 0);
        
        showSuccess(`${currentProduct.name} (${quantity}) added to cart!`);

        // Also save to backend
        ApiServices.catalog.addToCart(userInfo.userId, {
            productId: currentProduct.id,
            quantity: existingItem ? existingItem.quantity : quantity
        }).catch(err => console.error('Error saving to backend cart:', err));
        
        // Trigger storage event for other tabs
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'cart',
            newValue: JSON.stringify(cart)
        }));
        
        // Update cart badge if function exists
        if (typeof window.updateCartBadge === 'function') {
            window.updateCartBadge();
        }
    };

    function showError(message) {
        $('#productError').text(message).show();
        $('#productSuccess').hide();
        setTimeout(() => {
            $('#productError').fadeOut();
        }, 5000);
    }

    function showSuccess(message) {
        $('#productSuccess').text(message).show();
        $('#productError').hide();
        setTimeout(() => {
            $('#productSuccess').fadeOut();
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
