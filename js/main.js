/**
 * ============================================================================
 * Agency.io - Main Application Script
 * Architecture: Modular initialization for Themes, Interactions, and GSAP
 * ============================================================================
 */

(function () {
    'use strict';

    /**
     * 1. Theme Manager (Dark / Light Mode)
     */
    function initTheme() {
        const modeToggle = document.getElementById('mode-toggle');
        const icon = modeToggle ? modeToggle.querySelector('i') : null;
        const isDarkMode = localStorage.getItem('darkMode') === 'true';

        // Apply persisted state on initial load
        if (isDarkMode) {
            document.body.classList.add('dark-mode');
            if (icon) {
                icon.classList.remove('fa-moon');
                icon.classList.add('fa-sun');
            }
        }

        if (!modeToggle) return;

        modeToggle.addEventListener('click', () => {
            const isCurrentlyDark = document.body.classList.toggle('dark-mode');

            if (icon) {
                icon.classList.remove('fa-moon', 'fa-sun');
                icon.classList.add(isCurrentlyDark ? 'fa-sun' : 'fa-moon');
            }

            localStorage.setItem('darkMode', isCurrentlyDark);

            // Notify Three.js scene and any other listeners
            window.dispatchEvent(new CustomEvent('themeChanged', {
                detail: { isDark: isCurrentlyDark }
            }));
        });
    }

    /**
     * 2. Header & Sticky Scroll Controller
     */
    function initHeader() {
        const header = document.getElementById('main-header');
        const heroSection = document.querySelector('.hero-section');

        if (!header) return;

        // GSAP ScrollTrigger if present
        if (typeof ScrollTrigger !== 'undefined' && heroSection) {
            ScrollTrigger.create({
                trigger: heroSection,
                start: 'bottom 95px',
                toggleActions: 'play none none reverse',
                onEnter: () => header.classList.add('header-scrolled'),
                onLeaveBack: () => header.classList.remove('header-scrolled'),
            });
        } else {
            // Passive fallback scroll listener
            window.addEventListener('scroll', () => {
                if (window.scrollY > 80) {
                    header.classList.add('header-scrolled');
                } else {
                    header.classList.remove('header-scrolled');
                }
            }, { passive: true });
        }
    }

    /**
     * 3. Interactive Actions (Navigation Smooth Scrolling & Newsletter)
     */
    function initInteractions() {
        const header = document.getElementById('main-header');

        function scrollToTarget(targetSelector) {
            if (!targetSelector) return;
            if (targetSelector === '#' || targetSelector === '#top') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }
            const targetEl = document.querySelector(targetSelector);
            if (targetEl) {
                const headerHeight = header ? header.offsetHeight : 80;
                const targetY = targetEl.getBoundingClientRect().top + window.pageYOffset - headerHeight - 10;
                window.scrollTo({
                    top: Math.max(0, targetY),
                    behavior: 'smooth'
                });
            }
        }

        // Handle in-page anchor links (header nav, logo, etc.)
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', (e) => {
                const targetId = link.getAttribute('href');
                if (targetId && targetId !== '#') {
                    e.preventDefault();
                    scrollToTarget(targetId);
                    history.pushState(null, null, targetId);
                } else if (targetId === '#') {
                    e.preventDefault();
                    scrollToTarget('#');
                }
            });
        });

        // Handle CTA action buttons
        document.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = btn.getAttribute('data-action');
                if (action === 'see-work') {
                    scrollToTarget('#work');
                } else if (action === 'sign-up' || action === 'book-call' || action === 'consultation') {
                    scrollToTarget('#contact');
                }
            });
        });

        // Newsletter Form Handler
        const newsletterForm = document.getElementById('newsletter-form');
        const newsletterInput = document.getElementById('newsletter-email');
        const newsletterMessage = document.getElementById('newsletter-message');

        if (newsletterForm) {
            newsletterForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const email = newsletterInput ? newsletterInput.value.trim() : '';
                if (!email) return;

                if (newsletterMessage) {
                    newsletterMessage.textContent = '✦ Thank you for subscribing!';
                    newsletterMessage.style.color = '#10b981';
                }

                if (newsletterInput) {
                    newsletterInput.value = '';
                }

                setTimeout(() => {
                    if (newsletterMessage) {
                        newsletterMessage.textContent = '';
                    }
                }, 4000);
            });
        }
    }

    /**
     * 4. GSAP Animations Controller
     */
    function initAnimations() {
        if (typeof gsap === 'undefined') return;

        if (typeof ScrollTrigger !== 'undefined') {
            gsap.registerPlugin(ScrollTrigger);
        }

        // Safe helper to animate elements only if they exist
        function safeAnimate(selector, props) {
            if (document.querySelector(selector)) {
                gsap.from(selector, props);
            }
        }

        // Hero staggered entry
        safeAnimate("[data-animation='fade-up-delay']", { duration: 0.6, y: 20, opacity: 0, delay: 0.3, ease: 'power2.out' });
        safeAnimate("[data-animation='scale-in']", { duration: 1.0, scale: 0.95, opacity: 0, delay: 0.5, ease: 'power3.out' });
        safeAnimate("[data-animation='fade-up-delay-2']", { duration: 0.6, y: 20, opacity: 0, delay: 0.8, ease: 'power2.out' });
        safeAnimate("[data-animation='fade-up-delay-3']", { duration: 0.6, y: 20, opacity: 0, delay: 1.0, ease: 'power2.out' });
        safeAnimate("[data-animation='fade-up']", { duration: 0.8, y: 30, opacity: 0, ease: 'power2.out', scrollTrigger: { trigger: "[data-animation='fade-up']", start: 'top 85%' } });

        // Value proposition checkmark list
        const checkIcons = gsap.utils.toArray('.check-icon');
        if (checkIcons.length > 0) {
            checkIcons.forEach((icon, i) => {
                gsap.from(icon, {
                    scrollTrigger: {
                        trigger: icon,
                        start: 'top 90%',
                    },
                    duration: 0.4,
                    opacity: 0,
                    x: -10,
                    delay: i * 0.1,
                    ease: 'power1.out',
                });
            });
        }

        // Interactive Bar Chart
        const bars = gsap.utils.toArray('.bar');
        if (bars.length > 0) {
            bars.forEach(bar => {
                gsap.to(bar, {
                    scrollTrigger: {
                        trigger: '.visual-graphic',
                        start: 'top 80%',
                        toggleActions: 'play none none none',
                    },
                    height: bar.getAttribute('data-height') || '60%',
                    duration: 1.5,
                    ease: 'elastic.out(1, 0.5)',
                    delay: 0.2,
                });
            });
        }

        // Stage Cards
        const stageCards = gsap.utils.toArray('.stage-card');
        if (stageCards.length > 0) {
            stageCards.forEach((card, i) => {
                gsap.from(card, {
                    scrollTrigger: {
                        trigger: card,
                        start: 'top 90%',
                        once: true,
                    },
                    duration: 0.6,
                    y: 30,
                    opacity: 0,
                    delay: i * 0.1,
                    ease: 'power2.out',
                });
            });
        }

        // Process Timeline Stagger Entry & Luminous Progress Stream
        const stepItems = document.querySelectorAll('.timeline-step');
        const processTimeline = document.querySelector('.process-timeline');
        const connector = document.getElementById('connector-fill');

        if (stepItems.length > 0) {
            gsap.from(stepItems, {
                scrollTrigger: {
                    trigger: '.process-timeline',
                    start: 'top 85%',
                    once: true,
                },
                duration: 0.75,
                y: 35,
                opacity: 0,
                stagger: 0.15,
                ease: 'power2.out',
            });
        }

        if (connector && typeof ScrollTrigger !== 'undefined' && processTimeline) {
            ScrollTrigger.create({
                trigger: processTimeline,
                start: 'top 75%',
                end: 'bottom 40%',
                scrub: 0.6,
                onUpdate: self => {
                    const progress = self.progress;
                    gsap.to(connector, {
                        width: (progress * 100) + '%',
                        duration: 0.08,
                        ease: 'none'
                    });

                    // Dynamic step milestone activation:
                    // Step 01: illuminates when entering
                    // Step 02: illuminates as stream arrives at center
                    // Step 03: illuminates as stream completes at end
                    if (stepItems.length >= 3) {
                        stepItems[0].classList.toggle('step-active', progress >= 0.02);
                        stepItems[1].classList.toggle('step-active', progress >= 0.46);
                        stepItems[2].classList.toggle('step-active', progress >= 0.90);
                    }
                },
            });
        }
    }

    // Initialize all modules on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            initTheme();
            initHeader();
            initInteractions();
            initAnimations();
        });
    } else {
        initTheme();
        initHeader();
        initInteractions();
        initAnimations();
    }
})();
