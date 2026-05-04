// Product Page Integration
(function() {
    'use strict';

    let products = [];
    let cart = [];

    $(document).ready(async function() {
            // Load cart first
        loadCartFromStorage();
        updateCartBadge();
        
        // Wait for owl carousel to initialize
        if (typeof $.fn.owlCarousel !== 'undefined') {
            // Wait a bit for carousel to be ready
            setTimeout(async () => {
                await loadProducts();
            }, 500);
        } else {
            await loadProducts();
        }
    });

    async function loadProducts() {
        try {
            const response = await ApiServices.catalog.getProducts();
            console.log('Products API response:', response);
            if (response && response.data && Array.isArray(response.data)) {
                products = response.data;
                displayProducts(products);
            } else {
                console.log('No products data or invalid format. Using default products.');
                // Use default products if API fails
                displayDefaultProducts();
            }
        } catch (error) {
            console.error('Error loading products:', error);
            displayDefaultProducts();
        }
    }

    function displayProducts(productsList) {
        const carousel = $('.product-carousel');
        
        // Clear existing items
        carousel.trigger('destroy.owl.carousel');
        carousel.empty();

        productsList.forEach(product => {
            // Escape quotes in product name for onclick
            const escapedName = (product.name || '').replace(/'/g, "\\'");
            const escapedImageUrl = (product.imageUrl || '').replace(/'/g, "\\'");
            
            const productHtml = `
                <div class="pb-5">
                    <div class="product-item position-relative bg-light d-flex flex-column text-center">
                        <img class="img-fluid mb-4" src="${product.imageUrl || 'img/product-1.png'}" alt="${escapedName}" onerror="this.src='img/product-1.png'">
                        <h6 class="text-uppercase">${escapedName}</h6>
                        <h5 class="text-primary mb-0">$${product.price ? product.price.toFixed(2) : '0.00'}</h5>
                        <div class="btn-action d-flex justify-content-center">
                            <a class="btn btn-primary py-2 px-3" href="#" onclick="event.preventDefault(); event.stopPropagation(); window.addToCart('${product.id}', '${escapedName}', ${product.price || 0}, '${escapedImageUrl}'); return false;">
                                <i class="bi bi-cart"></i>
                            </a>
                            <a class="btn btn-primary py-2 px-3" href="product-detail.html?id=${product.id}" onclick="event.stopPropagation();">
                                <i class="bi bi-eye"></i>
                            </a>
                        </div>
                    </div>
                </div>
            `;
            carousel.append(productHtml);
        });
        
        // Reinitialize owl carousel
        if (typeof $.fn.owlCarousel !== 'undefined') {
            carousel.owlCarousel({
                loop: true,
                margin: 10,
                nav: true,
                dots: false,
                responsive: {
                    0: { items: 1 },
                    576: { items: 2 },
                    768: { items: 3 },
                    992: { items: 4 }
                }
            });
        }
    }

    function displayDefaultProducts() {
        // Keep default products if API fails - update existing items
        const defaultProducts = [
            { id: '1', name: 'Premium Dog Food', price: 49.99, image: 'img/product-1.png' },
            { id: '2', name: 'Cat Litter Premium', price: 29.99, image: 'img/product-2.png' },
            { id: '3', name: 'Dog Toy Set', price: 24.99, image: 'img/product-3.png' },
            { id: '4', name: 'Pet Grooming Kit', price: 39.99, image: 'img/product-4.png' }
        ];

        const carousel = $('.product-carousel');
        const items = carousel.find('.product-item');
        
        if (items.length > 0) {
            // Update existing items
            items.each(function(index) {
                if (defaultProducts[index]) {
                    const product = defaultProducts[index];
                    $(this).find('h6').text(product.name);
                    $(this).find('h5').text('$' + product.price.toFixed(2));
                    $(this).find('img').attr('src', product.image);
                    $(this).find('.btn-action a:first').attr('onclick', `window.addToCart('${product.id}', '${product.name}', ${product.price}, '${product.image}'); return false;`);
                    $(this).find('.btn-action a:last').attr('href', `product-detail.html?id=${product.id}`);
                }
            });
        } else {
            // If no items exist, create them
            defaultProducts.forEach(product => {
                const productHtml = `
                    <div class="pb-5">
                        <div class="product-item position-relative bg-light d-flex flex-column text-center">
                            <img class="img-fluid mb-4" src="${product.image}" alt="${product.name}">
                            <h6 class="text-uppercase">${product.name}</h6>
                            <h5 class="text-primary mb-0">$${product.price.toFixed(2)}</h5>
                            <div class="btn-action d-flex justify-content-center">
                                <a class="btn btn-primary py-2 px-3" href="#" onclick="window.addToCart('${product.id}', '${product.name}', ${product.price}, '${product.image}'); return false;">
                                    <i class="bi bi-cart"></i>
                                </a>
                                <a class="btn btn-primary py-2 px-3" href="product-detail.html?id=${product.id}">
                                    <i class="bi bi-eye"></i>
                                </a>
                            </div>
                        </div>
                    </div>
                `;
                carousel.append(productHtml);
            });
        }
    }

    window.addToCart = function(productId, productName, price, imageUrl) {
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

        // Add to local cart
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

        saveCartToStorage();
        updateCartBadge();
        showNotification(`${productName} added to cart!`, 'success');

        // Also save to backend if needed
        ApiServices.catalog.addToCart(userInfo.userId, {
            productId: productId,
            quantity: existingItem ? existingItem.quantity : 1
        }).catch(err => console.error('Error saving to backend cart:', err));
        
        // Trigger storage event for other tabs
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'cart',
            newValue: JSON.stringify(cart)
        }));
    };

    function loadCartFromStorage() {
        const savedCart = localStorage.getItem('cart');
        if (savedCart) {
            cart = JSON.parse(savedCart);
        }
    }

    function saveCartToStorage() {
        localStorage.setItem('cart', JSON.stringify(cart));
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

    // Make cart available globally
    window.getCart = function() {
        return cart;
    };
})();
