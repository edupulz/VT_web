export const CHATBOT_API_URL = import.meta.env.VITE_CONTACT_API_URL || '/api/contact.php';

export const CHATBOT_COPY = {
  welcomeQuestion: 'Hello! Welcome to VijayanTech. Which service are you interested in?',
  contactPrompt:
    'Great! Please share your contact details. Our team will get in touch with you shortly.',
  successMessage:
    'Thank you for contacting VijayanTech! Your enquiry has been submitted successfully. Our team will contact you soon.',
};

export const CHATBOT_SERVICES = [
  { id: 'website-development', label: 'Website Development' },
  { id: 'mobile-app-development', label: 'Mobile App Development' },
  { id: 'ecommerce-solutions', label: 'eCommerce Solutions' },
  { id: 'custom-software-development', label: 'Custom Software Development' },
  { id: 'cloud-solutions', label: 'Cloud Solutions' },
  { id: 'ai-solutions', label: 'AI Solutions' },
  { id: 'digital-marketing', label: 'Digital Marketing' },
];

export const INITIAL_CONTACT_FORM = {
  name: '',
  phone: '',
  email: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHAR_PATTERN = /^[+\d\s().-]+$/;

export function validateChatbotContact(data) {
  const errors = {};
  const name = data.name.trim();
  const phone = data.phone.trim();
  const email = data.email.trim();

  if (!name) {
    errors.name = 'Full name is required.';
  } else if (name.length < 2 || name.length > 100 || /[\r\n]/.test(name)) {
    errors.name = 'Please enter a valid full name (2–100 characters).';
  }

  const phoneDigits = phone.replace(/\D+/g, '');
  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (
    phone.length > 30 ||
    !PHONE_CHAR_PATTERN.test(phone) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15
  ) {
    errors.phone = 'Please enter a valid phone number (7–15 digits).';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (email.length > 254 || !EMAIL_PATTERN.test(email) || /[\r\n]/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  return errors;
}
