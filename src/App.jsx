import React, { Suspense, lazy, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ServicesSection from './components/ServicesSection';
import LookbookSection from './components/LookbookSection';
import ExperienceSection from './components/ExperienceSection';
import TestimonialsAndPolicies from './components/TestimonialsAndPolicies';
import ContactFooter from './components/ContactFooter';
import PromoBanner from './components/PromoBanner';
import ScrollToTopButton from './components/ScrollToTopButton';
import { useScrollAnimations } from './hooks/useScrollAnimations';
import { createBooking, deleteBooking, fetchBookings } from './utils/studioDb';

const BookingModal = lazy(() => import('./components/BookingModal'));
const MyBookingsModal = lazy(() => import('./components/MyBookingsModal'));
const AdminModal = lazy(() => import('./components/AdminModal'));

const STORAGE_KEY = 'chamas_braids_bookings_v1';
const REFS_STORAGE_KEY = 'chamas_my_booking_refs_v1';

function readStoredRefs() {
  try {
    const raw = localStorage.getItem(REFS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredRefs(refs) {
  try {
    localStorage.setItem(REFS_STORAGE_KEY, JSON.stringify([...new Set(refs)]));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  useScrollAnimations();
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [myBookingsOpen, setMyBookingsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(() => window.location.hash === '#admin');
  const [bookings, setBookings] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookings]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        let localBookings = [];
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          const parsed = raw ? JSON.parse(raw) : [];
          if (Array.isArray(parsed)) localBookings = parsed;
        } catch {
          localBookings = [];
        }

        const storedRefs = readStoredRefs();
        const combinedRefs = new Set([
          ...storedRefs,
          ...localBookings.map((b) => b.reference).filter(Boolean),
        ]);

        // Migrate any legacy browser-only bookings into SQLite
        if (localBookings.length > 0) {
          for (const item of localBookings) {
            if (item && item.reference && item.clientName) {
              try {
                await createBooking(item);
              } catch {
                // Keep going if one record fails
              }
            }
          }
          writeStoredRefs([...combinedRefs]);
        }

        if (combinedRefs.size > 0) {
          const dbBookings = await fetchBookings({ references: [...combinedRefs] });
          if (active) {
            setBookings(dbBookings);
            writeStoredRefs(dbBookings.map((b) => b.reference));
          }
        }
      } catch {
        // Keep local cache if backend API is offline
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setBookingModalOpen(false);
        setMyBookingsOpen(false);
        setAdminOpen(false);
      }
    };
    const onHashChange = () => {
      if (window.location.hash === '#admin') setAdminOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const handleOpenBooking = (service = null) => {
    setSelectedService(service);
    setBookingModalOpen(true);
  };

  const handleConfirmBooking = async (record) => {
    setBookings((prev) => [record, ...prev.filter((b) => b.reference !== record.reference)]);
    writeStoredRefs([record.reference, ...readStoredRefs()]);
    try {
      const saved = await createBooking(record);
      setBookings((prev) =>
        prev.map((b) => (b.reference === saved.reference ? saved : b))
      );
    } catch {
      // Kept in local fallback state
    }
  };

  const handleRemoveBooking = async (reference) => {
    setBookings((prev) => prev.filter((item) => item.reference !== reference));
    writeStoredRefs(readStoredRefs().filter((ref) => ref !== reference));
    try {
      await deleteBooking(reference);
    } catch {
      // Ignore if backend is offline
    }
  };

  const handleCloseAdmin = () => {
    setAdminOpen(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        onOpenBooking={handleOpenBooking}
        bookingsCount={bookings.length}
        onOpenMyBookings={() => setMyBookingsOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <main>
        <Hero onOpenBooking={handleOpenBooking} />
        <PromoBanner onClaimOffer={() => handleOpenBooking(null)} />
        <ServicesSection onSelectService={handleOpenBooking} />
        <LookbookSection onBookFromLookbook={handleOpenBooking} />
        <ExperienceSection onOpenBooking={handleOpenBooking} />
        <TestimonialsAndPolicies onOpenBooking={handleOpenBooking} />
        <ContactFooter
          onOpenBooking={handleOpenBooking}
          onOpenAdmin={() => setAdminOpen(true)}
        />
      </main>

      <Suspense fallback={null}>
        {bookingModalOpen && (
          <BookingModal
            initialService={selectedService}
            onClose={() => setBookingModalOpen(false)}
            onConfirmBooking={handleConfirmBooking}
          />
        )}

        {myBookingsOpen && (
          <MyBookingsModal
            bookings={bookings}
            onClose={() => setMyBookingsOpen(false)}
            onRemoveBooking={handleRemoveBooking}
            onNewBooking={() => handleOpenBooking(null)}
          />
        )}

        {adminOpen && <AdminModal onClose={handleCloseAdmin} />}
      </Suspense>

      <ScrollToTopButton />
    </div>
  );
}
