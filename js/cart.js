// Cart Page Integration
(function() {
    'use strict';

    let cart = [];

    $(document).ready(function() {
        loadCart();
        updateCartBadge();
    });

    function loadCart() {
        const savedCart = localStorage.getItem('cart');
        if (savedCart) {
            cart = JSON.parse(savedCart);
        }
        displayCart();
    }

    function displayCart() {
        const container = $('#cartItems');
        
        if (cart.length === 0) {
            container.html(`
                <div class="text-center py-5">
                    <i class="bi bi-cart-x fs-1 text-muted mb-3"></i>
                    <h5 class="text-muted">Your cart is empty</h5>
                    <a href="product.html" class="btn btn-primary mt-3">Continue Shopping</a>
                </div>
            `);
            updateSummary();
            return;
        }

        let html = '<div class="table-responsive"><table class="table">';
        html += '<thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th>Action</th></tr></thead><tbody>';
        
        cart.forEach((item, index) => {
            const subtotal = item.price * item.quantity;
            html += `
                <tr>
                    <td>
                        <div class="d-flex align-items-center">
                            <img src="${item.imageUrl || 'img/product-1.png'}" alt="${item.productName}" class="me-3" style="width: 80px; height: 80px; object-fit: cover;" onerror="this.src='img/product-1.png'">
                            <div>
                                <h6 class="mb-0">${item.productName}</h6>
                                <a href="product-detail.html?id=${item.productId}" class="text-primary small">View Details</a>
                            </div>
                        </div>
                    </td>
                    <td>$${item.price.toFixed(2)}</td>
                    <td>
                        <div class="input-group" style="width: 120px;">
                            <button class="btn btn-outline-secondary btn-sm" type="button" onclick="updateQuantity(${index}, -1)">-</button>
                            <input type="number" class="form-control form-control-sm text-center" value="${item.quantity}" min="1" onchange="updateQuantityInput(${index}, this.value)">
                            <button class="btn btn-outline-secondary btn-sm" type="button" onclick="updateQuantity(${index}, 1)">+</button>
                        </div>
                    </td>
                    <td>$${subtotal.toFixed(2)}</td>
                    <td>
                        <button class="btn btn-sm btn-danger" onclick="removeItem(${index})">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        });
        
        html += '</tbody></table></div>';
        html += '<div class="text-end mt-3"><button class="btn btn-outline-danger" onclick="clearCart()">Clear Cart</button></div>';
        
        container.html(html);
        updateSummary();
    }

    window.updateQuantity = function(index, delta) {
        if (cart[index]) {
            cart[index].quantity = Math.max(1, cart[index].quantity + delta);
            saveCart();
            displayCart();
            updateCartBadge();
        }
    };

    window.updateQuantityInput = function(index, value) {
        const quantity = parseInt(value) || 1;
        if (cart[index]) {
            cart[index].quantity = Math.max(1, quantity);
            saveCart();
            displayCart();
            updateCartBadge();
        }
    };

    window.removeItem = function(index) {
        if (confirm('Remove this item from cart?')) {
            cart.splice(index, 1);
            saveCart();
            displayCart();
            updateCartBadge();
            showNotification('Item removed from cart', 'success');
        }
    };

    window.clearCart = function() {
        if (confirm('Clear all items from cart?')) {
            cart = [];
            saveCart();
            displayCart();
            updateCartBadge();
            showNotification('Cart cleared', 'success');
        }
    };

    window.checkout = function() {
        if (cart.length === 0) {
            showNotification('Your cart is empty', 'warning');
            return;
        }

        if (!AuthUtils.isAuthenticated()) {
            $('#loginModal').modal('show');
            showNotification('Please login to checkout', 'warning');
            return;
        }

        // Redirect to checkout page or show checkout modal
        showNotification('Checkout functionality coming soon!', 'info');
        // In production, redirect to checkout page
        // window.location.href = 'checkout.html';
    };

    function updateSummary() {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = subtotal * 0.1; // 10% tax
        const total = subtotal + tax;

        $('#cartSubtotal').text('$' + subtotal.toFixed(2));
        $('#cartTax').text('$' + tax.toFixed(2));
        $('#cartTotal').text('$' + total.toFixed(2));
    }

    function saveCart() {
        localStorage.setItem('cart', JSON.stringify(cart));
        
        // Trigger storage event for other tabs
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'cart',
            newValue: JSON.stringify(cart)
        }));
        
        // Also save to backend if user is logged in
        const userInfo = AuthUtils.getUserInfo();
        if (userInfo && userInfo.userId) {
            // Sync with backend (optional)
        }
    }

    function updateCartBadge() {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        $('#cartBadge').text(totalItems).toggle(totalItems > 0);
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
