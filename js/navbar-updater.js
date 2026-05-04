// Navbar updater script - to be included in all HTML pages
// This ensures consistent navbar across all pages

const navbarAuthHTML = `
                <div class="nav-item dropdown ms-lg-3" id="authDropdown">
                    <a href="#" class="nav-link dropdown-toggle d-flex align-items-center" data-bs-toggle="dropdown" id="authDropdownToggle">
                        <i class="bi bi-person-circle fs-4 me-2"></i>
                        <span id="authUserName">Login</span>
                    </a>
                    <div class="dropdown-menu dropdown-menu-end m-0" id="authDropdownMenu">
                        <a href="#" class="dropdown-item" data-bs-toggle="modal" data-bs-target="#loginModal" id="loginBtn">
                            <i class="bi bi-box-arrow-in-right me-2"></i>Login
                        </a>
                        <a href="#" class="dropdown-item" data-bs-toggle="modal" data-bs-target="#registerModal" id="registerBtn">
                            <i class="bi bi-person-plus me-2"></i>Register
                        </a>
                        <div class="dropdown-divider" id="authDivider" style="display: none;"></div>
                        <a href="#" class="dropdown-item" id="logoutBtn" style="display: none;">
                            <i class="bi bi-box-arrow-right me-2"></i>Logout
                        </a>
                        <a href="#" class="dropdown-item" id="profileBtn" style="display: none;">
                            <i class="bi bi-person me-2"></i>Profile
                        </a>
                    </div>
                </div>
`;

// Function to update navbar in all pages
function updateNavbarWithAuth() {
    // Find the Contact link and insert auth dropdown before it
    const contactLink = document.querySelector('.nav-contact');
    if (contactLink && !document.getElementById('authDropdown')) {
        const navbarNav = contactLink.closest('.navbar-nav');
        if (navbarNav) {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = navbarAuthHTML.trim();
            const authDropdown = tempDiv.firstElementChild;
            contactLink.parentElement.insertBefore(authDropdown, contactLink);
        }
    }
}

// Run on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateNavbarWithAuth);
} else {
    updateNavbarWithAuth();
}

