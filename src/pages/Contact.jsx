import { useState, useEffect } from 'react';
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { saveMessage } from '../services/messageService';
import { useLanguage } from '../contexts/LanguageContext';
import styles from './Contact.module.css';
import { FaSharechat } from '../components/FaSharechat';
import SEO from '../components/seo/SEO';
import { JsonLd, generateBreadcrumbSchema } from '../components/seo/JsonLd';
import { z } from 'zod';

const contactSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters").max(100, "Name is too long").regex(/^[A-Za-z\s\-'.]+$/, "Name contains invalid characters"),
  email: z.string().email("Please provide a valid email address"),
  subject: z.string().max(150, "Subject is too long").optional().nullable(),
  phone: z.string().regex(/^\+?[\d\s-]{10,15}$/, "Invalid phone number format").optional().nullable().or(z.literal('')),
  place: z.string().max(100, "Place name is too long").optional().nullable(),
  message: z.string().min(10, "Message must be at least 10 characters").max(2000, "Message is too long")
});

export default function Contact() {
  const { t } = useLanguage();
  const [formType, setFormType] = useState('General Inquiry');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (window.location.hash === '#prayer') {
      setFormType('Prayer Request');
      const formSection = document.getElementById('contact-form-section');
      if (formSection) {
        const y = formSection.getBoundingClientRect().top + window.scrollY - 100;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    } else if (window.location.hash === '#contact-form') {
      const formSection = document.getElementById('contact-form-section');
      if (formSection) {
        const y = formSection.getBoundingClientRect().top + window.scrollY - 100;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    } else if (window.location.hash === '#map') {
      const mapSection = document.getElementById('map');
      if (mapSection) {
        const y = mapSection.getBoundingClientRect().top + window.scrollY - 100;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }
  }, []);
  return (
    <>
      <SEO
        title="Contact Jesus Is With Us Church | Location & Service Times"
        description="Contact Jesus Is With Us Ministries in Salem. Find our address, phone number, service times, and submit prayer requests."
        url="/contact"
      />
      <JsonLd schema={generateBreadcrumbSchema([{ name: "Home", url: "/" }, { name: "Contact", url: "/contact" }])} />
      <section className={styles.hero} data-aos="fade-in">
        <div className={styles.heroOverlay}></div>
        <div className={`container ${styles.heroContent}`}>
          <span className="subheading animate-fade-up">{t('con_hero_label')}</span>
          <h1 data-aos="fade-up" className="animate-fade-up delay-100">{t('con_hero_title')}<span className="script-accent">{t('con_hero_title_2')}</span></h1>
        </div>
      </section>

      <section data-aos="fade-up" className="light-section">
        <div className={`container ${styles.contactGrid}`}>
          <div className={styles.contactInfo}>
            <span className="subheading">{t('con_intro_label')}</span>
            <h2 data-aos="fade-up">{t('con_intro_title')}<span className="script-accent">{t('con_intro_title_2')}</span></h2>
            <p data-aos="fade-up" className={styles.introText}>{t('con_intro_desc')}</p>

            <div data-aos="fade-up" className={styles.infoCards}>
              <div data-aos="fade-up" className={styles.infoCard}>
                <MapPin className={styles.icon} size={32} />
                <div>
                  <h4 data-aos="fade-up">{t('con_card_visit')}</h4>
                  <p data-aos="fade-up" style={{ whiteSpace: 'pre-line' }}>{t('con_card_visit_desc')}</p>
                </div>
              </div>
              <div data-aos="fade-up" className={styles.infoCard}>
                <Phone className={styles.icon} size={32} />
                <div>
                  <h4 data-aos="fade-up">{t('con_card_call')}</h4>
                  <p data-aos="fade-up" style={{ whiteSpace: 'pre-line' }}>{t('con_card_call_desc')}</p>
                </div>
              </div>
              <div data-aos="fade-up" className={styles.infoCard}>
                <Mail className={styles.icon} size={32} />
                <div>
                  <h4 data-aos="fade-up">{t('con_card_email')}</h4>
                  <p data-aos="fade-up" style={{ whiteSpace: 'pre-line' }}>{t('con_card_email_desc')}</p>
                </div>
              </div>
              <div data-aos="fade-up" className={styles.infoCard}>
                <Clock className={styles.icon} size={32} />
                <div>
                  <h4 data-aos="fade-up">{t('con_card_hours')}</h4>
                  <p data-aos="fade-up" style={{ whiteSpace: 'pre-line' }}>{t('con_card_hours_desc')}</p>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.contactFormWrapper} id="contact-form-section">
            <div className={styles.formToggle}>
              <button
                className={`${styles.toggleBtn} ${formType === 'General Inquiry' ? styles.active : ''}`}
                onClick={() => setFormType('General Inquiry')}
                type="button"
              >
                {t('con_toggle_general')}
              </button>
              <button
                className={`${styles.toggleBtn} ${formType === 'Prayer Request' ? styles.active : ''}`}
                onClick={() => setFormType('Prayer Request')}
                type="button"
              >
                {t('con_toggle_prayer')}
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setIsSubmitting(true);

                const formData = new FormData(e.target);
                const payload = {
                  formType,
                  fullName: formData.get('fullName')?.trim(),
                  email: formData.get('email')?.trim(),
                  subject: formData.get('subject')?.trim() || null,
                  phone: formData.get('phone')?.trim() || null,
                  place: formData.get('place')?.trim() || null,
                  message: formData.get('message')?.trim()
                };

                try {
                  contactSchema.parse({
                    ...payload,
                    phone: payload.phone || ''
                  });
                } catch (validationError) {
                  toast.error(validationError.errors[0].message);
                  setIsSubmitting(false);
                  return;
                }

                try {
                  // Save to DB so admin can see notifications
                  await saveMessage(payload).catch(e => console.warn('Failed to save message to DB:', e));

                  const { error } = await supabase.functions.invoke('send-email', {
                    body: payload
                  });

                  if (error) {
                    // if it fails to invoke edge function, we still saved it to DB! So maybe we say it succeeded, or notify them. Let's just say success if DB saved it, or error. If it failed here, they can still be reached. Let's keep existing logic.
                    toast.error('Failed to send request. Please try again.');
                  } else {
                    toast.success('Thank you, we will reach you soon!');
                    e.target.reset();
                  }
                } catch (err) {
                  toast.error('An unexpected error occurred.');
                } finally {
                  setIsSubmitting(false);
                }
              }}
              className={styles.form}
            >
              {formType === 'General Inquiry' ? (
                <>
                  <div className={styles.inputGroup}>
                    <input type="text" name="fullName" placeholder={t('con_form_name')} required />
                    <input type="email" name="email" placeholder={t('con_form_email')} required />
                  </div>
                  <input type="text" name="subject" placeholder={t('con_form_subject')} required />
                  <textarea name="message" placeholder={t('con_form_msg_gen')} rows="6" required></textarea>
                </>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1rem' }}>
                  <input type="text" name="fullName" placeholder={t('con_form_name')} required />
                  <input type="email" name="email" placeholder={t('con_form_email')} required />
                  <input type="tel" name="phone" placeholder={t('con_form_phone')} required />
                  <input type="text" name="place" placeholder={t('con_form_place')} required />
                  <textarea name="message" placeholder={t('con_form_msg_prayer')} rows="6" required></textarea>
                </div>
              )}
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? t('con_form_submitting') : <><Send size={18} style={{ marginRight: '8px' }} /> {t('con_form_submit')}</>}
              </button>
            </form>

            <div style={{ marginTop: '3rem', textAlign: 'center', borderTop: '1px solid #eee', paddingTop: '2rem' }}>
              <h4 data-aos="fade-up" style={{ marginBottom: '1.5rem', color: '#666', fontSize: '1.1rem' }}>{t('con_connect')}</h4>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                <a data-aos="fade-up" href="https://www.facebook.com/share/1BqSmZKf3S/" target="_blank" rel="noopener noreferrer" className={styles.socialIcon} style={{ padding: '0.8rem', background: '#f5f5f5', borderRadius: '50%', color: 'var(--color-primary-blue)', display: 'inline-flex', transition: 'all 0.3s ease' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
                </a>
                <a data-aos="fade-up" href="https://www.instagram.com/jiwuchurchofficial?avpt=MXBqN2U3cHdrOWZjZg==" target="_blank" rel="noopener noreferrer" className={styles.socialIcon} style={{ padding: '0.8rem', background: '#f5f5f5', borderRadius: '50%', color: 'var(--color-primary-pink)', display: 'inline-flex', transition: 'all 0.3s ease' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
                </a>
                <a data-aos="fade-up" href="https://www.youtube.com/@jesusiswithusministries/featured" target="_blank" rel="noopener noreferrer" className={styles.socialIcon} style={{ padding: '0.8rem', background: '#f5f5f5', borderRadius: '50%', color: '#ff0000', display: 'inline-flex', transition: 'all 0.3s ease' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon></svg>
                </a>
                <a data-aos="fade-up" href="https://sharechat.com/profile/jesusiswithusministry1997?d=n" target="_blank" rel="noopener noreferrer" aria-label="ShareChat" className={styles.socialIcon} style={{ padding: '0.8rem', background: '#f5f5f5', borderRadius: '50%', color: '#ff6b00', display: 'inline-flex', transition: 'all 0.3s ease' }}>
                  <FaSharechat size={20} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section data-aos="fade-up" className={styles.mapSection} id="map">
        <div className={styles.mapLayout}>
          <div className={styles.qrPanel}>
            <div className={styles.qrBadge}>
              <MapPin size={16} />
              <span>Church Location</span>
            </div>
            <div className={styles.qrFrame}>
              <img
                src="/assets/Church%20Location%20Qr.webp"
                alt="Jesus Is With Us Church Location QR Code"
                className={styles.qrImage}
              />
            </div>
            <h3 className={styles.qrTitle}>Scan for Directions</h3>
            <p className={styles.qrText}>Point your phone camera at this QR code to navigate straight to our church.</p>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Jesus+Is+With+Us+Church,+M3FC%2B8C9,+Kollapatty,+Salem,+Tamil+Nadu+636030"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.qrMapLink}
            >
              Open in Google Maps
            </a>
          </div>
          <div className={styles.mapFrame}>
            <iframe
              width="100%"
              height="100%"
              style={{ border: 0, display: 'block' }}
              loading="lazy"
              allowFullScreen
              src="https://maps.google.com/maps?q=Jesus%20Is%20With%20Us%20Church,%20M3FC+8C9,%20Kollapatty,%20Salem,%20Tamil%20Nadu%20636030&t=&z=15&ie=UTF8&iwloc=&output=embed"
              title="Jesus Is With Us Church Location Map"
            ></iframe>
          </div>
        </div>
      </section>
    </>
  );
}
