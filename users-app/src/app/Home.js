'use client';
import { useEffect } from 'react';
import './Home.css';
import { useState } from 'react';
import { submitContactForm } from '../lib/api/contact'; 
import TenderAlerts from '@/components/components/tenders/TenderAlerts';

export default function Home() {
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    message: ''
});
const [isLoading, setIsLoading] = useState(false);
const [error, setError] = useState('');
const [successMessage, setSuccessMessage] = useState('');
const faqs = [
    {
      question: "01. What types of construction projects do you handle?",
      answer: "We specialize in a wide range of projects, including residential, commercial, and industrial construction, as well as plumbing solutions, renovations, and building extensions. Our team is equipped to manage projects of various scales and complexities.",
      id: "One"
    },
    {
      question: "02. Which geographical areas do you serve?",
      answer: "Our primary area of operation is throughout the Free State province, with our headquarters in Bloemfontein. We have extensive experience managing projects across the region and are open to discussing opportunities in surrounding areas.",
      id: "Two"
    },
    {
      question: "03. How do I request a quote for my project?",
      answer: "You can easily request a quote by clicking the 'Request a Quote' button on our homepage or by navigating to our dedicated quotation page. Please provide as much detail as possible about your project, and our team will get back to you promptly with a comprehensive estimate.",
      id: "Three"
    },
    {
      question: "04. Are you a licensed and insured company?",
      answer: "Yes, BBT Group is a fully licensed, insured, and registered entity. We are compliant with all local building regulations and safety standards, ensuring that every project is completed professionally and securely.",
      id: "Four"
    },
    {
      question: "05. What is your experience in the construction industry?",
      answer: "We have over 11 years of hands-on experience in the South African construction industry. Our portfolio includes a diverse range of successful projects, and we have built a strong reputation for quality, reliability, and building lasting relationships with our clients.",
      id: "Five"
    }
  ];

useEffect(() => {
    if (successMessage) {
        // Create a timer that will clear the success message after 5 seconds (5000 milliseconds)
        const timer = setTimeout(() => {
            setSuccessMessage('');
        }, 5000);

        // This is a cleanup function. If the component unmounts or the effect runs again,
        // it will clear the old timer to prevent memory leaks.
        return () => clearTimeout(timer);
    }
}, [successMessage])

useEffect(() => {
    const loadBootstrap = async () => {
      const bootstrap = await import('bootstrap/dist/js/bootstrap.bundle.min.js');

      const myCarouselElement = document.querySelector('#carouselExample');
      if (myCarouselElement) {
        new bootstrap.Carousel(myCarouselElement, {
          interval: 7000,
          ride: 'carousel',
          pause: true,
          touch: true,
          wrap: true,
        });
      }
    };

    loadBootstrap();
  }, []);

const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormState(prevState => ({ ...prevState, [name]: value }));
};

