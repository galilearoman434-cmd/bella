document.addEventListener('DOMContentLoaded', () => {
    // Universal Elements (present on all pages linking this script)
    const notification = document.getElementById('notification');
    const cartItemCountElement = document.getElementById('cart-item-count');
    // headerCartLink is not directly used for events, but good to have reference
    // const headerCartLink = document.getElementById('view-cart'); 

    // Cart array, loaded from localStorage
    let cart = JSON.parse(localStorage.getItem('cart')) || [];

    // --- Helper Functions (used across all pages) ---

    const showNotification = (message, type = 'success') => {
        if (notification) { // Check if notification element exists on the page
            notification.textContent = message;
            notification.className = `notification-visible notification-${type}`;
            setTimeout(() => {
                notification.className = 'notification-hidden';
            }, 3000); // Notification disappears after 3 seconds
        }
    };

    const saveCart = () => {
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartItemCount(); // Update count whenever cart changes
    };

    const updateCartItemCount = () => {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        if (cartItemCountElement) { // Check if element exists
            cartItemCountElement.textContent = totalItems;
        }
    };

    // --- Product Page Logic ---
    // This part runs on 'productos.html', 'productos1.html', etc.
    const addToCartButtons = document.querySelectorAll('.add-to-cart-btn');
    if (addToCartButtons.length > 0) {
        addToCartButtons.forEach(button => {
            button.addEventListener('click', (event) => {
                // IMPORTANT: These lines read the data from the button's data-attributes
                const id = event.target.dataset.id;
                const name = event.target.dataset.name;
                const price = parseFloat(event.target.dataset.price);
                const size = event.target.dataset.size;

                // Attempt to get image from a common element on product pages
                // This tries a few common selectors for product images.
                // If your product image is inside a specific div, make sure it's covered here.
                const imageElement = document.querySelector('.product-image-large img') ||
                                     document.querySelector('.producto-detalle img') || // Added for broader compatibility
                                     document.querySelector('.product-item img') ||
                                     document.querySelector('img[src*="productos"]') ||
                                     document.querySelector('img[src*="product"]');

                // Default placeholder if no image is found
                const image = imageElement ? imageElement.src : 'https://via.placeholder.com/60x60?text=Product';

                const existingItem = cart.find(item => item.id === id);

                if (existingItem) {
                    existingItem.quantity++;
                } else {
                    cart.push({ id, name, price, size, image, quantity: 1 });
                }

                saveCart();
                showNotification('¡Producto añadido al carrito!');
            });
        });
    }

    // --- Cart Page Logic ---
    // This part only runs when on 'cart.html'
    const cartSection = document.getElementById('cart-section');
    if (cartSection) { // Check if we are on the cart page
        const cartItemsContainer = document.getElementById('cart-items');
        const cartSubtotalElement = document.getElementById('cart-subtotal');
        const checkoutBtn = document.getElementById('checkout-btn');
        const paymentModal = document.getElementById('payment-modal');
        const paymentAmountElement = document.getElementById('payment-amount');
        const closePaymentModalBtn = document.getElementById('close-payment-modal');
        const emptyCartMessage = document.getElementById('empty-cart-message');

        const renderCart = () => {
            cartItemsContainer.innerHTML = ''; // Clear existing items

            if (cart.length === 0) {
                emptyCartMessage.style.display = 'block';
                checkoutBtn.disabled = true;
                cartSubtotalElement.textContent = '₡ 0';
                updateCartItemCount();
                return;
            } else {
                emptyCartMessage.style.display = 'none';
            }

            let subtotal = 0;

            cart.forEach(item => {
                const itemTotal = item.price * item.quantity;
                subtotal += itemTotal;

                const cartItemDiv = document.createElement('div');
                cartItemDiv.classList.add('cart-item');
                cartItemDiv.dataset.id = item.id;

                cartItemDiv.innerHTML = `
                    <div class="cart-item-info cart-col product-col">
                        <img src="${item.image}" alt="${item.name}">
                        <div class="cart-item-details">
                            <h4>${item.name}</h4>
                            <p>Tamaño: ${item.size}</p>
                        </div>
                    </div>
                    <div class="cart-item-price cart-col price-col">₡ ${item.price.toLocaleString('es-CR')}</div>
                    <div class="quantity-controls cart-col quantity-col">
                        <button class="quantity-minus" data-id="${item.id}">-</button>
                        <input type="number" class="quantity-input" value="${item.quantity}" min="1" data-id="${item.id}">
                        <button class="quantity-plus" data-id="${item.id}">+</button>
                    </div>
                    <div class="cart-item-total cart-col total-col">₡ ${itemTotal.toLocaleString('es-CR')}</div>
                    <button class="remove-item-btn" data-id="${item.id}">&#128465;</button> `;
                cartItemsContainer.appendChild(cartItemDiv);
            });

            cartSubtotalElement.textContent = `₡ ${subtotal.toLocaleString('es-CR')}`;
            updateCartItemCount();
            checkoutBtn.disabled = false;
        };

        // Event delegation for cart quantity controls and remove button on cart.html
        cartItemsContainer.addEventListener('click', (event) => {
            const target = event.target;
            const id = target.dataset.id;

            if (target.classList.contains('quantity-minus')) {
                const item = cart.find(item => item.id === id);
                if (item && item.quantity > 1) {
                    item.quantity--;
                    saveCart();
                    renderCart();
                }
            } else if (target.classList.contains('quantity-plus')) {
                const item = cart.find(item => item.id === id);
                if (item) {
                    item.quantity++;
                    saveCart();
                    renderCart();
                }
            } else if (target.classList.contains('remove-item-btn')) {
                cart = cart.filter(item => item.id !== id);
                saveCart();
                renderCart();
                showNotification('Producto eliminado del carrito.', 'info');
            }
        });

        cartItemsContainer.addEventListener('change', (event) => {
            const target = event.target;
            if (target.classList.contains('quantity-input')) {
                const id = target.dataset.id;
                let newQuantity = parseInt(target.value);
                if (isNaN(newQuantity) || newQuantity < 1) {
                    newQuantity = 1;
                    target.value = 1; // Correct the input field visually
                }
                const item = cart.find(item => item.id === id);
                if (item) {
                    item.quantity = newQuantity;
                    saveCart();
                    renderCart();
                }
            }
        });

        // Checkout button logic on cart.html
        checkoutBtn.addEventListener('click', () => {
            const subtotalText = cartSubtotalElement.textContent;
            // Clean up the string to get a number (remove '₡ ' and thousands separators)
            const cleanSubtotal = subtotalText.replace(/[₡\s,]/g, '');
            const numericSubtotal = parseFloat(cleanSubtotal);
            paymentAmountElement.textContent = `₡ ${numericSubtotal.toLocaleString('es-CR')}`;

            paymentModal.classList.remove('modal-hidden');
            paymentModal.classList.add('modal-visible');
            cart = []; // Clear cart after "checkout"
            saveCart();
            renderCart(); // Update cart display to empty
            showNotification('¡Pedido realizado! Sigue las instrucciones para pagar.', 'success');
        });

        closePaymentModalBtn.addEventListener('click', () => {
            paymentModal.classList.remove('modal-visible');
            paymentModal.classList.add('modal-hidden');
            // Optionally, redirect to products page or show a thank you message
            window.location.href = 'productos.html'; // Redirect to main products page (your product gallery)
        });

        // Initial render of cart when cart.html loads
        renderCart();
    }

    // Always update cart count when any page loads
    updateCartItemCount();
});