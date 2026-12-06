'use client';
import { useState } from 'react';
import { IconBookmark, IconCalendar, IconCar, IconMinus, IconPlus, IconSearch, IconUser } from './Icons';
import { Bezel } from './PortalShared';

export function HelpPage() {
  const [query, setQuery] = useState('');
  const [openQuestion, setOpenQuestion] = useState<string | null>('How do I create a customer account?');
  const faqs = [
    [
      'How do I create a customer account?',
      'Use Customer Sign In, choose Create Account, and provide the requested contact information.',
    ],
    [
      'How can I browse available Toyota vehicles?',
      'Open Vehicles from the main navigation and use search or category filter pills.',
    ],
    [
      'How do I submit a vehicle inquiry?',
      'Open a vehicle detail page and select Inquire About This Vehicle.',
    ],
    [
      'How do I schedule a test drive?',
      'Choose Test Drive from navigation, then select a vehicle, date, and preferred time.',
    ],
  ].filter(([question]) => question.toLowerCase().includes(query.toLowerCase()));

  const categories = [
    { title: 'Account & Profile', icon: <IconUser /> },
    { title: 'Vehicle Inquiries', icon: <IconBookmark /> },
    { title: 'Test Drives', icon: <IconCalendar /> },
    { title: 'Vehicle Information', icon: <IconCar /> },
  ];

  return (
    <div className="portal-page">
      <Bezel dark>
        <section className="help-hero-core">
          <h1>
            How can we <em className="serif-accent">help</em> you?
          </h1>
          <label className="help-search-wrap" aria-label="Search help topics">
            <IconSearch />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for help, questions, or topics..."
            />
          </label>
        </section>
      </Bezel>

      <div className="help-categories">
        {categories.map((item) => (
          <Bezel key={item.title} coreClassName="help-category-core">
            <article>
              <span className="help-category-icon" aria-hidden="true">
                {item.icon}
              </span>
              <h3>{item.title}</h3>
              <p>Find guidance and step-by-step assistance from our dealership team.</p>
            </article>
          </Bezel>
        ))}
      </div>

      <section className="faq-section">
        <h2>Frequently asked questions</h2>
        <Bezel coreClassName="faq-list-core">
          {faqs.map(([question, answer]) => {
            const isOpen = openQuestion === question;
            return (
              <article key={question} className="faq-item">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenQuestion(isOpen ? null : question)}
                >
                  <span>{question}</span>
                  {isOpen ? <IconMinus /> : <IconPlus />}
                </button>
                {isOpen && <p>{answer}</p>}
              </article>
            );
          })}
        </Bezel>
      </section>
    </div>
  );
}
