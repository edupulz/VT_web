import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
  X,
} from 'lucide-react';
import ChatbotHeader from './ChatbotHeader';
import ChatbotMessageBubble from './ChatbotMessageBubble';
import {
  CHATBOT_API_URL,
  CHATBOT_COPY,
  CHATBOT_SERVICES,
  INITIAL_CONTACT_FORM,
  validateChatbotContact,
} from './chatbotConfig';

/**
 * Single-page sequential rule-based enquiry chatbot for VijayanTech.
 */
export default function VijayanTechChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [showGreetingPopup, setShowGreetingPopup] = useState(true);
  const [selectedService, setSelectedService] = useState('');
  const [formData, setFormData] = useState(INITIAL_CONTACT_FORM);
  const [honeypot, setHoneypot] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const formStartedAtRef = useRef(0);
  const submittingLockRef = useRef(false);
  const lastSuccessSignatureRef = useRef('');
  const scrollAnchorRef = useRef(null);
  const chatBodyRef = useRef(null);
  const isPointerOverChatRef = useRef(false);

  useEffect(() => {
    if (isOpen && formStartedAtRef.current === 0) {
      formStartedAtRef.current = Date.now();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!showGreetingPopup || isOpen) return undefined;

    const timer = window.setTimeout(() => {
      setShowGreetingPopup(false);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [showGreetingPopup, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      isPointerOverChatRef.current = false;
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setSelectedService('');
        setFormData(INITIAL_CONTACT_FORM);
        setHoneypot('');
        setFieldErrors({});
        setSubmitError('');
        setIsSubmitted(false);
      }
    };

    const handleWheel = (event) => {
      if (!isPointerOverChatRef.current) return;

      const chatBody = chatBodyRef.current;
      if (!chatBody || !chatBody.contains(event.target)) {
        event.preventDefault();
        return;
      }

      const { scrollTop, scrollHeight, clientHeight } = chatBody;
      const canScroll = scrollHeight > clientHeight;
      if (!canScroll) {
        event.preventDefault();
        return;
      }

      const isAtTop = scrollTop <= 0 && event.deltaY < 0;
      const isAtBottom =
        scrollTop + clientHeight >= scrollHeight - 1 && event.deltaY > 0;

      if (isAtTop || isAtBottom) {
        event.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', handleWheel);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && (selectedService || isSubmitted)) {
      scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [isOpen, selectedService, isSubmitted]);

  const handleClose = () => {
    setIsOpen(false);
    handleRestart();
  };

  const handleToggleOpen = () => {
    if (isOpen) {
      handleClose();
      return;
    }
    setShowGreetingPopup(false);
    setIsOpen(true);
  };

  const handleRestart = () => {
    if (isSubmitting) return;
    setSelectedService('');
    setFormData(INITIAL_CONTACT_FORM);
    setHoneypot('');
    setFieldErrors({});
    setSubmitError('');
    setIsSubmitted(false);
    formStartedAtRef.current = Date.now();
  };

  const handleSelectService = (serviceLabel) => {
    if (isSubmitting || isSubmitted) return;
    setSelectedService(serviceLabel);
    if (submitError) {
      setSubmitError('');
    }
  };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (submitError) {
      setSubmitError('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingLockRef.current || isSubmitting || !selectedService) {
      return;
    }

    const errors = validateChatbotContact(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError('Please check the highlighted fields before submitting.');
      return;
    }

    const trimmedName = formData.name.trim();
    const trimmedPhone = formData.phone.trim();
    const trimmedEmail = formData.email.trim();
    const normalizedSignature = [
      trimmedEmail.toLowerCase(),
      trimmedPhone.replace(/\D+/g, ''),
      selectedService.trim().toLowerCase(),
    ].join('|');

    if (
      lastSuccessSignatureRef.current &&
      lastSuccessSignatureRef.current === normalizedSignature
    ) {
      setSubmitError(
        'This enquiry has already been submitted. Our team will contact you soon.'
      );
      return;
    }

    submittingLockRef.current = true;
    setIsSubmitting(true);
    setSubmitError('');
    setFieldErrors({});

    try {
      const response = await fetch(CHATBOT_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          name: trimmedName,
          company: '',
          email: trimmedEmail,
          phone: trimmedPhone,
          service: selectedService,
          budget: '',
          message: `Enquiry submitted via VijayanTech Chatbot for ${selectedService}.`,
          website: honeypot,
          elapsedMs: Date.now() - formStartedAtRef.current,
        }),
      });

      let result = null;
      const responseText = await response.text();
      if (responseText) {
        try {
          result = JSON.parse(responseText);
        } catch {
          result = null;
        }
      }

      if (!response.ok || !result || result.success !== true) {
        if (result && result.errors && typeof result.errors === 'object') {
          setFieldErrors({
            ...(result.errors.name ? { name: result.errors.name } : {}),
            ...(result.errors.phone ? { phone: result.errors.phone } : {}),
            ...(result.errors.email ? { email: result.errors.email } : {}),
          });
        }
        setSubmitError(
          result?.message ||
            'Unable to submit your enquiry right now. Please try again or email support@vijayantech.com.'
        );
        return;
      }

      lastSuccessSignatureRef.current = normalizedSignature;
      setIsSubmitted(true);
    } catch {
      setSubmitError(
        'Network error while submitting your enquiry. Please check your connection and try again.'
      );
    } finally {
      submittingLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {isOpen && (
        <section
          id="vijayantech-chatbot-window"
          role="dialog"
          aria-label="VijayanTech Enquiry Chatbot"
          onMouseEnter={() => {
            isPointerOverChatRef.current = true;
          }}
          onMouseLeave={() => {
            isPointerOverChatRef.current = false;
          }}
          className="fixed bottom-20 right-4 sm:bottom-24 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[360px] h-[min(520px,calc(100dvh-6.5rem))] flex flex-col rounded-[4px] bg-white border border-[#E4E7EC] shadow-[0_20px_50px_rgba(16,24,40,0.16)] overflow-hidden animate-chatbot-window-in"
        >
          <ChatbotHeader onRestart={handleRestart} onClose={handleClose} />

          <div
            ref={chatBodyRef}
            className="flex-1 overflow-y-auto overscroll-contain chatbot-scroll-hidden p-4 bg-[#F7F9FC] space-y-4"
          >
            {/* Question 1: Welcome + Services List */}
            <div className="space-y-2.5 animate-chatbot-step-in">
              <ChatbotMessageBubble>
                <p className="font-medium text-[#101828]">
                  {CHATBOT_COPY.welcomeQuestion}
                </p>
              </ChatbotMessageBubble>

              <div
                role="radiogroup"
                aria-label="Select a VijayanTech service"
                className="pl-9.5 grid grid-cols-1 gap-1.5"
              >
                {CHATBOT_SERVICES.map((service) => {
                  const isSelected = selectedService === service.label;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isSubmitted || isSubmitting}
                      onClick={() => handleSelectService(service.label)}
                      className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-3.5 py-2 text-left text-[13px] font-medium border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] disabled:cursor-default cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAF2FF] border-[#2563EB] text-[#1D4ED8]'
                          : 'bg-white border-[#E4E7EC] text-[#101828] hover:border-[#2563EB]/60 hover:bg-[#F8FAFC] disabled:opacity-70'
                      }`}
                    >
                      <span className="truncate">{service.label}</span>
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="w-4 h-4 rounded-full bg-[#10B981] text-white flex items-center justify-center shrink-0"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Answer 1 + Question 2: Contact Details */}
            {selectedService && (
              <div className="space-y-4 animate-chatbot-step-in">
                <div className="flex justify-end">
                  <div className="inline-flex items-center gap-2 rounded-xl rounded-tr-xs bg-[#2563EB] text-white px-3.5 py-2 text-[13px] font-medium shadow-xs">
                    <span>{selectedService}</span>
                  </div>
                </div>

                <ChatbotMessageBubble>
                  <p className="font-medium text-[#101828]">
                    {CHATBOT_COPY.contactPrompt}
                  </p>
                </ChatbotMessageBubble>

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="ml-9.5 rounded-xl bg-white border border-[#E4E7EC] p-3.5 space-y-3 shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
                >
                  {/* Honeypot anti-spam field */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="chatbot-website">Website</label>
                    <input
                      id="chatbot-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="chatbot-name"
                      className="block text-xs font-medium text-[#101828] mb-1"
                    >
                      Full Name <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="chatbot-name"
                      name="name"
                      type="text"
                      required
                      disabled={isSubmitting || isSubmitted}
                      autoComplete="name"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={(e) => handleFieldChange('name', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'chatbot-name-error' : undefined}
                      className={`w-full rounded-[3px] border bg-white px-3 py-2 text-[13px] text-[#101828] placeholder:text-[#98A2B3] focus:outline-none focus:ring-2 transition-colors disabled:bg-[#F8FAFC] disabled:text-[#667085] ${
                        fieldErrors.name
                          ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
                          : 'border-[#E4E7EC] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                      }`}
                    />
                    {fieldErrors.name && (
                      <p id="chatbot-name-error" className="mt-1 text-[11px] text-[#DC2626]">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="chatbot-phone"
                      className="block text-xs font-medium text-[#101828] mb-1"
                    >
                      Phone Number <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="chatbot-phone"
                      name="phone"
                      type="tel"
                      required
                      disabled={isSubmitting || isSubmitted}
                      autoComplete="tel"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={fieldErrors.phone ? 'chatbot-phone-error' : undefined}
                      className={`w-full rounded-[3px] border bg-white px-3 py-2 text-[13px] text-[#101828] placeholder:text-[#98A2B3] focus:outline-none focus:ring-2 transition-colors disabled:bg-[#F8FAFC] disabled:text-[#667085] ${
                        fieldErrors.phone
                          ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
                          : 'border-[#E4E7EC] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                      }`}
                    />
                    {fieldErrors.phone && (
                      <p id="chatbot-phone-error" className="mt-1 text-[11px] text-[#DC2626]">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="chatbot-email"
                      className="block text-xs font-medium text-[#101828] mb-1"
                    >
                      Email Address <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="chatbot-email"
                      name="email"
                      type="email"
                      required
                      disabled={isSubmitting || isSubmitted}
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={formData.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'chatbot-email-error' : undefined}
                      className={`w-full rounded-[3px] border bg-white px-3 py-2 text-[13px] text-[#101828] placeholder:text-[#98A2B3] focus:outline-none focus:ring-2 transition-colors disabled:bg-[#F8FAFC] disabled:text-[#667085] ${
                        fieldErrors.email
                          ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
                          : 'border-[#E4E7EC] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p id="chatbot-email-error" className="mt-1 text-[11px] text-[#DC2626]">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-2 text-xs text-[#B91C1C]"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {!isSubmitted && (
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-[3px] bg-[#2563EB] hover:bg-[#101828] disabled:bg-[#93C5FD] disabled:cursor-not-allowed text-white text-[13px] font-medium px-4 py-2.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Enquiry</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  )}
                </form>
              </div>
            )}

            {/* Confirmation */}
            {isSubmitted && (
              <div className="space-y-3 animate-chatbot-step-in">
                <ChatbotMessageBubble>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4.5 h-4.5 text-[#10B981] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-[#101828]">{CHATBOT_COPY.successMessage}</p>
                  </div>
                </ChatbotMessageBubble>

                <div className="pl-9.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#E4E7EC] bg-white hover:border-[#2563EB] text-[#101828] text-xs font-medium px-3 py-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New Enquiry</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex items-center rounded-[3px] bg-[#101828] hover:bg-[#2563EB] text-white text-xs font-medium px-3 py-1.5 transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            <div ref={scrollAnchorRef} />
          </div>
        </section>
      )}

      {/* Floating chatbot launcher at bottom-right corner */}
      <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50">
        <div className="relative group flex items-center">
          {!isOpen && showGreetingPopup && (
            <div
              role="status"
              className="absolute right-full mr-3 top-1/2 -translate-y-1/2 flex items-center whitespace-nowrap rounded-[4px] bg-white border border-[#E4E7EC] px-3.5 py-2 text-xs font-medium text-[#101828] shadow-[0_10px_28px_rgba(16,24,40,0.14)] animate-chatbot-step-in"
            >
              <button
                type="button"
                onClick={handleToggleOpen}
                className="flex items-center text-left hover:text-[#2563EB] transition-colors cursor-pointer focus:outline-none"
              >
                <span>How can I help you?</span>
              </button>
              <span
                aria-hidden="true"
                className="absolute left-full top-1/2 -translate-y-1/2 border-[5px] border-transparent border-l-white drop-shadow-[1px_0_0_#E4E7EC]"
              />
            </div>
          )}

          {!isOpen && !showGreetingPopup && (
            <span
              role="tooltip"
              className="hidden sm:block pointer-events-none absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-[#101828] px-3 py-1.5 text-xs font-medium text-white shadow-[0_8px_20px_rgba(16,24,40,0.2)] opacity-0 translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0"
            >
              Quick Enquiry
              <span
                aria-hidden="true"
                className="absolute left-full top-1/2 -translate-y-1/2 border-4 border-transparent border-l-[#101828]"
              />
            </span>
          )}

          <button
            type="button"
            onClick={handleToggleOpen}
            aria-expanded={isOpen}
            aria-controls="vijayantech-chatbot-window"
            aria-label={isOpen ? 'Close VijayanTech chatbot' : 'Open VijayanTech chatbot'}
            className="relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#2563EB] hover:bg-[#101828] text-white shadow-[0_10px_28px_rgba(37,99,235,0.35)] hover:shadow-[0_14px_32px_rgba(16,24,40,0.28)] transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#101828] focus-visible:ring-offset-2 cursor-pointer"
          >
            {isOpen ? (
              <X className="w-6 h-6" aria-hidden="true" />
            ) : (
              <svg
                viewBox="1 0.5 22 21"
                fill="none"
                className="w-8 h-8 sm:w-9 sm:h-9 animate-robot-float"
                aria-hidden="true"
              >
                {/* Antenna */}
                <path
                  d="M12 2.75V5.5"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="2.15" r="1.35" fill="currentColor" />
                {/* Side ears */}
                <rect x="2" y="10" width="2.1" height="4.8" rx="1" fill="currentColor" />
                <rect x="19.9" y="10" width="2.1" height="4.8" rx="1" fill="currentColor" />
                {/* Robot head */}
                <rect
                  x="4.4"
                  y="5.6"
                  width="15.2"
                  height="13.8"
                  rx="4.2"
                  fill="currentColor"
                />
                {/* Visor */}
                <rect
                  x="6.6"
                  y="8.6"
                  width="10.8"
                  height="5.6"
                  rx="2.3"
                  fill="#101828"
                />
                {/* Glowing eyes */}
                <circle
                  cx="9.65"
                  cy="11.4"
                  r="1.25"
                  fill="#60A5FA"
                  className="animate-robot-blink"
                />
                <circle
                  cx="14.35"
                  cy="11.4"
                  r="1.25"
                  fill="#60A5FA"
                  className="animate-robot-blink"
                />
                {/* Friendly smile */}
                <path
                  d="M9.6 16.35C10.35 17.05 11.15 17.3 12 17.3C12.85 17.3 13.65 17.05 14.4 16.35"
                  stroke="#101828"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