const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccessMessage('');

    try {
        await submitContactForm(formState);
        setSuccessMessage("Thank you for your message! We'll get back to you shortly.");
        setFormState({ name: '', email: '', phone: '', message: '' }); // Clear form
    } catch (err) {
        setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
        setIsLoading(false);
    }
};
  

  return (
    <div>
      <section id="welcome" className="welcome">
        <div id="carouselExample" className="carousel slide" data-bs-ride="carousel">
          <div className="carousel-inner">
            {[4, 7, 9].map((num, i) => (
              <div key={num} className={`carousel-item ${i === 0 ? 'active' : ''}`}>
                <img
                  src={`/images/construction_${num}.jpg`}
                  className="d-block w-100 carousel-img"
                  alt={`construction site ${num}`}
                />
                <div className="carousel-caption d-flex flex-column justify-content-center align-items-center h-100">
                  <h1 className="title text-white">Welcome to the BBT GROUP</h1>
                  <p className="description text-white">
                    Where construction and innovation blend to create safer infrastructures
                  </p>
                  <a href="/qoutation" className="btn btn-primary btn-lg">
                    Request a Quote
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <br />
      <section id="about" className="about container">
        <h1 className="text-center mb-5">ABOUT US</h1>

        <div className="row justify-content-center align-items-center">
          <div className="col-sm-10 col-md-6 col-lg-4 mb-4 mb-lg-0 text-center">
            <img
              src="/images/construction_10.jpg"
              alt="about construction"
              className="about-img img-fluid"
            />
          </div>
          <div className="col-sm-12 col-md-10 col-lg-6">
            <h4>About BBT Group</h4>
            <p>
              BBT Group is a well-established construction company based in Bloemfontein,
              South Africa, with over 11 years of experience delivering reliable and
              professional infrastructure solutions. Known for its strong presence across
              the Free State province, BBT Group is committed to providing high-quality
              workmanship, building lasting client relationships, and continuously improving
              project outcomes.
            </p>
          </div>
        </div>

        <div className="row justify-content-evenly align-items-center mt-4">
          <div className="col-sm-12 col-md-10 col-lg-5 mb-4 mb-lg-0">
            <p>
              Over the years, BBT Group has earned a reputation for excellence by focusing
              on practical, client-centered construction solutions. Our work is guided by
              values of integrity, accountability, and quality – ensuring that every project
              meets the highest standards from start to finish.
            </p>

            <h4>Looking Ahead</h4>
            <p>
              As we continue to grow, our focus remains on building smarter, safer,
              and more efficient systems that support our team, empower our clients,
              and deliver successful project outcomes.
            </p>
          </div>
          <div className="col-sm-10 col-md-6 col-lg-4 text-center">
            <img
              src="/images/construction_5.jpg"
              alt="looking ahead"
              className="about-img img-fluid"
            />
          </div>
        </div>
      </section>

      <br />

      {/* Services page */}
      <section id="services" className="services py-5  bg-light">
        <div className="container">
          <h1 className="text-center mb-5">OUR SERVICES</h1>
          <div className="row g-4 justify-content-center">
            {[
              {
                icon: 'bi bi-cone-striped',
                title: 'Construction Services',
                items: [
                  'Residential, commercial, and industrial construction projects',
                  'Site supervision and quality control',
                  'Compliance with building regulations and safety standards',
                ],
              },
              {
                icon: 'bi bi-tools',
                title: 'Plumbing Solutions',
                items: [
                  'Leak detection and repair',
                  'Installation of plumbing systems in new buildings',
                  'Maintenance of water supply and drainage systems',
                ],
              },
              {
                icon: 'bi bi-graph-up-arrow',
                title: 'Project Planning & Management',
                items: [
                  'Client consultations to understand project requirements',
                  'Detailed budgeting and financial forecasting',
                  'Development of project plans, and timelines',
                ],
              },
              {
                icon: 'bi bi-house-heart',
                title: 'Renovations & Building Extensions',
                items: [
                  'Structural modifications and space reconfigurations',
                  'Residential and commercial property upgrades',
                  'Interior and exterior building extensions',
                ],
              },
            ].map(({ icon, title, items }) => (
              <div key={title} className="col-sm-12 col-md-6 col-lg-3">
                <div className="card shadow p-3 h-100 icon-card bg-body-tertiary rounded">
                  <div className="card-body d-flex flex-column">
                    <div className="bi_icon d-flex align-items-center justify-content-center mb-3">
                      <i className={icon} style={{ fontSize: '30px', color: 'white' }}></i>
                    </div>
                    <h5 className="card-title">{title}</h5>
                    <ul className="flex-grow-1 list-group list-group-flush">
                      {items.map((item, idx) => (
                        <li className="list-group-item" key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div id="tenders-anchor">
        <TenderAlerts />
      </div>

      

      {/* Gallery */}
      <section id="gallery" className="container my-5 text-center">
        <h1 className="mb-4">OUR GALLERY</h1>
        <div className="images d-flex justify-content-center flex-wrap gap-3">
          {[1, 2, 3].map((num) => (
            <img
              key={num}
              src={`/images/construction_site_${num}.jpg`}
              alt={`Construction Site ${num}`}
              className="img-fluid rounded gallery-img"
            />
          ))}
        </div>
        <div className="d-flex justify-content-center mt-4">
          <a href="/gallery" className="btn btn-primary btn-lg">
            See gallery
          </a>
        </div>
      </section>


      {/* --- UPDATED FAQs Section --- */}
<section id="FAQs" className="FAQs py-5 bg-light">
  <div className='container'>
    <h1 className='text-center mb-3 fw-bold'>
      Frequently Asked Questions
    </h1>
    <p className='text-center text-muted mb-5'>Your questions answered. Find out more about our process and services.</p>

    <div className="accordion accordion-flush" id="faqAccordion">
      {faqs.map((faq, index) => (
        <div className="accordion-item shadow-sm mb-3" key={index}>
          <h2 className="accordion-header">
            <button 
              className="accordion-button collapsed fw-semibold" 
              type="button" 
              data-bs-toggle="collapse" 
              data-bs-target={`#collapse${faq.id}`}
              aria-expanded="false" 
              aria-controls={`collapse${faq.id}`}
            >
              {faq.question}
            </button>
          </h2>
          <div 
            id={`collapse${faq.id}`} 
            className="accordion-collapse collapse" 
            data-bs-parent="#faqAccordion"
          >
            <div className="accordion-body">
              {faq.answer}
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
</section>

      <section id="Contact_us" className="Contact_us py-5">
        <div className="container shadow bg-body-tertiary rounded">
            <div className="row justify-content-between align-items-center">
                <div className="col-lg-6 mb-4 mb-lg-0 text-center" style={{ color: 'rgba(51, 68, 90, 1)' }}>
                    <h3 className='fw-bold'>CONTACT US !</h3>
                    <img
                        src="/images/contact.gif"
                        alt="contact image"
                        className="img-fluid"
                        style={{ maxHeight: '400px', width: 'auto' }}
                    />
                </div>
                <div
                    className="col-lg-6 d-flex justify-content-center"
                    style={{
                        borderRadius: '9px',
                        background: 'rgb(107, 124, 146)',
                        color: 'white',
                        padding: '30px',
                    }}
                >
                    <form onSubmit={handleSubmit} style={{ width: '100%', maxWidth: '450px' }}>
                        <h3 className="mb-4">Get in touch.</h3>

                        {/* --- Feedback Messages --- */}
                        {successMessage && <div className="alert alert-success">{successMessage}</div>}
                        {error && <div className="alert alert-danger">{error}</div>}

                        <div className="mb-3">
                            <label htmlFor="inputName" className="form-label">
                                Your Name:
                            </label>
                            <input type="text" className="form-control" id="inputName" name="name" value={formState.name} onChange={handleInputChange} required disabled={isLoading} />
                        </div>
                        <div className="mb-3">
                            <label htmlFor="inputEmail" className="form-label">
                                Email Address:
                            </label>
                            <input type="email" className="form-control" id="inputEmail" name="email" value={formState.email} onChange={handleInputChange} required disabled={isLoading} />
                        </div>
                        <div className="mb-3">
                            <label htmlFor="inputNumber" className="form-label">
                                Phone Number:
                            </label>
                            <input type="tel" className="form-control" id="inputNumber" name="phone" value={formState.phone} onChange={handleInputChange} required disabled={isLoading} />
                        </div>
                        <div className="mb-3">
                            <label htmlFor="message" className="form-label">
                                Message
                            </label>
                            <textarea
                                className="form-control"
                                id="message"
                                name="message"
                                placeholder="Enter message..."
                                rows={4}
                                value={formState.message}
                                onChange={handleInputChange}
                                required
                                disabled={isLoading}
                            ></textarea>
                        </div>
                        <button type="submit" className="btn btn-primary w-100" disabled={isLoading}>
                            {isLoading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                    <span className="ms-2">Sending...</span>
                                </>
                            ) : (
                                "Submit"
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </section>
    </div>
  );
}
