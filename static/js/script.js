// Global variables
let cart = [];
let currentBillData = null;

// DOM elements
const categorySelect = document.getElementById('category');
const subcategorySelect = document.getElementById('subcategory');
const productSelect = document.getElementById('product');
const priceInput = document.getElementById('price');
const quantityInput = document.getElementById('quantity');
const addToCartBtn = document.getElementById('add-to-cart');
const cartItemsContainer = document.getElementById('cart-items');
const billItemsContainer = document.getElementById('bill-items');
const billFooter = document.getElementById('bill-footer');
const messageContainer = document.getElementById('message-container');

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Category selection
    categorySelect.addEventListener('change', handleCategoryChange);
    
    // Subcategory selection
    subcategorySelect.addEventListener('change', handleSubcategoryChange);
    
    // Product selection
    productSelect.addEventListener('change', handleProductChange);
    
    // Add to cart
    addToCartBtn.addEventListener('click', addToCart);
    
    // Other buttons
    document.getElementById('generate-bill').addEventListener('click', generateBill);
    document.getElementById('save-bill').addEventListener('click', saveBill);
    document.getElementById('print-bill').addEventListener('click', printBill);
    document.getElementById('clear-all').addEventListener('click', clearAll);
    document.getElementById('search-btn').addEventListener('click', searchBill);
    const exitBtn = document.getElementById('exit-app');
    if (exitBtn) {
        exitBtn.addEventListener('click', exitApplication);
    }
    
    // Customer info update
    document.getElementById('customer-name').addEventListener('input', updateBillCustomerInfo);
    document.getElementById('customer-phone').addEventListener('input', updateBillCustomerInfo);
    document.getElementById('customer-email').addEventListener('input', updateBillCustomerInfo);
    
    // Load initial cart
    loadCart();
});

// Handle category selection
async function handleCategoryChange() {
    const category = categorySelect.value;
    if (!category) {
        resetSubcategoryAndProduct();
        return;
    }
    
    try {
        showLoading(subcategorySelect);
        const response = await fetch('/get_subcategories', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ category: category })
        });
        
        const subcategories = await response.json();
        populateSubcategories(subcategories);
    } catch (error) {
        showMessage('Error loading subcategories', 'error');
        console.error('Error:', error);
    }
}

// Handle subcategory selection
async function handleSubcategoryChange() {
    const subcategory = subcategorySelect.value;
    if (!subcategory) {
        resetProduct();
        return;
    }
    
    try {
        showLoading(productSelect);
        const response = await fetch('/get_products', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ subcategory: subcategory })
        });
        
        const products = await response.json();
        populateProducts(products);
    } catch (error) {
        showMessage('Error loading products', 'error');
        console.error('Error:', error);
    }
}

// Handle product selection
async function handleProductChange() {
    const product = productSelect.value;
    if (!product) {
        priceInput.value = '';
        return;
    }
    
    try {
        const response = await fetch('/get_price', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ product: product })
        });
        
        const data = await response.json();
        priceInput.value = data.price;
        quantityInput.value = 1;
    } catch (error) {
        showMessage('Error loading price', 'error');
        console.error('Error:', error);
    }
}

// Show loading animation
function showLoading(element) {
    element.innerHTML = '<option value="">Loading...</option>';
    element.disabled = true;
}

// Populate subcategories dropdown
function populateSubcategories(subcategories) {
    subcategorySelect.innerHTML = '<option value="">Select subcategory</option>';
    subcategories.forEach(subcat => {
        const option = document.createElement('option');
        option.value = subcat;
        option.textContent = subcat;
        subcategorySelect.appendChild(option);
    });
    subcategorySelect.disabled = false;
    resetProduct();
}

// Populate products dropdown
function populateProducts(products) {
    productSelect.innerHTML = '<option value="">Select product</option>';
    products.forEach(product => {
        const option = document.createElement('option');
        option.value = product;
        option.textContent = product;
        productSelect.appendChild(option);
    });
    productSelect.disabled = false;
    priceInput.value = '';
}

// Reset subcategory and product
function resetSubcategoryAndProduct() {
    subcategorySelect.innerHTML = '<option value="">Select subcategory</option>';
    subcategorySelect.disabled = true;
    resetProduct();
}

// Reset product
function resetProduct() {
    productSelect.innerHTML = '<option value="">Select product</option>';
    productSelect.disabled = true;
    priceInput.value = '';
}

