// Contact Page Integration
(function() {
    'use strict';

    $(document).ready(function() {
        setupContactForm();
    });

    function setupContactForm() {
        $('#contactForm').on('submit', async function(e) {
            e.preventDefault();
            e.stopPropagation();

            const contactData = {
                name: $('#contactName').val(),
                email: $('#contactEmail').val(),
                subject: $('#contactSubject').val(),
                message: $('#contactMessage').val()
            };

            const submitBtn = $(this).find('button[type="submit"]');
            submitBtn.prop('disabled', true).text('Sending...');

            try {
                const response = await ApiServices.contact.sendContactMessage(contactData);
                
                if (response && (response.code === 200 || response.code === 201)) {
                    showSuccess(response.message || 'Message sent successfully!');
                    $('#contactForm')[0].reset();
                } else {
                    showError(response.message || 'Failed to send message');
                }
            } catch (error) {
                showError(error.message || 'Failed to send message. Please try again.');
            } finally {
                submitBtn.prop('disabled', false).text('Send Message');
            }
        });
    }

    function showError(message) {
        $('#contactError').text(message).show();
        $('#contactSuccess').hide();
        setTimeout(() => {
            $('#contactError').fadeOut();
        }, 5000);
    }

    function showSuccess(message) {
        $('#contactSuccess').text(message).show();
        $('#contactError').hide();
        setTimeout(() => {
            $('#contactSuccess').fadeOut();
        }, 5000);
    }
})();