// Add item to cart
async function addToCart() {
    const product = productSelect.value;
    const price = parseInt(priceInput.value);
    const qty = parseInt(quantityInput.value);
    
    if (!product || !price || !qty || qty <= 0) {
        showMessage('Please select product and enter valid quantity', 'error');
        return;
    }
    
    try {
        addToCartBtn.disabled = true;
        addToCartBtn.innerHTML = '<span class="loading"></span> Adding...';
        
        const response = await fetch('/add_to_cart', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                product: product,
                price: price,
                qty: qty
            })
        });
        
        const data = await response.json();
        if (data.success) {
            cart = data.cart;
            updateCartDisplay();
            updateBillDisplay();
            calculateTotals();
            showMessage('Item added to cart successfully', 'success');
            
            // Reset form
            quantityInput.value = 1;
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Error adding item to cart', 'error');
        console.error('Error:', error);
    } finally {
        addToCartBtn.disabled = false;
        addToCartBtn.innerHTML = 'Add to Cart';
    }
}

// Remove item from cart
async function removeFromCart(index) {
    try {
        const response = await fetch('/remove_from_cart', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ index: index })
        });
        
        const data = await response.json();
        if (data.success) {
            cart = data.cart;
            updateCartDisplay();
            updateBillDisplay();
            calculateTotals();
            showMessage(`Removed ${data.removed_item.product} from cart`, 'success');
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Error removing item from cart', 'error');
        console.error('Error:', error);
    }
}

// Update cart display
function updateCartDisplay() {
    cartItemsContainer.innerHTML = '';
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<div class="empty-cart">Cart is empty. Add some products!</div>';
        return;
    }
    
    cart.forEach((item, index) => {
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <h4>${item.product}</h4>
                <p>Qty: ${item.qty} | Price: Rs.${item.price} | Total: Rs.${item.total}</p>
            </div>
            <button class="cart-item-remove" onclick="removeFromCart(${index})">Remove</button>
        `;
        cartItemsContainer.appendChild(cartItem);
    });
}

// Update bill display
function updateBillDisplay() {
    billItemsContainer.innerHTML = '';
    
    cart.forEach(item => {
        const billItem = document.createElement('div');
        billItem.className = 'bill-item';
        billItem.innerHTML = `
            <span>${item.product.substring(0, 12)}</span>
            <span>${item.qty}</span>
            <span>Rs.${item.price}</span>
            <span>Rs.${item.total}</span>
        `;
        billItemsContainer.appendChild(billItem);
    });
}

// Calculate totals
async function calculateTotals() {
    try {
        const response = await fetch('/calculate_totals');
        const totals = await response.json();
        
        // Update summary inputs
        document.getElementById('sub-total').value = `Rs. ${totals.subtotal}`;
        document.getElementById('tax').value = `Rs. ${totals.tax}`;
        document.getElementById('total').value = `Rs. ${totals.total}`;
        
        // Update bill display
        document.getElementById('bill-subtotal').textContent = totals.subtotal;
        document.getElementById('bill-tax').textContent = totals.tax;
        document.getElementById('bill-total').textContent = totals.total;
        
        currentBillData = totals;
    } catch (error) {
        showMessage('Error calculating totals', 'error');
        console.error('Error:', error);
    }
}

// Generate bill
function generateBill() {
    if (cart.length === 0) {
        showMessage('Add some products to generate bill', 'error');
        return;
    }
    
    billFooter.style.display = 'block';
    showMessage('Bill generated successfully', 'success');
    
    // Scroll to bill area
    document.getElementById('bill-area').scrollIntoView({ behavior: 'smooth' });
}

// Save bill
async function saveBill() {
    if (cart.length === 0) {
        showMessage('No items in cart to save', 'error');
        return;
    }
    
    const customerData = {
        customer_name: document.getElementById('customer-name').value,
        customer_phone: document.getElementById('customer-phone').value,
        customer_email: document.getElementById('customer-email').value,
        totals: currentBillData
    };
    
    try {
        const response = await fetch('/save_bill', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(customerData)
        });
        
        const data = await response.json();
        if (data.success) {
            showMessage(data.message, 'success');
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Error saving bill', 'error');
        console.error('Error:', error);
    }
}

// Print bill as PDF using jsPDF, plain text format
async function printBill() {
    if (cart.length === 0) {
        showMessage('No items in cart to print', 'error');
        return;
    }
    // Dynamically load jsPDF if not loaded
    if (typeof window.jspdf === 'undefined' && typeof window.jsPDF === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = generatePDF;
        document.body.appendChild(script);
    } else {
        generatePDF();
    }

    function pad(str, len) {
        str = String(str);
        return str + ' '.repeat(Math.max(0, len - str.length));
    }

    function generatePDF() {
        const { jsPDF } = window.jspdf || window;
        const doc = new jsPDF();
        const billNo = document.getElementById('bill-number').textContent;
        const customerName = document.getElementById('customer-name').value || '-';
        const customerPhone = document.getElementById('customer-phone').value || '-';
        const customerEmail = document.getElementById('customer-email').value || '-';
        const now = new Date();
        const dateStr = now.getFullYear() + '-' + pad(now.getMonth()+1,2) + '-' + pad(now.getDate(),2) + ' ' + pad(now.getHours(),2) + ':' + pad(now.getMinutes(),2) + ':' + pad(now.getSeconds(),2);
        let lines = [];
        lines.push('      MEGA MALL BILLING SYSTEM');
        lines.push('==========================================');
        lines.push(`Bill Number     : ${billNo}`);
        lines.push(`Customer Name   : ${customerName}`);
        lines.push(`Phone Number    : ${customerPhone}`);
        lines.push(`Email           : ${customerEmail}`);
        lines.push(`Date            : ${dateStr}`);
        lines.push('==========================================');
        lines.push('Product        Qty   Price     Total');
        lines.push('==========================================');
        cart.forEach(item => {
            let prod = (item.product || '').substring(0,12);
            lines.push(pad(prod,12) + '   ' + pad(item.qty,3) + ' Rs.' + pad(item.price,6) + ' Rs.' + item.total);
        });
        lines.push('==========================================');
        lines.push(`Sub Total       :          Rs. ${currentBillData.subtotal}`);
        lines.push(`Tax (18%)       :          Rs. ${currentBillData.tax}`);
        lines.push('==========================================');
        lines.push(`TOTAL AMOUNT    :          Rs. ${currentBillData.total}`);
        lines.push('==========================================');
        lines.push('');
        lines.push('      Thank You For Shopping!');
        lines.push('        Visit Again Soon!');
        lines.push('');
        lines.push('==========================================');
        doc.setFont('courier', 'normal');
        doc.setFontSize(12);
        doc.text(lines, 10, 20);
        doc.save(`bill_${billNo}.pdf`);
        showMessage('Bill PDF downloaded successfully', 'success');
    }
}

// Clear all with custom modal
async function clearAll() {
    showClearModal();
}

function showClearModal() {
    // Prevent multiple modals
    if (document.getElementById('clear-modal')) return;
    let modal = document.createElement('div');
    modal.id = 'clear-modal';
    modal.style.position = 'fixed';
    modal.style.top = 0;
    modal.style.left = 0;
    modal.style.width = '100vw';
    modal.style.height = '100vh';
    modal.style.background = 'rgba(0,0,0,0.4)';
    modal.style.zIndex = 9999;
    modal.style.display = 'flex';
    modal.style.justifyContent = 'center';
    modal.style.alignItems = 'center';
    modal.innerHTML = `<div style="background:#fff;padding:2rem 2.5rem;border-radius:12px;box-shadow:0 2px 16px #0002;text-align:center;min-width:260px;">
        <div style='font-size:1.3rem;margin-bottom:1rem;'>Are you sure you want to clear all data?</div>
        <button id='clear-ok' style='background:#27ae60;color:#fff;padding:0.5rem 1.5rem;border:none;border-radius:6px;font-size:1rem;margin-right:1rem;'>OK</button>
        <button id='clear-cancel' style='background:#e74c3c;color:#fff;padding:0.5rem 1.5rem;border:none;border-radius:6px;font-size:1rem;'>Cancel</button>
    </div>`;
    document.body.appendChild(modal);
    document.getElementById('clear-ok').onclick = async function() {
        document.body.removeChild(modal);
        try {
            const response = await fetch('/clear_session', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            const data = await response.json();
            if (data.success) {
                document.getElementById('customer-name').value = '';
                document.getElementById('customer-phone').value = '';
                document.getElementById('customer-email').value = '';
                document.getElementById('search-bill').value = '';
                categorySelect.value = '';
                resetSubcategoryAndProduct();
                quantityInput.value = 1;
                cart = [];
                updateCartDisplay();
                billItemsContainer.innerHTML = '';
                billFooter.style.display = 'none';
                document.getElementById('sub-total').value = '';
                document.getElementById('tax').value = '';
                document.getElementById('total').value = '';
                document.getElementById('bill-number').textContent = data.new_bill_no;
                updateBillCustomerInfo();
                showMessage('All data cleared successfully', 'success');
            }
        } catch (error) {
            showMessage('Error clearing data', 'error');
            console.error('Error:', error);
        }
    };
    document.getElementById('clear-cancel').onclick = function() {
        document.body.removeChild(modal);
    };
}

// Search bill
async function searchBill() {
    const billNo = document.getElementById('search-bill').value;
    if (!billNo) {
        showMessage('Please enter bill number', 'error');
        return;
    }
    
    try {
        const response = await fetch('/search_bill', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ bill_no: billNo })
        });
        
        const data = await response.json();
        if (data.success) {
            displaySearchedBill(data.bill_data);
            showMessage('Bill found and loaded', 'success');
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Error searching bill', 'error');
        console.error('Error:', error);
    }
}

// Exit application (clear session and visually disable screen)
async function exitApplication() {
    if (!confirm('Exit application? This will clear current session data.')) {
        return;
    }
    try {
        const response = await fetch('/exit_app', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (data.success) {
            showMessage(data.message, 'success');
            // Create overlay to disable screen
            let overlay = document.createElement('div');
            overlay.id = 'exit-overlay';
            overlay.style.position = 'fixed';
            overlay.style.top = 0;
            overlay.style.left = 0;
            overlay.style.width = '100vw';
            overlay.style.height = '100vh';
            overlay.style.background = 'rgba(0,0,0,0.5)';
            overlay.style.zIndex = 9999;
            overlay.style.display = 'flex';
            overlay.style.flexDirection = 'column';
            overlay.style.justifyContent = 'center';
            overlay.style.alignItems = 'center';
            overlay.innerHTML = `<div style="background: #fff; padding: 2rem 3rem; border-radius: 12px; box-shadow: 0 2px 16px #0002; font-size: 1.3rem; text-align: center;">
                <span style='font-size:2.5rem;'>👋</span><br><b>Session Ended</b><br><br>You may now close this tab.<br><br><button id='reload-app' style='margin-top:1rem; padding:0.5rem 1.5rem; font-size:1rem;'>Reload</button>
            </div>`;
            document.body.appendChild(overlay);
            // Optionally allow reload
            document.getElementById('reload-app').onclick = function() {
                window.location.reload();
            };
        } else {
            showMessage('Unable to exit session', 'error');
        }
    } catch (e) {
        showMessage('Error during exit', 'error');
    }
}

// Display searched bill
function displaySearchedBill(billData) {
    // Update customer info
    document.getElementById('customer-name').value = billData.customer_name;
    document.getElementById('customer-phone').value = billData.customer_phone;
    document.getElementById('customer-email').value = billData.customer_email;
    
    // Update bill display
    document.getElementById('bill-number').textContent = billData.bill_no;
    updateBillCustomerInfo();
    
    // Update cart
    cart = billData.cart;
    updateCartDisplay();
    updateBillDisplay();
    
    // Update totals
    const totals = billData.totals;
    document.getElementById('sub-total').value = `Rs. ${totals.subtotal}`;
    document.getElementById('tax').value = `Rs. ${totals.tax}`;
    document.getElementById('total').value = `Rs. ${totals.total}`;
    document.getElementById('bill-subtotal').textContent = totals.subtotal;
    document.getElementById('bill-tax').textContent = totals.tax;
    document.getElementById('bill-total').textContent = totals.total;
    
    billFooter.style.display = 'block';
    currentBillData = totals;
}

// Update bill customer info
function updateBillCustomerInfo() {
    document.getElementById('bill-customer-name').textContent = 
        document.getElementById('customer-name').value || '-';
    document.getElementById('bill-customer-phone').textContent = 
        document.getElementById('customer-phone').value || '-';
    document.getElementById('bill-customer-email').textContent = 
        document.getElementById('customer-email').value || '-';
}

// Load cart on page load
async function loadCart() {
    try {
        const response = await fetch('/calculate_totals');
        if (response.ok) {
            const totals = await response.json();
            currentBillData = totals;
            
            // This will load any existing cart items from session
            updateCartDisplay();
            updateBillDisplay();
            calculateTotals();
        }
    } catch (error) {
        console.log('No existing cart to load');
    }
}

// Show message
function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    messageContainer.appendChild(messageDiv);
    
    // Remove message after 4 seconds
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.remove();
        }
    }, 4000);
}

// Add keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl + Enter to add to cart
    if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        addToCart();
    }
    
    // Ctrl + S to save bill
    if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        saveBill();
    }
    
    // Ctrl + P to print bill
    if (e.ctrlKey && e.key === 'p') {
        e.preventDefault();
        printBill();
    }
});

// Format currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);
}

// Validate email
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Validate phone number
function validatePhone(phone) {
    const re = /^\d{10}$/;
    return re.test(phone);
}

// Add input validation
document.getElementById('customer-email').addEventListener('blur', function() {
    const email = this.value;
    if (email && !validateEmail(email)) {
        showMessage('Please enter a valid email address', 'error');
        this.focus();
    }
});

document.getElementById('customer-phone').addEventListener('blur', function() {
    const phone = this.value;
    if (phone && !validatePhone(phone)) {
        showMessage('Please enter a valid 10-digit phone number', 'error');
        this.focus();
    }
});
